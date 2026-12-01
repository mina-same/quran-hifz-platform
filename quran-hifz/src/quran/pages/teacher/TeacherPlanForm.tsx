import { useMemo, useState } from "react";
import {
  DEFAULT_GRADE_RUBRIC, RUBRIC_TOTAL_DEGREES, totalMaxOf, criterionKey, type GradeCriterion,
} from "../../lib/evaluationRubric";
import { toast } from "sonner";
import { usePortal } from "../../context/PortalContext";
import { useTopbar } from "../../context/useTopbar";
import {
  useCreateQuranPlan, useUpdateQuranPlan,
  PLAN_FORM_HANDOFF_KEY,
  type PlanFormHandoff, type PlanType, type RangePoint, type QuranPlan,
} from "../../api/quran-plans";
import { useTracks } from "../../api/tracks";
import { useTeachers } from "../../api/teachers";
import { useStudents } from "../../api/students";
import { useStudentPlanProgressList } from "../../api/student-plan-progress";
import { toAr, AR_LOCALE } from "../../../lib/format";
import { Card } from "../../components/common/Card";
import { Badge } from "../../components/common/Badge";
import { DaysOfWeekPicker } from "../../components/common/DaysOfWeekPicker";
import { SurahPointFields } from "../../components/common/SurahRangePicker";
import { IndividualPlanPanel } from "../../components/common/IndividualPlanPanel";
import { Pagination } from "../../components/common/Pagination";
import { SortTh } from "../../components/common/TableTools";
import { useTableControls } from "../../lib/useTableControls";
import { countRangeAyahs, pageRangeOfAyahRange, computeMultiScheduleBreakdown, computeOpenScheduleDates, surahName, WEEK_DAYS, validateSegmentDays} from "../../lib/quranRange";
import { NdCombobox } from "@/redesign/components";

function fmtDate(d: string) {
  return new Date(d).toLocaleDateString(AR_LOCALE, { year: "numeric", month: "short", day: "numeric" });
}

// "ختمة" is deliberately not offered here — a plan is حفظ, مراجعة, or both.
// A pre-existing ختمة plan can still be opened for edit (its card renders off
// `seg.type` directly, not this list); it just can't be (re-)selected here.
const PLAN_TYPES: { value: PlanType; label: string; icon: string; fg: string; bg: string }[] = [
  { value: "حفظ",    label: "حفظ",    icon: "ti-book-2",  fg: "var(--green)", bg: "var(--green-pale)" },
  { value: "مراجعة", label: "مراجعة", icon: "ti-refresh", fg: "#1d4ed8",      bg: "#eff6ff" },
];

// Plans are track-based only. "طلاب محددون" is intentionally the only other
// option offered here — per-student differentiation happens via individual
// plans, managed per student after the track plan is saved.
const TARGET_TYPES: { value: "track" | "students"; label: string; icon: string }[] = [
  { value: "track", label: "مسار كامل", icon: "ti-route" },
];

/** One type's track in the form: its own days and its own range. The plan's
 * window (start, end, holidays) is shared by every segment. */
type FormSegment = {
  type: PlanType;
  days: string[];
  rangeStart: RangePoint;
  rangeEnd: RangePoint;
};

function emptySegment(type: PlanType): FormSegment {
  return {
    type, days: [],
    rangeStart: { surahNumber: 1, ayah: 1 },
    rangeEnd: { surahNumber: 1, ayah: 1 },
  };
}

type FormFields = {
  name: string;
  description: string;
  /** One per selected type, max four. Their days must not overlap. */
  segments: FormSegment[];
  targetType: "track" | "students";
  /** Only editable from the admin portal (no `teacherId` of their own) — a
   * logged-in teacher always creates plans under their own id, set below. */
  teacher: string;
  track: string;
  students: string[];
  holidays: string[];
  startDate: string;
  endType: "activeDays" | "date";
  activeDaysCount: string;
  endDate: string;
  /** Daily grading split for this plan. Seeded from DEFAULT_GRADE_RUBRIC. */
  gradeRubric: GradeCriterion[];
  /** «بدون مقطع محدد» — no range; the teacher records each day what the
   * student memorized. Fixed once the plan exists. */
  openWard: boolean;
};

/** Today as a local `YYYY-MM-DD` string — built from local calendar fields
 * (not toISOString, which is UTC and drifts a day for TZs ahead of UTC). */
function todayISO(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

/** Distribution-bar palette — distinguishable in order, and each segment is
 *  also labelled in the legend so colour is never the only signal. */
const RUBRIC_BAR_COLORS = ["var(--green)", "#1d4ed8", "#c2410c", "#7c3aed", "#0891b2", "#b45309"];

const EMPTY: FormFields = {
  name: "", description: "",
  segments: [emptySegment("حفظ")],
  targetType: "track", teacher: "", track: "", students: [],
  holidays: [],
  startDate: todayISO(),
  endType: "activeDays",
  activeDaysCount: "10",
  endDate: "",
  gradeRubric: DEFAULT_GRADE_RUBRIC.map((c) => ({ ...c })),
  openWard: false,
};

function getId(v: { _id: string } | string) {
  return typeof v === "object" ? v._id : v;
}

function fieldsFromPlan(plan: QuranPlan, nameSuffix = ""): FormFields {
  return {
    name: `${plan.name}${nameSuffix}`, description: plan.description ?? "",
    // An open-ward plan's segments carry no range — the defaults are never
    // sent (see handleSubmit), they only keep FormSegment's shape total.
    segments: plan.segments.map((seg) => ({
      type: seg.type, days: seg.days,
      rangeStart: seg.rangeStart ?? { surahNumber: 1, ayah: 1 },
      rangeEnd: seg.rangeEnd ?? { surahNumber: 1, ayah: 1 },
    })),
    openWard: Boolean(plan.openWard),
    targetType: plan.targetType,
    teacher: plan.teacher ? getId(plan.teacher) : "",
    track: plan.track ? getId(plan.track) : "",
    students: (plan.students ?? []).map(getId),
    holidays: plan.holidays ?? [],
    startDate: plan.startDate ? plan.startDate.split("T")[0] : todayISO(),
    endType: plan.endType,
    activeDaysCount: plan.activeDaysCount ? String(plan.activeDaysCount) : "",
    endDate: plan.endDate ? plan.endDate.split("T")[0] : "",
    gradeRubric: plan.gradeRubric?.length
      ? plan.gradeRubric.map((c) => ({ ...c }))
      : DEFAULT_GRADE_RUBRIC.map((c) => ({ ...c })),
  };
}

export function TeacherPlanForm() {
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

  const [planRecord, setPlanRecord] = useState<QuranPlan | null>(handoff?.mode === "edit" ? handoff.plan : null);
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

  const title = handoff?.mode === "edit" ? "تعديل الخطة" : handoff?.mode === "duplicate" ? "نسخ الخطة" : "خطة قرآنية جديدة";
  /** Adds or removes a whole type. Removing one frees its days for the others. */
  /** "ختمة" can't be combined with any other type — selecting it drops
   * whatever else was selected, and selecting حفظ/مراجعة while ختمة is
   * active drops ختمة. validateSegmentDays enforces this server-side too. */
  function toggleType(type: PlanType) {
    setForm((p) => {
      if (p.segments.some((sg) => sg.type === type)) {
        return { ...p, segments: p.segments.filter((sg) => sg.type !== type) };
      }
      const segments = type === "ختمة"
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

  const { data: trackStudents = [] } = useStudents({ track: form.track }, { enabled: form.targetType === "track" && !!form.track });

  const rosterStudents =
    form.targetType === "track" ? trackStudents :
    allStudents.filter((s) => form.students.includes(s._id));

  const progressByStudentId = useStudentPlanProgressList(planRecord?._id, rosterStudents.map((s) => s._id));

  async function handleSubmit() {
    if (!form.name.trim())      { setFormError("اسم الخطة مطلوب"); return; }
    // Same rule the server enforces: at least one type, every type with days,
    // and no weekday claimed twice.
    const segmentError = validateSegmentDays(form.segments);
    if (segmentError) { setFormError(segmentError); return; }
    if (form.targetType === "track" && !form.track) { setFormError("يرجى اختيار مسار"); return; }
    if (form.targetType === "students" && form.students.length === 0) { setFormError("يرجى اختيار طالب واحد على الأقل"); return; }
    if (!teacherId && !form.teacher) { setFormError("يرجى اختيار معلم"); return; }
    if (!form.startDate) { setFormError("يرجى تحديد تاريخ البداية"); return; }
    if (form.endType === "activeDays" && !form.activeDaysCount) { setFormError("يرجى تحديد عدد الأيام النشطة"); return; }
    if (form.endType === "date" && !form.endDate) { setFormError("يرجى تحديد تاريخ الانتهاء"); return; }
    if (form.endType === "date" && form.endDate && form.endDate < form.startDate) { setFormError("تاريخ الانتهاء يجب أن يكون بعد تاريخ البداية"); return; }
    if (form.gradeRubric.length === 0) { setFormError("يرجى إضافة بند واحد على الأقل لتقسيمة الدرجات"); return; }
    if (form.gradeRubric.some((c) => !c.label.trim())) { setFormError("يرجى تسمية كل بنود تقسيمة الدرجات"); return; }
    if (form.gradeRubric.some((c) => !Number.isFinite(c.max) || c.max <= 0)) { setFormError("درجة كل بند يجب أن تكون رقماً أكبر من صفر"); return; }
    if (totalMaxOf(form.gradeRubric) !== RUBRIC_TOTAL_DEGREES) {
      setFormError(`مجموع درجات البنود يجب أن يساوي ${RUBRIC_TOTAL_DEGREES} بالضبط (الحالي ${totalMaxOf(form.gradeRubric)})`);
      return;
    }

    // rangeStart may deliberately sit after rangeEnd in mushaf order — a
    // reverse-direction plan (e.g. starting at An-Nas and working backward
    // toward Al-Fatiha) — so no ordering check here.
    setFormError("");
    const body: Record<string, unknown> = {
      name: form.name.trim(), description: form.description.trim() || undefined,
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
      gradeRubric: form.gradeRubric.map((c) => ({ ...c, label: c.label.trim(), max: Number(c.max) })),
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

  useTopbar("ti-target", title,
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
        endDate: form.endType === "date" && form.endDate ? new Date(`${form.endDate}T00:00:00`) : undefined,
        segments: form.segments.filter((sg) => sg.days.length > 0),
      });
    } catch {
      return [];
    }
  }, [form.segments, form.holidays, form.startDate, form.endType, form.activeDaysCount, form.endDate]);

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
      endDate: form.endType === "date" && form.endDate ? new Date(`${form.endDate}T00:00:00`) : undefined,
      segments: form.segments.filter((sg) => sg.days.length > 0).map((sg) => ({ type: sg.type, days: sg.days })),
    });
  }, [form.openWard, form.segments, form.holidays, form.startDate, form.endType, form.activeDaysCount, form.endDate]);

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
  const headerTypeCfg =
    PLAN_TYPES.find((t) => t.value === form.segments[0]?.type) ?? PLAN_TYPES[0];

  const requestedOccurrences =
    form.endType === "activeDays" ? Number(form.activeDaysCount || 0) : schedulePreview.length;
  // An open plan has no pages to run out of.
  const previewShortfall = !form.openWard && requestedOccurrences > 0 && schedulePreview.length < requestedOccurrences;
  // `schedulePreview` now holds one row per segment per day (both types'
  // entries merged), so counting rows double-counts any day حفظ and مراجعة
  // share. `activeDaysCount` means distinct calendar days — count those.
  const previewDayCount = new Set((form.openWard ? openPreview : schedulePreview).map((s) => s.date)).size;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      {/* ── Header card — mirrors TeacherPlanDetail's header ── */}
      <Card>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 12, flexWrap: "wrap" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 14, flex: 1, minWidth: 240 }}>
            <div style={{
              width: 52, height: 52, borderRadius: 14, flexShrink: 0,
              background: headerTypeCfg.bg, color: headerTypeCfg.fg,
              display: "flex", alignItems: "center", justifyContent: "center", fontSize: 22,
            }}>
              <i className={`ti ${headerTypeCfg.icon}`} />
            </div>
            <div style={{ display: "flex", flexDirection: "column", flex: 1, minWidth: 0 }}>
              <input
                className="form-input"
                style={{ display: "block", width: "100%", fontSize: 19, fontWeight: 800, color: "var(--text)", border: "none", padding: "2px 0", background: "transparent" }}
                placeholder="اسم الخطة *"
                value={form.name}
                onChange={(e) => sf("name", e.target.value)}
              />
              <textarea
                className="form-input"
                style={{ display: "block", width: "100%", fontSize: 13, color: "var(--text2)", border: "none", padding: "2px 0", background: "transparent", resize: "none", minHeight: "auto" }}
                placeholder="الوصف (اختياري)"
                rows={1}
                value={form.description}
                onChange={(e) => sf("description", e.target.value)}
              />
            </div>
          </div>
          <div style={{ display: "flex", gap: 8 }}>
            <button className="topbar-btn btn-ghost" onClick={() => showPage("plans")}>إلغاء</button>
            <button className="topbar-btn btn-primary" onClick={handleSubmit} disabled={isPending}>
              {isPending
                ? <><i className="ti ti-loader-2" style={{ animation: "spin 1s linear infinite" }} /> جارٍ الحفظ...</>
                : <><i className="ti ti-check" /> حفظ الخطة</>
              }
            </button>
          </div>
        </div>

        {formError && (
          <div style={{
            display: "flex", alignItems: "center", gap: 8,
            color: "#ef4444", fontSize: 13, marginTop: 16,
            padding: "10px 14px", background: "#fef2f2", borderRadius: 10,
            border: "1px solid rgba(239,68,68,0.2)",
          }}>
            <i className="ti ti-alert-circle" style={{ flexShrink: 0 }} /> {formError}
          </div>
        )}

        <label style={{
          marginTop: 20, padding: "12px 14px", borderRadius: 12,
          border: `2px solid ${form.openWard ? "var(--green)" : "var(--border)"}`,
          background: form.openWard ? "var(--cream)" : "transparent",
          display: "flex", alignItems: "flex-start", gap: 10,
          cursor: planRecord ? "not-allowed" : "pointer", opacity: planRecord ? 0.75 : 1,
        }}>
          <input
            type="checkbox"
            checked={form.openWard}
            disabled={Boolean(planRecord)}
            onChange={(e) => setOpenWard(e.target.checked)}
            style={{ marginTop: 3 }}
          />
          <span style={{ display: "flex", flexDirection: "column", gap: 3 }}>
            <strong style={{ fontSize: 14, color: "var(--text)" }}>بدون مقطع محدد</strong>
            <span style={{ fontSize: 12, color: "var(--text2)" }}>
              لا يُحدَّد ورد مسبقاً؛ يُسجِّل المعلم في كل حلقة ما حفظه الطالب من أين إلى أين، ثم يقيّمه.
              {planRecord && " (لا يمكن تغيير هذا الخيار بعد إنشاء الخطة)"}
            </span>
          </span>
        </label>

        <div style={{ marginTop: 20, paddingTop: 18, borderTop: "1px solid var(--border)" }}>
          <div style={{ fontSize: 11, color: "var(--text3)", fontWeight: 700, marginBottom: 10 }}>أنواع الخطة</div>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            {PLAN_TYPES.filter((t) => !form.openWard || t.value !== "ختمة").map((t) => {
              const active = form.segments.some((sg) => sg.type === t.value);
              return (
                <button
                  key={t.value}
                  type="button"
                  onClick={() => toggleType(t.value)}
                  style={{
                    flex: "1 1 120px", padding: "12px 0", borderRadius: 12, cursor: "pointer",
                    border: `2px solid ${active ? t.fg : "var(--border)"}`,
                    background: active ? t.bg : "var(--cream)",
                    color: active ? t.fg : "var(--text2)",
                    fontWeight: active ? 700 : 400,
                    fontSize: 13, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 5,
                    transition: "all .15s",
                  }}
                >
                  <i className={`ti ${t.icon}`} style={{ fontSize: 18 }} />
                  {t.label}
                </button>
              );
            })}
          </div>
          <p style={{ margin: "10px 0 0", fontSize: 11, color: "var(--text3)" }}>
            {form.openWard
              ? "اختر نوعاً أو أكثر — لكل نوع أيامه، والمدة واحدة للجميع."
              : "اختر نوعاً أو أكثر — لكل نوع أيامه ونطاقه، والمدة واحدة للجميع."}
          </p>
        </div>
      </Card>

      {/* ── One card per selected type: its own days and range. حفظ and مراجعة
             may now share the same weekday — each segment's days are picked
             independently, with no cross-segment restriction. ── */}
      {form.segments.map((seg) => {
        const segPages = pageRangeOfAyahRange(seg.rangeStart, seg.rangeEnd);
        const segReversed =
          seg.rangeStart.surahNumber > seg.rangeEnd.surahNumber ||
          (seg.rangeStart.surahNumber === seg.rangeEnd.surahNumber && seg.rangeStart.ayah > seg.rangeEnd.ayah);
        return (
          <Card key={seg.type} icon="ti-target" title={seg.type}>
            <div style={{ fontSize: 11, color: "var(--text3)", fontWeight: 700, marginBottom: 8 }}>الأيام</div>
            <DaysOfWeekPicker
              value={seg.days}
              onChange={(days) => updateSegment(seg.type, { days })}
            />

            {!form.openWard && (
            <div style={{ marginTop: 18, paddingTop: 16, borderTop: "1px solid var(--border)", display: "flex", flexDirection: "column", gap: 12 }}>
              <div style={{ fontSize: 11, color: "var(--text3)", fontWeight: 700 }}>نطاق {seg.type} (من - إلى)</div>
              <SurahPointFields label="من" value={seg.rangeStart} onChange={(v) => updateSegment(seg.type, { rangeStart: v })} />
              <SurahPointFields label="إلى" value={seg.rangeEnd} onChange={(v) => updateSegment(seg.type, { rangeEnd: v })} />
              <div style={{
                borderRadius: 10, padding: "10px 12px", background: "var(--cream)",
                fontSize: 13, color: "var(--text2)",
              }}>
                عدد الآيات: {countRangeAyahs(seg.rangeStart, seg.rangeEnd)} — عدد الصفحات: {segPages.pageCount}
                {" "}(صفحة {segPages.pageStart}{segPages.pageEnd !== segPages.pageStart ? ` إلى ${segPages.pageEnd}` : ""})
                {segReversed && (
                  <div style={{ marginTop: 6, color: "#92400e", fontWeight: 600 }}>
                    <i className="ti ti-arrow-back-up" style={{ marginLeft: 4 }} />
                    نطاق بالعكس — من نهاية المصحف نحو البداية.
                  </div>
                )}
              </div>
            </div>
            )}
          </Card>
        );
      })}

      {/* ── Target card ── */}
      <Card icon="ti-users" title="الهدف">
        <div style={{ display: "flex", gap: 8, marginBottom: 12, flexWrap: "wrap" }}>
          {TARGET_TYPES.map((opt) => (
            <button
              key={opt.value}
              type="button"
              onClick={() => sf("targetType", opt.value)}
              style={{
                flex: "1 1 140px", padding: "11px 0", borderRadius: 10, cursor: "pointer",
                border: `2px solid ${form.targetType === opt.value ? "var(--green)" : "var(--border)"}`,
                background: form.targetType === opt.value ? "var(--green-pale)" : "var(--cream)",
                color: form.targetType === opt.value ? "var(--green)" : "var(--text2)",
                fontWeight: form.targetType === opt.value ? 700 : 400,
                fontSize: 13, display: "flex", alignItems: "center", justifyContent: "center", gap: 7,
              }}
            >
              <i className={`ti ${opt.icon}`} /> {opt.label}
            </button>
          ))}
        </div>

        {form.targetType === "track" && (
          <div className="form-group">
            <label className="form-label" htmlFor="plan-track">المسار <span>*</span></label>
            <NdCombobox
              id="plan-track"
              value={form.track}
              placeholder="— اختر مساراً —"
              options={[{ value: "", label: "— اختر مساراً —" }, ...tracks.map((t) => ({ value: t._id, label: t.title }))]}
              onChange={(v) => {
                const trackId = v;
                // A track picked from the admin portal seeds the teacher
                // picker below when the track has exactly one teacher —
                // a teacher user already has their own fixed `teacherId`.
                const picked = tracks.find((t) => t._id === trackId);
                const soleTeacher = picked?.teachers.length === 1 ? getId(picked.teachers[0]) : "";
                setForm((p) => ({ ...p, track: trackId, teacher: teacherId ? p.teacher : (soleTeacher || p.teacher) }));
              }}
            />
          </div>
        )}
        {!teacherId && (
          <div className="form-group">
            <label className="form-label" htmlFor="plan-teacher">المعلم <span>*</span></label>
            <NdCombobox
              id="plan-teacher"
              value={form.teacher}
              onChange={(v) => sf("teacher", v)}
              placeholder="— اختر معلماً —"
              options={[
                { value: "", label: "— اختر معلماً —" },
                ...(() => {
                  const picked = form.targetType === "track" ? tracks.find((t) => t._id === form.track) : undefined;
                  const trackTeachers = picked?.teachers.map((tc) => (typeof tc === "object" ? tc : allTeachers.find((at) => at._id === tc))).filter((tc): tc is { _id: string; name: string } => !!tc);
                  const options = trackTeachers && trackTeachers.length > 0 ? trackTeachers : allTeachers;
                  return options.map((t) => ({ value: t._id, label: t.name }));
                })(),
              ]}
            />
          </div>
        )}
        {form.targetType === "students" && (
          <StudentPicker
            students={allStudents}
            selected={form.students}
            onChange={(students) => sf("students", students)}
          />
        )}
      </Card>

      {/* ── Roster card — students covered by the chosen target ── */}
      {rosterStudents.length > 0 && (
        <Card icon="ti-list-details" title="طلاب الخطة">
          {!planRecord && (
            <div style={{
              marginBottom: 12, padding: "10px 14px", borderRadius: 10,
              background: "var(--cream)", fontSize: 12, color: "var(--text3)",
            }}>
              احفظ الخطة أولاً لتتمكن من إدارة خطط الطلاب الفردية
            </div>
          )}
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            {rosterStudents.map((s) => (
              <div key={s._id} style={{ border: "1px solid var(--border)", borderRadius: 10, padding: "10px 12px" }}>
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10 }}>
                  <span style={{ display: "flex", alignItems: "center", gap: 8, minWidth: 0, flexWrap: "wrap" }}>
                    <span style={{ fontSize: 13, fontWeight: 600, color: "var(--text)" }}>{s.name}</span>
                    {s.level != null && (
                      <span style={{
                        fontSize: 10, fontWeight: 700, flexShrink: 0,
                        background: "var(--green-pale)", color: "var(--green)",
                        borderRadius: 99, padding: "2px 8px",
                      }}>
                        المستوى {toAr(s.level)}
                      </span>
                    )}
                  </span>
                  {planRecord && (
                    <button
                      type="button"
                      className="topbar-btn btn-ghost"
                      style={{ fontSize: 11, padding: "5px 10px" }}
                      onClick={() => setPlanPanelStudentId((cur) => (cur === s._id ? null : s._id))}
                    >
                      {planPanelStudentId === s._id
                        ? <><i className="ti ti-chevron-up" /> إخفاء الخطة الفردية</>
                        : progressByStudentId[s._id]?.progressIsPersisted
                          ? <><i className="ti ti-list-details" /> عرض الخطة الفردية</>
                          : <><i className="ti ti-plus" /> أنشئ خطة فردية</>
                      }
                    </button>
                  )}
                </div>
                {planRecord && planPanelStudentId === s._id && (
                  planRecord.segments.length > 1
                    ? planRecord.segments.map((seg) => (
                      <IndividualPlanPanel key={seg.type} planId={planRecord._id} studentId={s._id} studentName={s.name} basePlan={planRecord} type={seg.type} />
                    ))
                    : (
                      <IndividualPlanPanel planId={planRecord._id} studentId={s._id} studentName={s.name} basePlan={planRecord} />
                    )
                )}
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* ── Holidays card. Days now live per type, above. ── */}
      <Card icon="ti-calendar-off" title="أيام العطلات">
        {/* Holidays — active days the plan pauses on (Eid, exams, travel).
            A holiday consumes no occurrence, so its portion shifts to the
            next working day and the plan's content is never lost. */}
        <div style={{ marginTop: 18, borderTop: "1px solid var(--border)", paddingTop: 16 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 10 }}>
            <i className="ti ti-calendar-off" style={{ fontSize: 15, color: "var(--gold)" }} />
            <span style={{ fontSize: 13, fontWeight: 700, color: "var(--text)" }}>أيام العطلات</span>
            {form.holidays.length > 0 && (
              <span style={{
                borderRadius: 999, padding: "1px 8px", background: "var(--gold-pale)",
                color: "var(--brown)", fontSize: 11, fontWeight: 700,
              }}>
                {form.holidays.length}
              </span>
            )}
          </div>

          <div className="grid-collapse" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
            <label style={{ display: "block", fontSize: 11, color: "var(--text2)", fontWeight: 600 }}>
              من
              <input
                className="form-input"
                type="date"
                dir="ltr"
                value={holidayFrom}
                min={holidayBoundMin}
                max={holidayBoundMax}
                onChange={(e) => setHolidayFrom(e.target.value)}
                style={{ width: "100%", marginTop: 4 }}
              />
            </label>
            <label style={{ display: "block", fontSize: 11, color: "var(--text2)", fontWeight: 600 }}>
              إلى (اختياري)
              <input
                className="form-input"
                type="date"
                dir="ltr"
                value={holidayTo}
                /* Never lets the end fall before the start it is paired with. */
                min={holidayFrom || holidayBoundMin}
                max={holidayBoundMax}
                onChange={(e) => setHolidayTo(e.target.value)}
                style={{ width: "100%", marginTop: 4 }}
              />
            </label>
          </div>
          <button
            type="button"
            className="topbar-btn btn-primary"
            disabled={!holidayFrom}
            onClick={() => { addHolidays(holidayFrom, holidayTo); setHolidayFrom(""); setHolidayTo(""); }}
            style={{
              marginTop: 10, width: "100%", justifyContent: "center", whiteSpace: "nowrap",
              opacity: !holidayFrom ? 0.45 : 1,
              cursor: !holidayFrom ? "not-allowed" : "pointer",
            }}
          >
            <i className="ti ti-plus" />{" "}
            {holidayTo && holidayTo !== holidayFrom ? "إضافة الفترة" : "إضافة يوم"}
          </button>

          {form.holidays.length > 0 && (
            <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginTop: 12 }}>
              {form.holidays.map((h) => {
                // WEEK_DAYS runs Sat..Fri while getDay() runs Sun..Sat, hence the +1 shift.
                const weekday = WEEK_DAYS[(new Date(`${h}T00:00:00`).getDay() + 1) % 7];
                // Only matters if some type actually runs that weekday.
                const active = activeWeekdays.has(weekday);
                return (
                  <span
                    key={h}
                    title={active
                      ? `${weekday} — يوم نشط، سيتم تخطيه`
                      : `${weekday} — ليس من أيام الخطة أصلًا، لا أثر لهذه العطلة`}
                    style={{
                      display: "inline-flex", alignItems: "center", gap: 8,
                      paddingInlineStart: 12, paddingInlineEnd: 5, paddingBlock: 5,
                      borderRadius: 999, fontSize: 12, fontWeight: 600,
                      background: active ? "var(--gold-pale)" : "var(--cream)",
                      border: `1px solid ${active ? "rgba(201, 149, 42, 0.35)" : "var(--border)"}`,
                      color: active ? "var(--brown)" : "var(--text3)",
                    }}
                  >
                    <i className="ti ti-calendar-off" style={{ fontSize: 13, opacity: 0.65 }} />
                    <span>{fmtDate(`${h}T00:00:00`)}</span>
                    <button
                      type="button"
                      onClick={() => sf("holidays", form.holidays.filter((d) => d !== h))}
                      aria-label={`حذف عطلة ${h}`}
                      style={{
                        display: "grid", placeItems: "center", width: 20, height: 20,
                        borderRadius: 999, border: "none", cursor: "pointer",
                        background: "rgba(0, 0, 0, 0.06)", color: "inherit", padding: 0,
                      }}
                    >
                      <i className="ti ti-x" style={{ fontSize: 11 }} />
                    </button>
                  </span>
                );
              })}
            </div>
          )}

          <p style={{ margin: "10px 0 0", fontSize: 11, color: "var(--text3)", lineHeight: 1.7 }}>
            اختر "من" وحدها ليوم واحد، أو "من" و"إلى" لإضافة فترة كاملة (إجازة عيد، اختبارات، سفر).
            <br />
            لا يُحتسب يوم العطلة ضمن أيام الخطة حتى لو وافق يومًا نشطًا — ينتقل نصيبه إلى يوم العمل التالي.
            <br />
            العطلة التي لا توافق يومًا من أيام الخطة تظهر بلون باهت لأنه لا أثر لها.
          </p>
        </div>
      </Card>


      {/* ── Duration card — start date + end condition ── */}
      <Card icon="ti-calendar-due" title="مدة الخطة">
        <div className="form-group">
          <label className="form-label">تاريخ البداية <span>*</span></label>
          <input
            className="form-input"
            type="date"
            dir="ltr"
            value={form.startDate}
            onChange={(e) => sf("startDate", e.target.value)}
          />
          <p style={{ margin: "6px 0 0", fontSize: 11, color: "var(--text3)" }}>
            يمكن اختيار تاريخ في الماضي إذا كانت الخطة قد بدأت بالفعل
          </p>
        </div>

        <div style={{ fontSize: 11, color: "var(--text3)", fontWeight: 700, margin: "16px 0 8px" }}>نهاية الخطة</div>
        <div style={{ display: "flex", gap: 8, marginBottom: 12 }}>
          {([
            { value: "activeDays" as const, label: "عدد الأيام النشطة" },
            { value: "date" as const,        label: "تاريخ محدد" },
          ]).map((opt) => (
            <button
              key={opt.value}
              type="button"
              onClick={() => sf("endType", opt.value)}
              style={{
                flex: 1, padding: "11px 0", borderRadius: 10, cursor: "pointer",
                border: `2px solid ${form.endType === opt.value ? "var(--green)" : "var(--border)"}`,
                background: form.endType === opt.value ? "var(--green-pale)" : "var(--cream)",
                color: form.endType === opt.value ? "var(--green)" : "var(--text2)",
                fontWeight: form.endType === opt.value ? 700 : 400,
                fontSize: 13,
              }}
            >
              {opt.label}
            </button>
          ))}
        </div>
        {form.endType === "activeDays" ? (
          <div className="form-group">
            <label className="form-label">عدد الأيام النشطة <span>*</span></label>
            <input className="form-input" type="number" min={1} value={form.activeDaysCount} onChange={(e) => sf("activeDaysCount", e.target.value)} />
          </div>
        ) : (
          <div className="form-group">
            <label className="form-label">تاريخ الانتهاء <span>*</span></label>
            <input className="form-input" type="date" dir="ltr" value={form.endDate} onChange={(e) => sf("endDate", e.target.value)} />
          </div>
        )}
      </Card>

      {/* ── Daily grading rubric ── */}
      <Card icon="ti-list-numbers" title="تقسيمة الدرجات اليومية">
        <p style={{ margin: "8px 0 16px", fontSize: 12.5, color: "var(--text2)", lineHeight: 1.8 }}>
          حدّد بنود التقييم اليومي ودرجة كل بند. الافتراضي هو التقسيمة المعتادة
          {" "}(حضور ٣ + حفظ ٤ + تجويد ٢ + تلاوة ١). المجموع يجب أن يساوي ١٠ دائماً، وتُصفَّر كل البنود عند غياب الطالب.
        </p>

        {/* Column headers — the meaning of each column is stated ONCE here
            instead of repeating a label on every row. */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "1fr 92px 116px 40px",
            gap: 8,
            padding: "0 2px 8px",
            fontSize: 11,
            fontWeight: 700,
            color: "var(--text3)",
            borderBottom: "1px solid var(--border)",
          }}
        >
          <span>البند</span>
          <span style={{ textAlign: "center" }}>الدرجة</span>
          <span style={{ textAlign: "center" }}>الاحتساب</span>
          <span />
        </div>

        {form.gradeRubric.map((c, i) => {
          const isOnly = form.gradeRubric.length === 1;
          return (
            <div
              key={c.key}
              style={{
                display: "grid",
                gridTemplateColumns: "1fr 92px 116px 40px",
                gap: 8,
                alignItems: "center",
                padding: "10px 2px",
                borderBottom: "1px solid var(--border)",
              }}
            >
              <input
                className="form-input"
                value={c.label}
                placeholder="اسم البند"
                aria-label={`اسم البند ${i + 1}`}
                onChange={(e) => {
                  const next = [...form.gradeRubric];
                  next[i] = { ...next[i], label: e.target.value };
                  sf("gradeRubric", next);
                }}
              />

              <input
                className="form-input"
                type="number"
                min={0.01}
                step={0.01}
                inputMode="decimal"
                value={c.max}
                aria-label={`درجة بند ${c.label || i + 1}`}
                // Tabular figures keep the column from jittering as digits change.
                style={{ textAlign: "center", fontVariantNumeric: "tabular-nums" }}
                onChange={(e) => {
                  const next = [...form.gradeRubric];
                  next[i] = { ...next[i], max: Number(e.target.value) };
                  sf("gradeRubric", next);
                }}
              />

              {/* On/off is carried by fill + icon + text, never by text alone —
                  the previous checkbox showed "تلقائي" on every row, which read
                  as though all four criteria were automatic. */}
              <button
                type="button"
                role="switch"
                aria-checked={c.auto}
                aria-label={`احتساب بند ${c.label || i + 1} تلقائياً`}
                title={c.auto
                  ? "يبدأ كاملاً عند الحضور — يمكن للمعلم تعديله لكل طالب"
                  : "يبدأ من صفر — يُدخله المعلم يدوياً لكل طالب"}
                onClick={() => {
                  const next = [...form.gradeRubric];
                  next[i] = { ...next[i], auto: !next[i].auto };
                  sf("gradeRubric", next);
                }}
                style={{
                  display: "flex", alignItems: "center", justifyContent: "center", gap: 5,
                  minHeight: 40, borderRadius: 9,
                  cursor: "pointer", fontSize: 11.5, fontWeight: 700,
                  border: `1px solid ${c.auto ? "var(--green)" : "var(--border)"}`,
                  background: c.auto ? "var(--green-pale)" : "transparent",
                  color: c.auto ? "var(--green)" : "var(--text3)",
                  transition: "background 160ms ease, color 160ms ease, border-color 160ms ease",
                }}
              >
                <i className={c.auto ? "ti ti-bolt" : "ti ti-pencil"} />
                {c.auto ? "تلقائي" : "يدوي"}
              </button>

              <button
                type="button"
                aria-label={`حذف بند ${c.label || i + 1}`}
                title={isOnly ? "لا يمكن حذف البند الوحيد" : "حذف البند"}
                disabled={isOnly}
                onClick={() => sf("gradeRubric", form.gradeRubric.filter((_, n) => n !== i))}
                style={{
                  border: "none", background: "transparent",
                  cursor: isOnly ? "not-allowed" : "pointer",
                  opacity: isOnly ? 0.35 : 1,
                  width: 40, height: 40, borderRadius: 9,
                  color: "#b91c1c", fontSize: 16,
                }}
              >
                <i className="ti ti-trash" />
              </button>
            </div>
          );
        })}

        {/* Weight distribution — shows at a glance how the degrees are balanced,
            which is the actual decision the teacher is making. */}
        {totalMaxOf(form.gradeRubric) > 0 && (
          <div style={{ marginTop: 16 }}>
            <div style={{ display: "flex", height: 8, borderRadius: 999, overflow: "hidden", background: "var(--border)" }}>
              {form.gradeRubric.map((c, i) => (
                <div
                  key={c.key}
                  title={`${c.label || "بند"} — ${c.max}`}
                  style={{
                    width: `${(c.max / totalMaxOf(form.gradeRubric)) * 100}%`,
                    background: RUBRIC_BAR_COLORS[i % RUBRIC_BAR_COLORS.length],
                  }}
                />
              ))}
            </div>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 12, marginTop: 8 }}>
              {form.gradeRubric.map((c, i) => (
                <span key={c.key} style={{ display: "flex", alignItems: "center", gap: 5, fontSize: 11, color: "var(--text2)" }}>
                  <span style={{
                    width: 8, height: 8, borderRadius: 2,
                    background: RUBRIC_BAR_COLORS[i % RUBRIC_BAR_COLORS.length],
                  }} />
                  {c.label || "بند بلا اسم"} · {c.max}
                </span>
              ))}
            </div>
          </div>
        )}

        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginTop: 16, flexWrap: "wrap", gap: 10 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
            <button
              type="button"
              onClick={() =>
                sf("gradeRubric", [
                  ...form.gradeRubric,
                  {
                    key: criterionKey("بند", form.gradeRubric.map((x) => x.key)),
                    label: "",
                    max: 1,
                    auto: false,
                  },
                ])
              }
              style={{
                display: "flex", alignItems: "center", gap: 6,
                minHeight: 40, padding: "0 14px", borderRadius: 9,
                border: `1px dashed var(--green)`, background: "transparent",
                color: "var(--green)", fontWeight: 700, fontSize: 13, cursor: "pointer",
              }}
            >
              <i className="ti ti-plus" /> إضافة بند
            </button>
            <button
              type="button"
              onClick={() => sf("gradeRubric", DEFAULT_GRADE_RUBRIC.map((x) => ({ ...x })))}
              style={{
                border: "none", background: "transparent", cursor: "pointer",
                fontSize: 12, color: "var(--text3)", textDecoration: "underline",
                minHeight: 40,
              }}
            >
              استعادة الافتراضي
            </button>
          </div>

          {(() => {
            const sum = totalMaxOf(form.gradeRubric);
            const diff = Math.round((sum - RUBRIC_TOTAL_DEGREES) * 100) / 100;
            const ok = diff === 0;
            return (
              <div
                // Status is icon + wording + colour together, never colour alone.
                role="status"
                aria-live="polite"
                style={{
                  display: "flex", alignItems: "center", gap: 8,
                  padding: "8px 14px", borderRadius: 9,
                  background: ok ? "var(--green-pale)" : "#fef2f2",
                  color: ok ? "var(--green)" : "#b91c1c",
                  border: `1px solid ${ok ? "transparent" : "#fecaca"}`,
                }}
              >
                <i className={ok ? "ti ti-circle-check" : "ti ti-alert-circle"} style={{ fontSize: 16 }} />
                <span style={{ fontSize: 11.5, fontWeight: 600 }}>مجموع الدرجة اليومية</span>
                <strong style={{ fontSize: 18, fontVariantNumeric: "tabular-nums" }}>
                  {sum}<span style={{ fontSize: 12, fontWeight: 600, opacity: 0.7 }}>/{RUBRIC_TOTAL_DEGREES}</span>
                </strong>
                {!ok && (
                  <span style={{ fontSize: 11.5, fontWeight: 700 }}>
                    {diff > 0 ? `زائد ${diff}` : `ناقص ${-diff}`}
                  </span>
                )}
              </div>
            );
          })()}
        </div>
      </Card>

      {/* ── Live schedule preview ── */}
      <Card icon="ti-calendar-stats" title="التقسيمة اليومية (معاينة)">
        {form.openWard ? (
          openPreview.length === 0 ? (
            <p style={{ margin: "16px 0", fontSize: 13, color: "var(--text3)", textAlign: "center" }}>
              اختر الأيام وتاريخ البداية والانتهاء لعرض أيام الخطة
            </p>
          ) : (
            <>
              <div style={{
                marginBottom: 12, padding: "10px 12px", borderRadius: 10,
                background: "var(--cream)", fontSize: 12, color: "var(--text2)",
                display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap",
              }}>
                <i className="ti ti-info-circle" style={{ color: "var(--green)" }} />
                <span>عدد الأيام: <strong>{previewDayCount}</strong></span>
                <span>· يُسجَّل ما يحفظه الطالب في كل حلقة</span>
              </div>
              <div className="tbl-wrap" style={{ maxHeight: 360, overflowY: "auto" }}>
                <table className="tbl">
                  <thead>
                    <tr>
                      <SortTh t={openPreviewTbl} k="idx">#</SortTh>
                      <SortTh t={openPreviewTbl} k="type">النوع</SortTh>
                      <SortTh t={openPreviewTbl} k="date">التاريخ</SortTh>
                      <th>الورد</th>
                    </tr>
                  </thead>
                  <tbody>
                    {openPreviewTbl.pageRows.map((s) => (
                      <tr key={`${s.type}-${s.occurrenceIndex}`}>
                        <td>{s.occurrenceIndex}</td>
                        <td><Badge tone="gold">{s.type}</Badge></td>
                        <td>{fmtDate(s.date)}</td>
                        <td style={{ color: "var(--text3)" }}>يُسجَّل في الحلقة</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="tbl-pager">
                <Pagination page={openPreviewTbl.page} pageSize={openPreviewTbl.pageSize} total={openPreviewTbl.total} onChange={openPreviewTbl.setPage} />
              </div>
            </>
          )
        ) : schedulePreview.length === 0 ? (
          <p style={{ margin: "16px 0", fontSize: 13, color: "var(--text3)", textAlign: "center" }}>
            اختر النطاق والأيام وتاريخ البداية والانتهاء لعرض تقسيمة الوِرد على الأيام
          </p>
        ) : (
          <>
            <div style={{
              marginBottom: 12, padding: "10px 12px", borderRadius: 10,
              background: "var(--cream)", fontSize: 12, color: "var(--text2)",
              display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap",
            }}>
              <i className="ti ti-info-circle" style={{ color: "var(--green)" }} />
              <span>عدد الأيام: <strong>{previewDayCount}</strong></span>
              {form.segments.length > 1 && (
                <span>· {form.segments.map((sg) => sg.type).join("، ")}</span>
              )}
            </div>
            {previewShortfall && (
              <div style={{
                marginBottom: 12, padding: "10px 12px", borderRadius: 10,
                background: "#fffbeb", border: "1px solid rgba(217,119,6,0.25)",
                fontSize: 12, color: "#92400e",
              }}>
                <i className="ti ti-alert-triangle" style={{ marginLeft: 4 }} />
                عدد الأيام المطلوب أكبر من عدد صفحات النطاق — بعض الأيام لن يكون لها نصيب. قلّل عدد الأيام أو وسّع النطاق.
              </div>
            )}
            <div className="tbl-wrap" style={{ maxHeight: 360, overflowY: "auto" }}>
              <table className="tbl">
                <thead>
                  <tr>
                    <SortTh t={previewTbl} k="idx">#</SortTh>
                    <SortTh t={previewTbl} k="type">النوع</SortTh>
                    <SortTh t={previewTbl} k="date">التاريخ</SortTh>
                    <SortTh t={previewTbl} k="juz">الجزء</SortTh>
                    <th>من</th>
                    <th>إلى</th>
                    <SortTh t={previewTbl} k="pages">الصفحات</SortTh>
                  </tr>
                </thead>
                <tbody>
                  {/* occurrenceIndex restarts per segment, so a row's key
                      pairs it with the type. */}
                  {previewTbl.pageRows.map((s) => {
                    // For a reverse plan, show "من" as the point nearer the plan's
                    // start (rangeStart side) and "إلى" nearer its end — i.e. swap
                    // the natural low→high slice endpoints so the columns read in
                    // the plan's own direction, not mushaf order.
                    // Direction is a property of the segment, so it is resolved
                    // per row — مراجعة may run forward while حفظ runs backward.
                    const rowReversed = (() => {
                      const sg = form.segments.find((x) => x.type === s.type);
                      if (!sg) return false;
                      return sg.rangeStart.surahNumber > sg.rangeEnd.surahNumber ||
                        (sg.rangeStart.surahNumber === sg.rangeEnd.surahNumber && sg.rangeStart.ayah > sg.rangeEnd.ayah);
                    })();
                    const from = rowReversed
                      ? { surah: s.surahEnd, ayah: s.ayahEnd, page: s.pageEnd }
                      : { surah: s.surahStart, ayah: s.ayahStart, page: s.pageStart };
                    const to = rowReversed
                      ? { surah: s.surahStart, ayah: s.ayahStart, page: s.pageStart }
                      : { surah: s.surahEnd, ayah: s.ayahEnd, page: s.pageEnd };
                    return (
                      <tr key={`${s.type}-${s.occurrenceIndex}`}>
                        <td>{s.occurrenceIndex}</td>
                        <td><Badge tone="gold">{s.type}</Badge></td>
                        <td>{fmtDate(s.date)}</td>
                        <td><Badge tone="green">جزء {s.juz}</Badge></td>
                        <td>{surahName(from.surah)} : {from.ayah}</td>
                        <td>{surahName(to.surah)} : {to.ayah}</td>
                        <td>{from.page === to.page ? from.page : `${from.page} - ${to.page}`}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <div className="tbl-pager">
              <Pagination page={previewTbl.page} pageSize={previewTbl.pageSize} total={previewTbl.total} onChange={previewTbl.setPage} />
            </div>
          </>
        )}
      </Card>

      <div style={{ display: "flex", gap: 10 }}>
        <button
          className="topbar-btn btn-primary"
          style={{ flex: 1, justifyContent: "center", padding: "11px 0" }}
          onClick={handleSubmit} disabled={isPending}
        >
          {isPending
            ? <><i className="ti ti-loader-2" style={{ animation: "spin 1s linear infinite" }} /> جارٍ الحفظ...</>
            : <><i className="ti ti-check" /> حفظ الخطة</>
          }
        </button>
        <button className="topbar-btn btn-ghost" style={{ padding: "11px 20px" }} onClick={() => showPage("plans")}>إلغاء</button>
      </div>
    </div>
  );
}

function StudentPicker({
  students, selected, onChange,
}: {
  students: { _id: string; name: string }[];
  selected: string[];
  onChange: (ids: string[]) => void;
}) {
  function toggle(id: string) {
    onChange(selected.includes(id) ? selected.filter((x) => x !== id) : [...selected, id]);
  }
  return (
    <div>
      {selected.length > 0 && (
        <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginBottom: 10 }}>
          {selected.map((id) => {
            const s = students.find((x) => x._id === id);
            return (
              <div key={id} style={{
                display: "flex", alignItems: "center", gap: 6,
                background: "var(--green-pale)", color: "var(--green)",
                borderRadius: 99, padding: "5px 10px", fontSize: 12, fontWeight: 700,
              }}>
                {s?.name ?? "—"}
                <button type="button" onClick={() => toggle(id)} style={{ background: "none", border: "none", cursor: "pointer", color: "inherit", padding: 0, lineHeight: 1 }}>
                  <i className="ti ti-x" style={{ fontSize: 11 }} />
                </button>
              </div>
            );
          })}
        </div>
      )}
      <div style={{ border: "1px solid var(--border)", borderRadius: 10, maxHeight: 160, overflowY: "auto" }}>
        {students.length === 0 && (
          <div style={{ padding: 12, fontSize: 12, color: "var(--text3)", textAlign: "center" }}>لا يوجد طلاب مسجّلون</div>
        )}
        {students.map((s, i) => {
          const isSel = selected.includes(s._id);
          return (
            <label
              key={s._id}
              style={{
                display: "flex", alignItems: "center", gap: 10,
                padding: "9px 12px", cursor: "pointer",
                borderBottom: i < students.length - 1 ? "1px solid var(--border)" : "none",
                background: isSel ? "var(--green-pale)" : "transparent",
              }}
            >
              <input type="checkbox" checked={isSel} onChange={() => toggle(s._id)} style={{ accentColor: "var(--green)", width: 15, height: 15 }} />
              <span style={{ fontSize: 13, fontWeight: isSel ? 700 : 400, color: isSel ? "var(--green)" : "var(--text)" }}>{s.name}</span>
            </label>
          );
        })}
      </div>
    </div>
  );
}
