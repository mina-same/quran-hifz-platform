import {
  type RangePoint,
  type ScheduleEntry,
  type PlanType,
  segmentReversed,
} from "../../../api/quran-plans";
import { entryStudentId, type OpenWardType } from "../../../api/open-ward";
import { inferWardDirection, type WardDirection } from "../../../lib/openWard";
import { type OpenWardValue } from "../../../components/common/OpenWardPicker";
import {
  toFlatIndex,
  fromFlatIndex,
  isReversedSchedule,
  dayFinishPoint,
  planFinishPoint,
  nextWardStart,
} from "../../../lib/quranRange";
import { toDateOnly, type StudentEval, blankEval } from "./helpers";
import { type TrackDetailState } from "./useTrackDetailState";

/* ─── TeacherTrackDetail per-student session helpers (no hooks) ─── */
export function createSessionHelpers(s: TrackDetailState) {
  const {
    setExpandedStudentId,
    overrides,
    setOverrides,
    completionOverrides,
    setCompletionOverrides,
    setUnlockedIds,
    linkedPlan,
    progressByStudentId,
    openPlan,
    openEntries,
    openWardEdits,
    wardDirEdits,
    today,
    assignmentByDate,
    effectiveDate,
    savedById,
    rubric,
  } = s;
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
  function toggleStudent(studentId: string) {
    setExpandedStudentId((cur) => (cur === studentId ? null : studentId));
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

  // The types due on the selected day of an open-ward plan (its date-only schedule).
  const openTypes: OpenWardType[] = openPlan
    ? (assignmentByDate.get(effectiveDate) ?? []).map((a) => a.type as OpenWardType)
    : [];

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

  // Each student's own assigned portion(s) for the selected day — falls back
  // to the shared plan schedule (assignmentByDate) for anyone with no
  // individual overlay yet, matching the API's own graceful-degradation
  // behavior. Plural: a day can now carry up to one entry per type (حفظ and
  // مراجعة) when both share the same weekday, instead of always exactly one.
  function assignmentsForStudent(studentId: string): (ScheduleEntry & { type: PlanType })[] {
    const perStudent = (progressByStudentId[studentId]?.effectiveSchedule ?? []).filter(
      (o) => toDateOnly(o.date) === effectiveDate,
    );
    return perStudent.length > 0 ? perStudent : (assignmentByDate.get(effectiveDate) ?? []);
  }

  return {
    evalFor,
    setAttendance,
    setScore,
    toggleStudent,
    unlockStudent,
    reversedForStudent,
    completedPointFor,
    setCompletedPoint,
    clampReached,
    reachedBounds,
    openTypes,
    openWardFor,
    wardHistory,
    wardDirectionFor,
    suggestedFromFor,
    assignmentsForStudent,
  };
}

export type SessionHelpers = ReturnType<typeof createSessionHelpers>;
