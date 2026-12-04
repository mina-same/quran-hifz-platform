import { useEffect, useMemo, useState } from 'react';
import type { DaySchedule } from '@/components/domain/DaySlider';
import { useEvaluations, useRubric, useBulkEvaluate } from '@/lib/queries/evaluations';
import {
  useStudentPlanProgressList,
  useRecordStudentOccurrence,
  segmentReversed,
  type QuranPlan,
  isOpenPlan,
  useOpenWardEntries,
  useUpsertOpenWard,
  useDeleteOpenWard,
  entryStudentId,
  type OpenWardType,
} from '@/lib/queries/quranPlan';
import { inferWardDirection, type WardDirection } from '@/lib/openWard';
import type { OpenWardValue } from '@/components/domain/OpenWardPicker';
import { totalMaxOf, DEFAULT_GRADE_RUBRIC } from '@/lib/evaluationRubric';
import {
  dayFinishPoint,
  planFinishPoint,
  toFlatIndex,
  fromFlatIndex,
  isReversedSchedule,
  nextWardStart,
  type PlanType,
  type RangePoint,
  type ScheduleEntry,
} from '@/lib/quranRange';
import { toDateOnly } from '@/lib/date';
import { blankEval, type StudentEval } from './helpers';
import { evalStudentId } from '@/lib/queries/evaluations';

/** All roster state: the day's assignments, per-student overrides, open-ward
 * edits, saved evaluations and the ward-direction / reached-point maths. */
export function useRosterState({ students, context, linkedPlan, daySchedule }: {
  students: { _id: string; name: string }[];
  context: { id: string };
  linkedPlan?: QuranPlan;
  daySchedule: DaySchedule;
}) {
  const { effectiveDate, isFutureDay, assignmentByDate } = daySchedule;

  const bulkEvaluate = useBulkEvaluate();
  const recordOccurrence = useRecordStudentOccurrence();

  // A day can carry up to one entry per type (حفظ and مراجعة) when both share
  // the same weekday, instead of always exactly one. `DayEntry`'s `type` stays
  // optional at the DaySlider level for a hypothetical legacy schedule with no
  // segment info at all — every plan this screen actually renders sets it, so
  // this filters out the (empty in practice) untyped case rather than
  // threading `undefined` through the rest of the file.
  const dayAssignments: (ScheduleEntry & { type: PlanType })[] =
    (assignmentByDate.get(effectiveDate) ?? []).filter((e): e is ScheduleEntry & { type: PlanType } => !!e.type);

  function planCoversStudent(studentId: string): boolean {
    if (!linkedPlan) return false;
    if (linkedPlan.targetType === 'students') {
      return (linkedPlan.students ?? []).some((s) => (typeof s === 'string' ? s : s._id) === studentId);
    }
    return true; // a track plan covers every student fetched under that context
  }
  const coveredStudentIds = useMemo(
    () => (linkedPlan ? students.map((s) => s._id).filter(planCoversStudent) : []),
    [students, linkedPlan],
  );
  const progressByStudentId = useStudentPlanProgressList(linkedPlan?._id, coveredStudentIds);

  // ── Open-ward plan (no fixed range) ──────────────────────────────────
  // The day's entries carry only a type; for each present student and each
  // type due, the teacher records what was actually memorized.
  const openPlan = isOpenPlan(linkedPlan);
  const openTypes: OpenWardType[] = openPlan ? dayAssignments.map((a) => a.type as OpenWardType) : [];
  const { data: openEntries = [] } = useOpenWardEntries(openPlan ? linkedPlan?._id : undefined);
  const upsertOpenWard = useUpsertOpenWard();
  const deleteOpenWard = useDeleteOpenWard();
  // Unsaved per-student edits, keyed `${studentId}::${type}`.
  const [openWardEdits, setOpenWardEdits] = useState<Record<string, OpenWardValue>>({});
  // Direction the teacher flipped to by hand, same keys — beats any guess.
  const [wardDirEdits, setWardDirEdits] = useState<Record<string, WardDirection>>({});

  /** The teacher's unsaved edit, else what was already saved for this day. */
  function openWardFor(studentId: string, type: OpenWardType): OpenWardValue | undefined {
    const edit = openWardEdits[`${studentId}::${type}`];
    if (edit) return edit;
    const saved = openEntries.find(
      (e) => entryStudentId(e) === studentId && e.type === type && e.date === effectiveDate,
    );
    if (!saved) return undefined;
    return saved.status === 'none' || !saved.from || !saved.to
      ? { status: 'none' }
      : { status: 'recorded', from: saved.from, to: saved.to };
  }

  /** This student's earlier records of this type, newest first. */
  function wardHistory(studentId: string, type: OpenWardType) {
    return openEntries.filter((e) => entryStudentId(e) === studentId && e.type === type && e.date < effectiveDate);
  }

  /** Which way the student goes through the Mushaf: the teacher's flip, else
   * guessed from the records (today's range included once there is one). */
  function wardDirectionFor(studentId: string, type: OpenWardType, withToday = false): WardDirection | undefined {
    const chosen = wardDirEdits[`${studentId}::${type}`];
    if (chosen) return chosen;
    const history = wardHistory(studentId, type);
    if (!withToday) return inferWardDirection(history);
    const v = openWardFor(studentId, type);
    const saved = openEntries.find(
      (e) => entryStudentId(e) === studentId && e.type === type && e.date === effectiveDate,
    );
    const today = v?.status === 'recorded' ? { ...v, direction: openWardEdits[`${studentId}::${type}`] ? undefined : saved?.direction } : undefined;
    return inferWardDirection(today ? [today, ...history] : history);
  }

  /** Continue from where this student last stopped for this type, in their
   * direction — a finished surah leads to the one before it when reverse. */
  function suggestedFromFor(studentId: string, type: OpenWardType): RangePoint {
    const reverse = wardDirectionFor(studentId, type) === 'reverse';
    const last = wardHistory(studentId, type).find((e) => e.status === 'recorded');
    if (last?.from && last?.to) return nextWardStart(last.from, last.to, reverse);
    return reverse ? { surahNumber: 114, ayah: 1 } : { surahNumber: 1, ayah: 1 };
  }

  const [expandedStudentId, setExpandedStudentId] = useState<string | null>(null);
  const [overrides, setOverrides] = useState<Record<string, StudentEval>>({});
  const [completionOverrides, setCompletionOverrides] = useState<Record<string, RangePoint>>({});
  const [unlockedIds, setUnlockedIds] = useState<Set<string>>(new Set());
  const [lastSavedId, setLastSavedId] = useState<string | null>(null);
  // Monday's edits must not leak into Tuesday's roster for the same students.
  useEffect(() => {
    setOverrides({});
    setCompletionOverrides({});
    setOpenWardEdits({});
    setWardDirEdits({});
    setUnlockedIds(new Set());
    setExpandedStudentId(null);
  }, [effectiveDate]);

  // Re-lock a student's row once their save lands — re-opening it needs an
  // explicit "تعديل" tap.
  useEffect(() => {
    if (bulkEvaluate.isSuccess && lastSavedId) {
      setUnlockedIds((prev) => {
        if (!prev.has(lastSavedId)) return prev;
        const next = new Set(prev);
        next.delete(lastSavedId);
        return next;
      });
    }
  }, [bulkEvaluate.isSuccess]);

  // Already-saved evaluations for the selected day.
  const contextFilter = { track: context.id };

  // Grading split comes from the plan governing this context; the server falls
  // back to the historical default when no single plan resolves.
  const { data: rubricData } = useRubric(contextFilter);
  const rubric = rubricData?.rubric ?? DEFAULT_GRADE_RUBRIC;
  const rubricTotalMax = totalMaxOf(rubric);

  const { data: savedForDay = [] } = useEvaluations({ ...contextFilter, from: effectiveDate, to: effectiveDate });
  const savedById: Record<string, StudentEval> = {};
  for (const r of savedForDay) {
    const id = evalStudentId(r);
    if (!id) continue; // deleted student
    savedById[id] = {
      attendanceStatus: r.attendanceStatus,
      scores: Object.fromEntries((r.criteria ?? []).map((c) => [c.key, c.value])),
    };
  }

  const evalFor = (studentId: string): StudentEval =>
    overrides[studentId] ?? savedById[studentId] ?? blankEval(rubric);

  function setAttendance(studentId: string, status: 'حاضر' | 'غائب' | 'مستأذن') {
    setOverrides((prev) => ({ ...prev, [studentId]: { ...evalFor(studentId), attendanceStatus: status } }));
  }
  function setScore(studentId: string, key: string, value: number) {
    setOverrides((prev) => {
      const current = evalFor(studentId);
      return { ...prev, [studentId]: { ...current, scores: { ...current.scores, [key]: value } } };
    });
  }

  /** Direction of this student's own ward, for one type. Their individual
   * overlay can run the opposite way to the shared plan (a custom-range
   * individual plan), so infer it from their own schedule first and only
   * fall back to the base plan's own direction for that type. Filtered to
   * `type` because `occurrenceIndex` — what `isReversedSchedule` sorts by —
   * restarts at 1 within each type's own segment; mixing both types' entries
   * together would scramble that ordering. */
  function reversedForStudent(studentId: string, type: PlanType): boolean {
    const ownSchedule = progressByStudentId[studentId]?.effectiveSchedule.filter((o) => o.type === type);
    return isReversedSchedule(ownSchedule) ?? segmentReversed(linkedPlan, type);
  }
  function completedPointFor(studentId: string, assignment: ScheduleEntry & { type: PlanType }): RangePoint {
    return completionOverrides[`${studentId}::${assignment.type}`]
      ?? dayFinishPoint(assignment, reversedForStudent(studentId, assignment.type));
  }
  function setCompletedPoint(studentId: string, type: PlanType, point: RangePoint) {
    setCompletionOverrides((p) => ({ ...p, [`${studentId}::${type}`]: point }));
  }
  /** Clamps a teacher-picked completion point to what the student could
   * plausibly have reached: no earlier than the start of the day's own ward,
   * and no further than the end of their whole plan. */
  function clampReached(point: RangePoint, assignment: ScheduleEntry & { type: PlanType }, studentId: string): RangePoint {
    const reversed = reversedForStudent(studentId, assignment.type);
    const dayStart = reversed
      ? { surahNumber: assignment.surahEnd, ayah: assignment.ayahEnd }
      : { surahNumber: assignment.surahStart, ayah: assignment.ayahStart };
    const ownSchedule = (progressByStudentId[studentId]?.effectiveSchedule ?? []).filter((o) => o.type === assignment.type);
    const finish = planFinishPoint(ownSchedule, reversed)
      ?? dayFinishPoint(assignment, reversed);
    const loFlat = Math.min(toFlatIndex(dayStart), toFlatIndex(finish));
    const hiFlat = Math.max(toFlatIndex(dayStart), toFlatIndex(finish));
    return fromFlatIndex(Math.max(loFlat, Math.min(hiFlat, toFlatIndex(point))));
  }
  function reachedBounds(assignment: ScheduleEntry & { type: PlanType }, studentId: string) {
    return {
      lo: clampReached({ surahNumber: 1, ayah: 1 }, assignment, studentId),
      hi: clampReached({ surahNumber: 114, ayah: 6 }, assignment, studentId),
    };
  }
  // Each student's own assigned portion(s) for the selected day — falls back
  // to the shared plan schedule (dayAssignments) for anyone with no
  // individual overlay yet, matching the API's own graceful-degradation
  // behavior. Plural: a day can now carry up to one entry per type (حفظ and
  // مراجعة) when both share the same weekday, instead of always exactly one.
  function assignmentsForStudent(studentId: string): (ScheduleEntry & { type: PlanType })[] {
    const perStudent = (progressByStudentId[studentId]?.effectiveSchedule ?? [])
      .filter((o) => toDateOnly(o.date) === effectiveDate);
    return perStudent.length > 0 ? perStudent : dayAssignments;
  }

  return {
    effectiveDate, isFutureDay, bulkEvaluate, recordOccurrence, dayAssignments, planCoversStudent, progressByStudentId,
    openPlan, openTypes, openEntries, upsertOpenWard, deleteOpenWard, setOpenWardEdits, setWardDirEdits,
    openWardFor, wardDirectionFor, suggestedFromFor, expandedStudentId, setExpandedStudentId, unlockedIds, setUnlockedIds,
    lastSavedId, setLastSavedId, contextFilter, rubric, rubricTotalMax, savedById, evalFor, setAttendance, setScore,
    reversedForStudent, completedPointFor, setCompletedPoint, clampReached, reachedBounds, assignmentsForStudent,
  };
}

export type RosterState = ReturnType<typeof useRosterState>;
