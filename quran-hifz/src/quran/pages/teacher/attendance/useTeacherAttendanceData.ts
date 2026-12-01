import { useEffect, useMemo, useRef, useState } from "react";
import { usePortal } from "../../../context/PortalContext";
import { trackToContext, type TeachingContext } from "../../../components/common/ContextPicker";
import { planCoversStudent } from "../../../components/common/IndividualPlanPanel";
import { useTracks } from "../../../api/tracks";
import { useStudents } from "../../../api/students";
import { ATTENDANCE_PREFILL_TRACK_KEY } from "../../../api/attendance";
import {
  useQuranPlans,
  type ScheduleEntry,
  type RangePoint,
  segmentReversed,
  isOpenPlan,
  type PlanType,
} from "../../../api/quran-plans";
import {
  useOpenWardEntries,
  useUpsertOpenWard,
  useDeleteOpenWard,
  entryStudentId,
  type OpenWardType,
} from "../../../api/open-ward";
import { inferWardDirection, type WardDirection } from "../../../lib/openWard";
import { type OpenWardValue } from "../../../components/common/OpenWardPicker";
import { useEvaluations, useRubric, useBulkEvaluate } from "../../../api/evaluations";
import {
  useRecordStudentOccurrence,
  useStudentPlanProgressList,
} from "../../../api/student-plan-progress";
import { totalMaxOf, DEFAULT_GRADE_RUBRIC } from "../../../lib/evaluationRubric";
import {
  toFlatIndex,
  fromFlatIndex,
  isReversedSchedule,
  dayFinishPoint,
  planFinishPoint,
  nextWardStart,
} from "../../../lib/quranRange";
import { toDateOnly, buildDayChips, type StudentEval, blankEval, computeTopRows } from "./helpers";
import { createSaveStudent } from "./saveStudent";

export function useTeacherAttendanceData() {
  const { user, readOnly } = usePortal();
  const teacherId = user?.profileId as string | undefined;
  const [selected, setSelected] = useState<TeachingContext | null>(null);

  const { data: tracks = [], isLoading: loadingTracks } = useTracks(undefined, teacherId);

  const contexts: TeachingContext[] = tracks.map(trackToContext);

  // Deep link from the Special Tracks page's "تسجيل الحضور" button.
  // Applied at most once (ref-guarded) so the teacher's explicit "رجوع" click
  // (which sets selected=null) isn't overridden by the effect re-running and
  // re-selecting the deep-linked track.
  const [pendingTrackId] = useState(() => {
    const id = sessionStorage.getItem(ATTENDANCE_PREFILL_TRACK_KEY);
    if (id) sessionStorage.removeItem(ATTENDANCE_PREFILL_TRACK_KEY);
    return id;
  });
  const prefillApplied = useRef(false);
  useEffect(() => {
    if (prefillApplied.current || !pendingTrackId) return;
    const track = tracks.find((t) => t._id === pendingTrackId);
    if (track) {
      setSelected(trackToContext(track));
      prefillApplied.current = true;
    }
  }, [pendingTrackId, tracks]);

  const contextFilter = selected ? { track: selected.id } : undefined;

  // The grading split now comes from the plan governing this halqa/track. If
  // none resolves (or several do), the server hands back the default split so
  // the screen always has something coherent to render.
  const { data: rubricData } = useRubric(contextFilter);
  const rubric = rubricData?.rubric ?? DEFAULT_GRADE_RUBRIC;
  const rubricTotalMax = totalMaxOf(rubric);

  const { data: students = [], isLoading: loadingStudents } = useStudents(contextFilter);
  const bulkEvaluate = useBulkEvaluate();
  const recordOccurrence = useRecordStudentOccurrence();

  // Local calendar date, not UTC (`toISOString()` lags a day behind local wall-clock
  // time for the first `offset` hours of each day in any UTC+ timezone).
  const now = new Date();
  const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;

  // All active memorization plans for this context. Each plan carries a
  // `schedule` (server-computed list of every occurrence's date + ayah slice +
  // juz'), which is the source of truth for which days have an assignment.
  const { data: plans = [], isLoading: loadingPlans } = useQuranPlans(contextFilter);
  // The plan whose target actually matches this context (a halqa/track can
  // still carry other stray plans) — the one individual per-student plans
  // (below) hang off of, same "one linked plan" model as TeacherTrackDetail.
  const linkedPlan = plans.find((p) => p.targetType === "track") ?? plans[0];

  // A reverse-direction plan (rangeStart sits after rangeEnd in mushaf order):
  // the day's assignment is still recited/stored low→high internally, but the
  // Day slider state — "" means "not yet chosen", falls back to defaultDate.
  const [selectedDate, setSelectedDate] = useState("");

  const { scheduledSet, scheduledSorted, assignmentByDate, dayChips, effectiveDate } =
    useMemo(() => {
      // The day-slider needs every plan in context (a stray unrelated plan
      // sharing a weekday still makes that day selectable), but the actual
      // per-date assignment lookup must only ever come from `linkedPlan` —
      // otherwise a stray plan's entries pile into the same date bucket
      // (colliding React keys, colliding completion-override keys, and
      // `recordOccurrence` calls sent with `occurrenceIndex` values that
      // belong to a plan other than the one they're tagged with).
      const set = new Set<string>();
      for (const p of plans) {
        for (const e of p.schedule ?? []) {
          if (!e.date) continue;
          set.add(toDateOnly(e.date));
        }
      }
      const byDate = new Map<string, (ScheduleEntry & { type: PlanType })[]>();
      for (const e of linkedPlan?.schedule ?? []) {
        if (!e.date) continue;
        const d = toDateOnly(e.date);
        const list = byDate.get(d) ?? [];
        list.push(e);
        byDate.set(d, list);
      }
      const sorted = Array.from(set).sort();
      const chips = sorted.length ? buildDayChips(sorted[0], sorted[sorted.length - 1], today) : [];
      // Default to the latest scheduled day ≤ today; if none past, the first
      // upcoming scheduled day. Always lands on a planned day so the roster
      // opens with a real assignment instead of a "no plan" warning.
      let dflt = sorted.length ? sorted[0] : today;
      if (sorted.length) {
        const pastOrToday = sorted.filter((d) => d <= today);
        dflt = pastOrToday.length ? pastOrToday[pastOrToday.length - 1] : sorted[0];
      }
      const effective = selectedDate && set.has(selectedDate) ? selectedDate : dflt;
      return {
        scheduledSet: set,
        scheduledSorted: sorted,
        assignmentByDate: byDate,
        dayChips: chips,
        effectiveDate: effective,
      };
    }, [plans, linkedPlan, selectedDate, today]);

  // A day can now carry up to one entry per type (حفظ/مراجعة) when both
  // share the same weekday — each entry decides its own ward, its own
  // "من/إلى" direction, and which segment a shortfall reflows into.
  const dayAssignments = assignmentByDate.get(effectiveDate) ?? [];

  // ── Open-ward plan (no fixed range) ──────────────────────────────────
  // The day's entries carry only a type; for each present student and each
  // type due, the teacher records what was actually memorized.
  const openPlan = isOpenPlan(linkedPlan);
  const openTypes = openPlan ? dayAssignments.map((a) => a.type as OpenWardType) : [];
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
    return saved.status === "none" || !saved.from || !saved.to
      ? { status: "none" }
      : { status: "recorded", from: saved.from, to: saved.to };
  }

  /** This student's earlier records of this type, newest first. */
  function wardHistory(studentId: string, type: OpenWardType) {
    return openEntries.filter(
      (e) => entryStudentId(e) === studentId && e.type === type && e.date < effectiveDate,
    );
  }

  /** Which way the student goes through the Mushaf: the teacher's flip, else
   * guessed from the records (today's range included once there is one). */
  function wardDirectionFor(
    studentId: string,
    type: OpenWardType,
    withToday = false,
  ): WardDirection | undefined {
    const chosen = wardDirEdits[`${studentId}::${type}`];
    if (chosen) return chosen;
    const history = wardHistory(studentId, type);
    if (!withToday) return inferWardDirection(history);
    const v = openWardFor(studentId, type);
    const saved = openEntries.find(
      (e) => entryStudentId(e) === studentId && e.type === type && e.date === effectiveDate,
    );
    const today =
      v?.status === "recorded"
        ? { ...v, direction: openWardEdits[`${studentId}::${type}`] ? undefined : saved?.direction }
        : undefined;
    return inferWardDirection(today ? [today, ...history] : history);
  }

  /** Continue from where this student last stopped for this type, in their
   * direction — a finished surah leads to the one before it when reverse. */
  function suggestedFromFor(studentId: string, type: OpenWardType): RangePoint {
    const reverse = wardDirectionFor(studentId, type) === "reverse";
    const last = wardHistory(studentId, type).find((e) => e.status === "recorded");
    if (last?.from && last?.to) return nextWardStart(last.from, last.to, reverse);
    return reverse ? { surahNumber: 114, ayah: 1 } : { surahNumber: 1, ayah: 1 };
  }

  // Each covered student can have their own effective schedule (absence/
  // shortfall reflow, manual per-student overrides) once they have an
  // individual plan overlay — fetch every covered student's own progress in
  // one batched hook call, same as TeacherTrackDetail's students tab.
  const coveredStudentIds = useMemo(() => {
    if (!linkedPlan) return [];
    return students.map((s) => s._id).filter((id) => planCoversStudent(linkedPlan, id));
  }, [students, linkedPlan]);
  const progressByStudentId = useStudentPlanProgressList(linkedPlan?._id, coveredStudentIds);

  // Which student's row is expanded — collapsed rows show only avatar/name/status
  // summary, matching the roster list on the Special Track detail page's "الطلاب" tab.
  const [expandedStudentId, setExpandedStudentId] = useState<string | null>(null);
  function toggleStudent(id: string) {
    setExpandedStudentId((prev) => (prev === id ? null : id));
  }
  // Which student's individual-plan panel is open (at most one at a time).
  const [planPanelStudentId, setPlanPanelStudentId] = useState<string | null>(null);
  function togglePlanPanel(id: string) {
    setPlanPanelStudentId((cur) => (cur === id ? null : id));
  }

  // Reset per-student edits when the effective day changes so Monday's edits
  // don't leak into Tuesday's roster for the same students.
  useEffect(() => {
    setOverrides({});
    setCompletionOverrides({});
    setOpenWardEdits({});
    setWardDirEdits({});
    setDayNotice(null);
    setUnlockedIds(new Set());
    setExpandedStudentId(null);
  }, [effectiveDate]);

  // Once a student's save succeeds, re-lock their row automatically —
  // reopening it again requires an explicit "تعديل" tap, same "sent once"
  // guard as before but scoped to a single student instead of the whole day.
  useEffect(() => {
    if (bulkEvaluate.isSuccess && lastSavedId) {
      setUnlockedIds((prev) => {
        if (!prev.has(lastSavedId)) return prev;
        const next = new Set(prev);
        next.delete(lastSavedId);
        return next;
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [bulkEvaluate.isSuccess]);

  // Auto-scroll the active day chip into view whenever the effective day changes
  // (the slider can span months — without this the selected day stays off-screen).
  const trackRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = trackRef.current?.querySelector(".day-chip.active") as HTMLElement | null;
    el?.scrollIntoView({ inline: "center", block: "nearest" });
  }, [effectiveDate, dayChips]);

  // Already-saved evaluations for the selected day, so re-opening the same
  // halqa/track/day shows what was actually recorded.
  const { data: savedToday = [], isFetched: savedTodayReady } = useEvaluations(
    contextFilter ? { ...contextFilter, from: effectiveDate, to: effectiveDate } : undefined,
  );
  const savedById: Record<string, StudentEval> = {};
  for (const r of savedToday) {
    const id = typeof r.student === "string" ? r.student : (r.student?._id ?? "");
    savedById[id] = {
      attendanceStatus: r.attendanceStatus,
      scores: Object.fromEntries((r.criteria ?? []).map((c) => [c.key, c.value])),
    };
  }

  // Full session history for this context (all dates), for the log below.
  const { data: history = [] } = useEvaluations(contextFilter);

  // Per-student rollup from the same history — top score + best attendance,
  // no extra API calls.
  const { topScoreRows, topAttendanceRows } = useMemo(() => computeTopRows(history), [history]);

  const [overrides, setOverrides] = useState<Record<string, StudentEval>>({});
  // Which surah+ayah each student actually reached today, per ward type —
  // defaults to that ward's full assigned end point (i.e. "finished it all")
  // until the teacher pulls it back for a student who fell short. Keyed by
  // `${studentId}::${type}` since a student can now have two independent
  // wards (حفظ and مراجعة) due the same day.
  const [completionOverrides, setCompletionOverrides] = useState<Record<string, RangePoint>>({});
  // Transient message when the teacher taps a day-chip that isn't part of the
  // plan — those chips are visually disabled but still clickable so the click
  // can explain *why*, instead of silently doing nothing.
  const [dayNotice, setDayNotice] = useState<string | null>(null);
  // Per-student re-open guard — a saved student's row stays read-only until
  // the teacher explicitly taps "تعديل" for that student.
  const [unlockedIds, setUnlockedIds] = useState<Set<string>>(new Set());
  const [lastSavedId, setLastSavedId] = useState<string | null>(null);

  const evalFor = (studentId: string): StudentEval =>
    overrides[studentId] ?? savedById[studentId] ?? blankEval(rubric);

  function setAttendance(studentId: string, status: "حاضر" | "غائب" | "مستأذن") {
    setOverrides((prev) => ({
      ...prev,
      [studentId]: { ...evalFor(studentId), attendanceStatus: status },
    }));
  }
  function setScore(studentId: string, key: string, value: number) {
    setOverrides((prev) => {
      const current = evalFor(studentId);
      return {
        ...prev,
        [studentId]: { ...current, scores: { ...current.scores, [key]: value } },
      };
    });
  }
  function unlockStudent(studentId: string) {
    setUnlockedIds((prev) => new Set(prev).add(studentId));
  }
  /** Direction of this student's own ward, for one type. Their individual
   * overlay can run the opposite way to the shared plan (a custom-range
   * individual plan), so infer it from their own schedule first and only
   * fall back to the base plan's own direction for that type. Filtered to
   * `type` because `occurrenceIndex` — what `isReversedSchedule` sorts by —
   * restarts at 1 within each type's own segment; mixing both types' entries
   * together would scramble that ordering. */
  function reversedForStudent(studentId: string, type: PlanType): boolean {
    const ownSchedule = progressByStudentId[studentId]?.effectiveSchedule.filter(
      (o) => o.type === type,
    );
    return isReversedSchedule(ownSchedule) ?? segmentReversed(linkedPlan, type);
  }
  function completedPointFor(
    studentId: string,
    forAssignment: ScheduleEntry & { type: PlanType },
  ): RangePoint {
    return (
      completionOverrides[`${studentId}::${forAssignment.type}`] ??
      dayFinishPoint(forAssignment, reversedForStudent(studentId, forAssignment.type))
    );
  }
  function setCompletedPoint(studentId: string, type: PlanType, point: RangePoint) {
    setCompletionOverrides((prev) => ({ ...prev, [`${studentId}::${type}`]: point }));
  }
  /** Clamps a teacher-picked completion point to what the student could
   * plausibly have reached: no earlier than the start of the day's own ward,
   * and no further than the end of their whole plan — a keen student may
   * recite past today's ward into the following days, but never past the plan
   * itself. Both bounds are read in the plan's own direction, then applied
   * low→high the way slices are always stored. */
  function clampReached(
    point: RangePoint,
    assignment: ScheduleEntry & { type: PlanType },
    studentId: string,
  ): RangePoint {
    const reversed = reversedForStudent(studentId, assignment.type);
    const dayStart = reversed
      ? { surahNumber: assignment.surahEnd, ayah: assignment.ayahEnd }
      : { surahNumber: assignment.surahStart, ayah: assignment.ayahStart };
    const ownSchedule = (progressByStudentId[studentId]?.effectiveSchedule ?? []).filter(
      (o) => o.type === assignment.type,
    );
    const finish = planFinishPoint(ownSchedule, reversed) ?? dayFinishPoint(assignment, reversed);
    const loFlat = Math.min(toFlatIndex(dayStart), toFlatIndex(finish));
    const hiFlat = Math.max(toFlatIndex(dayStart), toFlatIndex(finish));
    return fromFlatIndex(Math.max(loFlat, Math.min(hiFlat, toFlatIndex(point))));
  }
  /** The picker's own selectable window — the same bounds as `clampReached`,
   * obtained by clamping the mushaf's own extremes. */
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
    const perStudent = (progressByStudentId[studentId]?.effectiveSchedule ?? []).filter(
      (o) => toDateOnly(o.date) === effectiveDate,
    );
    return perStudent.length > 0 ? perStudent : dayAssignments;
  }

  const isFutureDay = effectiveDate > today;

  const saveStudent = createSaveStudent({
    isFutureDay,
    selected,
    evalFor,
    openPlan,
    linkedPlan,
    openTypes,
    openWardFor,
    setLastSavedId,
    bulkEvaluate,
    teacherId,
    effectiveDate,
    openEntries,
    deleteOpenWard,
    upsertOpenWard,
    wardDirectionFor,
    setOpenWardEdits,
    setWardDirEdits,
    assignmentsForStudent,
    completedPointFor,
    reversedForStudent,
    recordOccurrence,
  });

  return {
    contexts,
    dayNotice,
    effectiveDate,
    isFutureDay,
    loadingPlans,
    loadingStudents,
    loadingTracks,
    readOnly,
    savedById,
    savedTodayReady,
    scheduledSorted,
    selected,
    setOverrides,
    setSelected,
    setSelectedDate,
    students,
    topAttendanceRows,
    topScoreRows,
    history,
    dayChips,
    scheduledSet,
    setDayNotice,
    trackRef,
    assignmentsForStudent,
    bulkEvaluate,
    evalFor,
    expandedStudentId,
    lastSavedId,
    linkedPlan,
    openPlan,
    openTypes,
    openWardFor,
    planPanelStudentId,
    progressByStudentId,
    rubric,
    rubricTotalMax,
    saveStudent,
    setAttendance,
    setOpenWardEdits,
    setScore,
    setWardDirEdits,
    suggestedFromFor,
    togglePlanPanel,
    toggleStudent,
    unlockStudent,
    unlockedIds,
    wardDirectionFor,
    clampReached,
    completedPointFor,
    reachedBounds,
    reversedForStudent,
    setCompletedPoint,
  };
}

export type TeacherAttendanceData = ReturnType<typeof useTeacherAttendanceData>;
