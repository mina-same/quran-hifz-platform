import { useMemo, useState } from "react";
import { RUBRIC_TOTAL_DEGREES, totalMaxOf } from "../../../lib/evaluationRubric";
import { toast } from "sonner";
import { usePortal } from "../../../context/PortalContext";
import { useTopbar } from "../../../context/useTopbar";
import {
  useCreateQuranPlan,
  useUpdateQuranPlan,
  PLAN_FORM_HANDOFF_KEY,
  type PlanFormHandoff,
  type PlanType,
  type QuranPlan,
} from "../../../api/quran-plans";
import { useTracks } from "../../../api/tracks";
import { useTeachers } from "../../../api/teachers";
import { useStudents } from "../../../api/students";
import { useStudentPlanProgressList } from "../../../api/student-plan-progress";
import { useTableControls } from "../../../lib/useTableControls";
import {
  computeMultiScheduleBreakdown,
  computeOpenScheduleDates,
  validateSegmentDays,
} from "../../../lib/quranRange";
import {
  PLAN_TYPES,
  type FormSegment,
  emptySegment,
  type FormFields,
  EMPTY,
  fieldsFromPlan,
} from "./helpers";

export function usePlanForm() {
  const { user, showPage } = usePortal();
  const teacherId = user?.profileId;

  const [handoff] = useState<PlanFormHandoff | null>(() => {
    const raw = sessionStorage.getItem(PLAN_FORM_HANDOFF_KEY);
    sessionStorage.removeItem(PLAN_FORM_HANDOFF_KEY);
    if (!raw) return null;
    try {
      return JSON.parse(raw) as PlanFormHandoff;
    } catch {
      return null;
    }
  });

  const { data: tracks = [] } = useTracks(undefined, teacherId);
  const { data: allStudents = [] } = useStudents();
  // Only the admin portal needs this — a logged-in teacher already has a
  // fixed `teacherId` and never sees the teacher picker below.
  const { data: allTeachers = [] } = useTeachers();

  const createPlan = useCreateQuranPlan();
  const updatePlan = useUpdateQuranPlan();

  const [planRecord, setPlanRecord] = useState<QuranPlan | null>(
    handoff?.mode === "edit" ? handoff.plan : null,
  );
  const [planPanelStudentId, setPlanPanelStudentId] = useState<string | null>(null);

  const [form, setForm] = useState<FormFields>(() => {
    if (handoff?.mode === "edit") return fieldsFromPlan(handoff.plan);
    if (handoff?.mode === "duplicate") return fieldsFromPlan(handoff.plan, " (نسخة)");
    if (handoff?.mode === "create" && handoff.trackId) {
      return { ...EMPTY, targetType: "track", track: handoff.trackId, teacher: teacherId ?? "" };
    }
    return { ...EMPTY, teacher: teacherId ?? "" };
  });
  const [formError, setFormError] = useState("");
  // Holidays are only meaningful inside the plan's own window, so both
  // inputs are bounded by it (the end bound only exists for a date-ended plan).
  const holidayBoundMin = form.startDate || undefined;
  const holidayBoundMax = form.endType === "date" && form.endDate ? form.endDate : undefined;
  const [holidayFrom, setHolidayFrom] = useState("");
  const [holidayTo, setHolidayTo] = useState("");

  /** Every calendar day from `from` to `to` inclusive, as bare YYYY-MM-DD.
   * Reversed input is tolerated and the span is capped at a year. */
  function expandDateRange(from: string, to?: string): string[] {
    if (!from) return [];
    if (!to || to === from) return [from];
    const [lo, hi] = from <= to ? [from, to] : [to, from];
    const out: string[] = [];
    let cur = lo;
    let guard = 0;
    while (cur <= hi && guard < 366) {
      out.push(cur);
      const [y, m, d] = cur.split("-").map(Number);
      cur = new Date(Date.UTC(y, m - 1, d + 1)).toISOString().split("T")[0];
      guard++;
    }
    return out;
  }

  /** Adds a holiday date — or a whole span of them — keeping the list deduped
   * and chronological. `holidays` stays one entry per day, so a range is only
   * an input convenience: leaving "إلى" empty adds the single "من" day. */
  function addHolidays(from: string, to?: string) {
    const added = expandDateRange(from, to);
    if (added.length === 0) return;
    const merged = Array.from(new Set([...form.holidays, ...added])).sort();
    if (merged.length === form.holidays.length) return;
    sf("holidays", merged);
  }

  function sf<K extends keyof FormFields>(k: K, v: FormFields[K]) {
    setForm((p) => ({ ...p, [k]: v }));
  }

  const title =
    handoff?.mode === "edit"
      ? "تعديل الخطة"
      : handoff?.mode === "duplicate"
        ? "نسخ الخطة"
        : "خطة قرآنية جديدة";
  /** Adds or removes a whole type. Removing one frees its days for the others. */
  /** "ختمة" can't be combined with any other type — selecting it drops
   * whatever else was selected, and selecting حفظ/مراجعة while ختمة is
   * active drops ختمة. validateSegmentDays enforces this server-side too. */
  function toggleType(type: PlanType) {
    setForm((p) => {
      if (p.segments.some((sg) => sg.type === type)) {
        return { ...p, segments: p.segments.filter((sg) => sg.type !== type) };
      }
      const segments =
        type === "ختمة"
          ? [emptySegment(type)]
          : [...p.segments.filter((sg) => sg.type !== "ختمة"), emptySegment(type)];
      return { ...p, segments };
    });
  }

  /** ختمة is a fixed range by definition, so turning the plan open drops it
   * (falling back to حفظ if it was the only type). */
  function setOpenWard(openWard: boolean) {
    setForm((p) => {
      if (!openWard) return { ...p, openWard };
      const kept = p.segments.filter((sg) => sg.type !== "ختمة");
      return { ...p, openWard, segments: kept.length > 0 ? kept : [emptySegment("حفظ")] };
    });
  }

  function updateSegment(type: PlanType, patch: Partial<FormSegment>) {
    setForm((p) => ({
      ...p,
      segments: p.segments.map((sg) => (sg.type === type ? { ...sg, ...patch } : sg)),
    }));
  }

  /** Weekdays used by at least one segment, regardless of type. Both types
   * may now run on the same day, so this no longer tracks ownership — it
   * only powers the holiday tooltip below (is this weekday active at all). */
  const activeWeekdays = useMemo(() => {
    const days = new Set<string>();
    for (const sg of form.segments) for (const d of sg.days) days.add(d);
    return days;
  }, [form.segments]);

  const { data: trackStudents = [] } = useStudents(
    { track: form.track },
    { enabled: form.targetType === "track" && !!form.track },
  );

  const rosterStudents =
    form.targetType === "track"
      ? trackStudents
      : allStudents.filter((s) => form.students.includes(s._id));

  const progressByStudentId = useStudentPlanProgressList(
    planRecord?._id,
    rosterStudents.map((s) => s._id),
  );

  async function handleSubmit() {
    if (!form.name.trim()) {
      setFormError("اسم الخطة مطلوب");
      return;
    }
    // Same rule the server enforces: at least one type, every type with days,
    // and no weekday claimed twice.
    const segmentError = validateSegmentDays(form.segments);
    if (segmentError) {
      setFormError(segmentError);
      return;
    }
    if (form.targetType === "track" && !form.track) {
      setFormError("يرجى اختيار مسار");
      return;
    }
    if (form.targetType === "students" && form.students.length === 0) {
      setFormError("يرجى اختيار طالب واحد على الأقل");
      return;
    }
    if (!teacherId && !form.teacher) {
      setFormError("يرجى اختيار معلم");
      return;
    }
    if (!form.startDate) {
      setFormError("يرجى تحديد تاريخ البداية");
      return;
    }
    if (form.endType === "activeDays" && !form.activeDaysCount) {
      setFormError("يرجى تحديد عدد الأيام النشطة");
      return;
    }
    if (form.endType === "date" && !form.endDate) {
      setFormError("يرجى تحديد تاريخ الانتهاء");
      return;
    }
    if (form.endType === "date" && form.endDate && form.endDate < form.startDate) {
      setFormError("تاريخ الانتهاء يجب أن يكون بعد تاريخ البداية");
      return;
    }
    if (form.gradeRubric.length === 0) {
      setFormError("يرجى إضافة بند واحد على الأقل لتقسيمة الدرجات");
      return;
    }
    if (form.gradeRubric.some((c) => !c.label.trim())) {
      setFormError("يرجى تسمية كل بنود تقسيمة الدرجات");
      return;
    }
    if (form.gradeRubric.some((c) => !Number.isFinite(c.max) || c.max <= 0)) {
      setFormError("درجة كل بند يجب أن تكون رقماً أكبر من صفر");
      return;
    }
    if (totalMaxOf(form.gradeRubric) !== RUBRIC_TOTAL_DEGREES) {
      setFormError(
        `مجموع درجات البنود يجب أن يساوي ${RUBRIC_TOTAL_DEGREES} بالضبط (الحالي ${totalMaxOf(form.gradeRubric)})`,
      );
      return;
    }

    // rangeStart may deliberately sit after rangeEnd in mushaf order — a
    // reverse-direction plan (e.g. starting at An-Nas and working backward
    // toward Al-Fatiha) — so no ordering check here.
    setFormError("");
    const body: Record<string, unknown> = {
      name: form.name.trim(),
      description: form.description.trim() || undefined,
      segments: form.openWard
        ? form.segments.map((sg) => ({ type: sg.type, days: sg.days }))
        : form.segments,
      // Immutable server-side — only sent on create.
      openWard: planRecord ? undefined : form.openWard,
      teacher: teacherId ?? form.teacher,
      targetType: form.targetType,
      track: form.targetType === "track" ? form.track : undefined,
      students: form.targetType === "students" ? form.students : undefined,
      holidays: form.holidays,
      startDate: form.startDate || undefined,
      endType: form.endType,
      activeDaysCount: form.endType === "activeDays" ? Number(form.activeDaysCount) : undefined,
      endDate: form.endType === "date" ? form.endDate : undefined,
      gradeRubric: form.gradeRubric.map((c) => ({
        ...c,
        label: c.label.trim(),
        max: Number(c.max),
      })),
    };

    try {
      const result = planRecord
        ? await updatePlan.mutateAsync({ id: planRecord._id, ...body })
        : await createPlan.mutateAsync(body);
      setPlanRecord(result.data);
      toast.success("تم حفظ الخطة");
    } catch (e) {
      setFormError((e as Error).message);
    }
  }

  useTopbar(
    "ti-target",
    title,
    <button className="topbar-btn btn-ghost" onClick={() => showPage("plans")}>
      <i className="ti ti-arrow-right" /> الخطط
    </button>,
  );

  const isPending = createPlan.isPending || updatePlan.isPending;

  // Live day-by-day preview of how the range divides across the plan's days —
  // computed client-side from the current form state (the server produces the
  // identical breakdown once the plan is saved). Empty until enough is filled in.
  const schedulePreview = useMemo(() => {
    if (form.segments.every((sg) => sg.days.length === 0)) return [];
    if (form.endType === "activeDays" && !form.activeDaysCount) return [];
    if (form.endType === "date" && !form.endDate) return [];
    if (!form.startDate) return [];
    try {
      return computeMultiScheduleBreakdown({
        holidays: form.holidays,
        startDate: new Date(`${form.startDate}T00:00:00`),
        endType: form.endType,
        activeDaysCount: form.endType === "activeDays" ? Number(form.activeDaysCount) : undefined,
        endDate:
          form.endType === "date" && form.endDate
            ? new Date(`${form.endDate}T00:00:00`)
            : undefined,
        segments: form.segments.filter((sg) => sg.days.length > 0),
      });
    } catch {
      return [];
    }
  }, [
    form.segments,
    form.holidays,
    form.startDate,
    form.endType,
    form.activeDaysCount,
    form.endDate,
  ]);

  // Open-ward preview: just which types fall on which days — no slice.
  const openPreview = useMemo(() => {
    if (!form.openWard) return [];
    if (form.segments.every((sg) => sg.days.length === 0)) return [];
    if (form.endType === "activeDays" && !form.activeDaysCount) return [];
    if (form.endType === "date" && !form.endDate) return [];
    if (!form.startDate) return [];
    return computeOpenScheduleDates({
      holidays: form.holidays,
      startDate: new Date(`${form.startDate}T00:00:00`),
      endType: form.endType,
      activeDaysCount: form.endType === "activeDays" ? Number(form.activeDaysCount) : undefined,
      endDate:
        form.endType === "date" && form.endDate ? new Date(`${form.endDate}T00:00:00`) : undefined,
      segments: form.segments
        .filter((sg) => sg.days.length > 0)
        .map((sg) => ({ type: sg.type, days: sg.days })),
    });
  }, [
    form.openWard,
    form.segments,
    form.holidays,
    form.startDate,
    form.endType,
    form.activeDaysCount,
    form.endDate,
  ]);

  // Sort + pagination for the two preview tables (no search — it's a live preview).
  const previewTbl = useTableControls(schedulePreview, {
    sorters: {
      idx: (s) => s.occurrenceIndex,
      type: (s) => s.type,
      date: (s) => new Date(s.date).getTime(),
      juz: (s) => s.juz,
      pages: (s) => Math.min(s.pageStart, s.pageEnd),
    },
    pageSize: 20,
  });
  const openPreviewTbl = useTableControls(openPreview, {
    sorters: {
      idx: (s) => s.occurrenceIndex,
      type: (s) => s.type,
      date: (s) => new Date(s.date).getTime(),
    },
    pageSize: 20,
  });

  // The header badge shows the plan's first type; the full set is listed in
  // the per-type cards below.
  const headerTypeCfg = PLAN_TYPES.find((t) => t.value === form.segments[0]?.type) ?? PLAN_TYPES[0];

  const requestedOccurrences =
    form.endType === "activeDays" ? Number(form.activeDaysCount || 0) : schedulePreview.length;
  // An open plan has no pages to run out of.
  const previewShortfall =
    !form.openWard && requestedOccurrences > 0 && schedulePreview.length < requestedOccurrences;
  // `schedulePreview` now holds one row per segment per day (both types'
  // entries merged), so counting rows double-counts any day حفظ and مراجعة
  // share. `activeDaysCount` means distinct calendar days — count those.
  const previewDayCount = new Set(
    (form.openWard ? openPreview : schedulePreview).map((s) => s.date),
  ).size;

  return {
    showPage,
    teacherId,
    tracks,
    allStudents,
    allTeachers,
    planRecord,
    planPanelStudentId,
    setPlanPanelStudentId,
    form,
    setForm,
    formError,
    holidayBoundMin,
    holidayBoundMax,
    holidayFrom,
    setHolidayFrom,
    holidayTo,
    setHolidayTo,
    addHolidays,
    sf,
    toggleType,
    setOpenWard,
    updateSegment,
    activeWeekdays,
    rosterStudents,
    progressByStudentId,
    handleSubmit,
    isPending,
    schedulePreview,
    openPreview,
    previewTbl,
    openPreviewTbl,
    headerTypeCfg,
    previewShortfall,
    previewDayCount,
  };
}

export type PlanForm = ReturnType<typeof usePlanForm>;
