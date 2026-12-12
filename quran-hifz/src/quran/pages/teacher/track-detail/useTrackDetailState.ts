import { useEffect, useMemo, useRef, useState } from "react";
import { usePortal } from "../../../context/PortalContext";
import { useTracks, useAddTeacherToTrack, TRACK_DETAIL_ID_KEY } from "../../../api/tracks";
import { useTeachers } from "../../../api/teachers";
import { useStudents, type Student } from "../../../api/students";
import {
  useQuranPlans,
  useGenerateSchedule,
  useUpdateScheduleEntry,
  type RangePoint,
  type ScheduleEntry,
  type PlanType,
  segmentReversed,
  isOpenPlan,
} from "../../../api/quran-plans";
import { useOpenWardEntries, useUpsertOpenWard, useDeleteOpenWard } from "../../../api/open-ward";
import { type WardDirection } from "../../../lib/openWard";
import { type OpenWardValue } from "../../../components/common/OpenWardPicker";
import { useEvaluations, useRubric, useBulkEvaluate } from "../../../api/evaluations";
import {
  useRecordStudentOccurrence,
  useStudentPlanProgressList,
} from "../../../api/student-plan-progress";
import { planCoversStudent } from "../../../components/common/IndividualPlanPanel";
import { useTableControls } from "../../../lib/useTableControls";
import { totalMaxOf, DEFAULT_GRADE_RUBRIC } from "../../../lib/evaluationRubric";
import { surahName, toDateOnly, buildDayChips, type StudentEval, type TabKey } from "./helpers";
import { createScheduleEditHandlers } from "./scheduleEditHandlers";

/* ─── TeacherTrackDetail data: queries, mutations, state, effects ─── */
export function useTrackDetailState() {
  const { user, showPage, readOnly } = usePortal();
  // Changing the plan or moving students into the halqa is the admin's call;
  // teachers (and read-only supervisors) only see the roster and the plan.
  const isAdmin = user?.role === "admin";
  const teacherId = user?.profileId as string | undefined;
  const [trackId] = useState(() => sessionStorage.getItem(TRACK_DETAIL_ID_KEY));

  // No GET /tracks/:id endpoint used here — reuse the same teacher-scoped list
  // the Tracks page already fetches (small list, cheap) and find this one
  // client-side, exactly as before.
  const { data: tracks = [], isLoading: loadingTracks } = useTracks(undefined, teacherId);
  const { data: allTeachers = [] } = useTeachers();
  const addTeacherToTrack = useAddTeacherToTrack();
  const [addTeacherId, setAddTeacherId] = useState("");
  const track = tracks.find((t) => t._id === trackId);

  // `Student.track` is now the sole membership mechanism — the roster is a
  // direct query, no more halqa-mediated derivation.
  const { data: rosterStudents = [] } = useStudents({ track: track?._id }, { enabled: !!track });
  const roster: Student[] = rosterStudents;
  const [messageParentsOpen, setMessageParentsOpen] = useState(false);

  const [tab, setTab] = useState<TabKey>("students");
  const [view, setView] = useState<"overview" | "session">("overview");
  // Session view (UI-only): which student's panel is open, list search, the
  // phone list sheet, and a pending "advance after this save succeeds" marker.
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [studentSearch, setStudentSearch] = useState("");
  const [studentSheetOpen, setStudentSheetOpen] = useState(false);
  const [manageStudentsOpen, setManageStudentsOpen] = useState(false);
  const [advanceAfter, setAdvanceAfter] = useState<{ id: string; at: number } | null>(null);
  // Only one of the plan tab's expandable sections (link-another-plan /
  // schedule table) can be open at once — opening one closes the others.
  // ("Edit" now navigates to the dedicated plan form page instead.)
  const [openPlanSection, setOpenPlanSection] = useState<"link" | "schedule" | null>(null);
  function togglePlanSection(section: "link" | "schedule") {
    if (!guardDiscardDayEdit()) return;
    setOpenPlanSection((cur) => (cur === section ? null : section));
    setEditingDay(null);
  }
  const [expandedStudentId, setExpandedStudentId] = useState<string | null>(null);
  const [overrides, setOverrides] = useState<Record<string, StudentEval>>({});
  // Which surah+ayah each student actually reached today, per ward type —
  // defaults to that ward's full assigned end point (i.e. "finished it all")
  // until the teacher pulls it back for a student who fell short. Keyed by
  // `${studentId}::${type}` since a student can now have two independent
  // wards (حفظ and مراجعة) due the same day.
  const [completionOverrides, setCompletionOverrides] = useState<Record<string, RangePoint>>({});
  const recordOccurrence = useRecordStudentOccurrence();
  const [unlockedIds, setUnlockedIds] = useState<Set<string>>(new Set());
  const [lastSavedId, setLastSavedId] = useState<string | null>(null);
  const [dayNotice, setDayNotice] = useState<string | null>(null);
  const [selectedDate, setSelectedDate] = useState("");
  const [planPanelStudentId, setPlanPanelStudentId] = useState<string | null>(null);

  const { data: linkedPlans = [] } = useQuranPlans(track ? { track: track._id } : undefined);
  // A plan can carry a stale `track` field left over from before its
  // targetType was switched to "students" (see planCoversStudent above), so
  // useQuranPlans({track}) can return several plans for this track — prefer
  // the one actually targeting the whole track (targetType: "track") over a
  // narrower students-only plan that merely still points at it, regardless of
  // which was created/updated more recently.
  const linkedPlan = linkedPlans.find((p) => p.targetType === "track") ?? linkedPlans[0];
  // Reverse-direction plan → display the assigned ward in the plan's own
  // direction ("من" nearer the plan's start). Display-only; storage stays low→high.
  const rangeReversed =
    !!linkedPlan && segmentReversed(linkedPlan, linkedPlan?.todayAssignments?.[0]?.type);

  // Each student can now have their own effective schedule (absence/shortfall
  // reflow, manual per-student overrides), so "today's assigned portion" is
  // no longer one shared value for the whole track — fetch every covered
  // student's own progress in one batched hook call.
  // Depends on `rosterStudents` (the stable react-query reference), not the
  // derived `roster` array — `roster` is a brand-new array every render, so
  // without `rosterStudents` here this locked onto whatever roster existed at
  // the moment `track`/`linkedPlan` first settled (often still empty, since
  // useStudents resolves later) and never recomputed once the real roster
  // arrived, leaving every student's progress permanently empty.
  const coveredStudentIds = useMemo(() => {
    if (!track || !linkedPlan) return [];
    return rosterStudents.map((s) => s._id).filter((id) => planCoversStudent(linkedPlan, id));
  }, [track, linkedPlan, rosterStudents]);
  const progressByStudentId = useStudentPlanProgressList(linkedPlan?._id, coveredStudentIds);

  // Open-ward plan (no fixed range): the teacher records each day what the
  // student actually memorized — see openWardFor/saveStudent below.
  const openPlan = isOpenPlan(linkedPlan);
  const { data: openEntries = [] } = useOpenWardEntries(openPlan ? linkedPlan?._id : undefined);
  const upsertOpenWard = useUpsertOpenWard();
  const deleteOpenWard = useDeleteOpenWard();
  // Unsaved per-student edits, keyed `${studentId}::${type}`.
  const [openWardEdits, setOpenWardEdits] = useState<Record<string, OpenWardValue>>({});
  // Direction the teacher flipped to by hand, same keys — beats any guess.
  const [wardDirEdits, setWardDirEdits] = useState<Record<string, WardDirection>>({});

  const generateSchedule = useGenerateSchedule();
  const updateScheduleEntry = useUpdateScheduleEntry();
  const [editingDay, setEditingDay] = useState<ScheduleEntry | null>(null);
  const [dayRangeStart, setDayRangeStart] = useState<RangePoint>({ surahNumber: 1, ayah: 1 });
  const [dayRangeEnd, setDayRangeEnd] = useState<RangePoint>({ surahNumber: 1, ayah: 1 });
  const [dayPageStart, setDayPageStart] = useState(1);
  const [dayPageEnd, setDayPageEnd] = useState(1);
  const [dayJuz, setDayJuz] = useState(1);
  const [dayError, setDayError] = useState("");

  // Search/filter/sort/pagination for the plan schedule table. Row editing is
  // keyed by `editingDay.occurrenceIndex`, not by visible position, so an open
  // edit survives paging/sorting.
  const scheduleRows = useMemo(() => linkedPlan?.schedule ?? [], [linkedPlan]);
  const scheduleTypes = useMemo(
    () => [...new Set(scheduleRows.map((s) => s.type))],
    [scheduleRows],
  );
  const schedTbl = useTableControls(scheduleRows, {
    search: (s) => [surahName(s.surahStart), surahName(s.surahEnd), s.juz, s.type],
    sorters: {
      idx: (s) => s.occurrenceIndex,
      date: (s) => toDateOnly(s.date),
      juz: (s) => s.juz,
      pages: (s) => Math.min(s.pageStart, s.pageEnd),
    },
    filters: {
      type: (s, v) => s.type === v,
      when: (s, v) => {
        const d = toDateOnly(s.date);
        const nowD = new Date();
        const todayIso = `${nowD.getFullYear()}-${String(nowD.getMonth() + 1).padStart(2, "0")}-${String(nowD.getDate()).padStart(2, "0")}`;
        return v === "past" ? d < todayIso : v === "today" ? d === todayIso : d > todayIso;
      },
    },
    pageSize: 20,
  });
  const {
    isDayEditDirty,
    guardDiscardDayEdit,
    handleScheduleToggle,
    startEditDay,
    handleRegenerateSchedule,
    saveEditDay,
  } = createScheduleEditHandlers({
    openPlanSection,
    setOpenPlanSection,
    linkedPlan,
    generateSchedule,
    updateScheduleEntry,
    editingDay,
    setEditingDay,
    dayRangeStart,
    setDayRangeStart,
    dayRangeEnd,
    setDayRangeEnd,
    dayPageStart,
    setDayPageStart,
    dayPageEnd,
    setDayPageEnd,
    dayJuz,
    setDayJuz,
    setDayError,
  });

  // Local calendar date, not UTC (`toISOString()` lags a day behind local
  // wall-clock time for the first `offset` hours of each day in any UTC+ tz).
  const now = new Date();
  const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;

  const { scheduledSet, scheduledSorted, assignmentByDate, dayChips, effectiveDate } =
    useMemo(() => {
      const set = new Set<string>();
      const byDate = new Map<string, (ScheduleEntry & { type: PlanType })[]>();
      for (const e of linkedPlan?.schedule ?? []) {
        if (!e.date) continue;
        const d = toDateOnly(e.date);
        set.add(d);
        const list = byDate.get(d) ?? [];
        list.push(e);
        byDate.set(d, list);
      }
      const sorted = Array.from(set).sort();
      const chips = sorted.length ? buildDayChips(sorted[0], sorted[sorted.length - 1], today) : [];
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
    }, [linkedPlan, selectedDate, today]);

  // No active plan (no scheduled days) → attendance/evaluation can't be saved
  // until a plan is added, so the save controls are disabled.
  const noActivePlan = scheduledSorted.length === 0;

  // Block an actual tab close/refresh/URL navigation while a day edit is
  // unsaved — browsers show their own built-in confirmation text (custom
  // messages are ignored by modern browsers), but it does stop the leave.
  useEffect(() => {
    function onBeforeUnload(e: BeforeUnloadEvent) {
      if (isDayEditDirty()) {
        e.preventDefault();
        e.returnValue = "";
      }
    }
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editingDay, dayRangeStart, dayRangeEnd]);

  // Reset per-student edits when the effective day changes, so one day's
  // edits don't leak into another day for the same students.
  useEffect(() => {
    setOverrides({});
    setUnlockedIds(new Set());
    setCompletionOverrides({});
    setOpenWardEdits({});
    setWardDirEdits({});
    setExpandedStudentId(null);
    setDayNotice(null);
  }, [effectiveDate]);

  const trackRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = trackRef.current?.querySelector(".day-chip.active") as HTMLElement | null;
    el?.scrollIntoView({ inline: "center", block: "nearest" });
  }, [effectiveDate, dayChips]);

  const { data: savedForDay = [], isFetched: savedForDayReady } = useEvaluations(
    track ? { track: track._id, from: effectiveDate, to: effectiveDate } : undefined,
  );
  const savedById: Record<string, StudentEval> = {};
  for (const r of savedForDay) {
    const id = typeof r.student === "string" ? r.student : (r.student?._id ?? "");
    savedById[id] = {
      attendanceStatus: r.attendanceStatus,
      scores: Object.fromEntries((r.criteria ?? []).map((c) => [c.key, c.value])),
    };
  }
  // Grading split comes from the plan governing this track; falls back to the
  // historical default when no single plan resolves.
  const { data: rubricData } = useRubric(track ? { track: track._id } : undefined);
  const rubric = rubricData?.rubric ?? DEFAULT_GRADE_RUBRIC;
  const rubricTotalMax = totalMaxOf(rubric);

  const bulkEvaluate = useBulkEvaluate();

  // Once a student's save succeeds, re-lock their row automatically — reopening
  // it again requires an explicit "تعديل" tap, same "sent once" guard as
  // TeacherAttendance but scoped to a single student instead of the whole day.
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

  // Session «حفظ والتالي» (UI-only): once THAT save's evaluation succeeds,
  // select the next not-yet-recorded student. A failed save clears the marker.
  useEffect(() => {
    if (!advanceAfter) return;
    if (bulkEvaluate.submittedAt < advanceAfter.at || lastSavedId !== advanceAfter.id) return;
    if (bulkEvaluate.isError) {
      setAdvanceAfter(null);
      return;
    }
    if (!bulkEvaluate.isSuccess) return;
    const i = roster.findIndex((st) => st._id === advanceAfter.id);
    const order = [...roster.slice(i + 1), ...roster.slice(0, Math.max(i, 0))];
    const next = order.find((st) => st._id !== advanceAfter.id && !savedById[st._id]);
    if (next) setSelectedId(next._id);
    setAdvanceAfter(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    advanceAfter,
    bulkEvaluate.isSuccess,
    bulkEvaluate.isError,
    bulkEvaluate.submittedAt,
    lastSavedId,
  ]);

  const isFutureDay = effectiveDate > today;

  return {
    user,
    showPage,
    readOnly,
    isAdmin,
    teacherId,
    trackId,
    tracks,
    loadingTracks,
    allTeachers,
    addTeacherToTrack,
    addTeacherId,
    setAddTeacherId,
    track,
    rosterStudents,
    roster,
    messageParentsOpen,
    setMessageParentsOpen,
    tab,
    setTab,
    view,
    setView,
    selectedId,
    setSelectedId,
    studentSearch,
    setStudentSearch,
    studentSheetOpen,
    setStudentSheetOpen,
    manageStudentsOpen,
    setManageStudentsOpen,
    advanceAfter,
    setAdvanceAfter,
    openPlanSection,
    setOpenPlanSection,
    togglePlanSection,
    expandedStudentId,
    setExpandedStudentId,
    overrides,
    setOverrides,
    completionOverrides,
    setCompletionOverrides,
    recordOccurrence,
    unlockedIds,
    setUnlockedIds,
    lastSavedId,
    setLastSavedId,
    dayNotice,
    setDayNotice,
    selectedDate,
    setSelectedDate,
    planPanelStudentId,
    setPlanPanelStudentId,
    linkedPlans,
    linkedPlan,
    rangeReversed,
    coveredStudentIds,
    progressByStudentId,
    openPlan,
    openEntries,
    upsertOpenWard,
    deleteOpenWard,
    openWardEdits,
    setOpenWardEdits,
    wardDirEdits,
    setWardDirEdits,
    generateSchedule,
    updateScheduleEntry,
    editingDay,
    setEditingDay,
    dayRangeStart,
    setDayRangeStart,
    dayRangeEnd,
    setDayRangeEnd,
    dayPageStart,
    setDayPageStart,
    dayPageEnd,
    setDayPageEnd,
    dayJuz,
    setDayJuz,
    dayError,
    setDayError,
    scheduleRows,
    scheduleTypes,
    schedTbl,
    isDayEditDirty,
    guardDiscardDayEdit,
    handleScheduleToggle,
    startEditDay,
    handleRegenerateSchedule,
    saveEditDay,
    now,
    today,
    scheduledSet,
    scheduledSorted,
    assignmentByDate,
    dayChips,
    effectiveDate,
    noActivePlan,
    trackRef,
    savedForDay,
    savedForDayReady,
    savedById,
    rubricData,
    rubric,
    rubricTotalMax,
    bulkEvaluate,
    isFutureDay,
  };
}

export type TrackDetailState = ReturnType<typeof useTrackDetailState>;
