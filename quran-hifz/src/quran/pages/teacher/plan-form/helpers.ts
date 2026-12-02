import { DEFAULT_GRADE_RUBRIC, type GradeCriterion } from "../../../lib/evaluationRubric";
import { type PlanType, type RangePoint, type QuranPlan } from "../../../api/quran-plans";
import { AR_LOCALE } from "../../../../lib/format";

export function fmtDate(d: string) {
  return new Date(d).toLocaleDateString(AR_LOCALE, {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

// "ختمة" is deliberately not offered here — a plan is حفظ, مراجعة, or both.
// A pre-existing ختمة plan can still be opened for edit (its card renders off
// `seg.type` directly, not this list); it just can't be (re-)selected here.
export const PLAN_TYPES: {
  value: PlanType;
  label: string;
  icon: string;
  fg: string;
  bg: string;
}[] = [
  { value: "حفظ", label: "حفظ", icon: "ti-book-2", fg: "var(--green)", bg: "var(--green-pale)" },
  { value: "مراجعة", label: "مراجعة", icon: "ti-refresh", fg: "#1d4ed8", bg: "#eff6ff" },
];

// Plans are track-based only. "طلاب محددون" is intentionally the only other
// option offered here — per-student differentiation happens via individual
// plans, managed per student after the track plan is saved.
export const TARGET_TYPES: { value: "track" | "students"; label: string; icon: string }[] = [
  { value: "track", label: "مسار كامل", icon: "ti-route" },
];

/** One type's track in the form: its own days and its own range. The plan's
 * window (start, end, holidays) is shared by every segment. */
export type FormSegment = {
  type: PlanType;
  days: string[];
  rangeStart: RangePoint;
  rangeEnd: RangePoint;
};

export function emptySegment(type: PlanType): FormSegment {
  return {
    type,
    days: [],
    rangeStart: { surahNumber: 1, ayah: 1 },
    rangeEnd: { surahNumber: 1, ayah: 1 },
  };
}

export type FormFields = {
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
export function todayISO(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

/** Distribution-bar palette — distinguishable in order, and each segment is
 *  also labelled in the legend so colour is never the only signal. */
/** Validated chart palette (see redesign/theme.css); cycles past four items. */
export const RUBRIC_BAR_COLORS = [
  "var(--nd-series-1)",
  "var(--nd-series-2)",
  "var(--nd-series-3)",
  "var(--nd-series-4)",
];

export const EMPTY: FormFields = {
  name: "",
  description: "",
  segments: [emptySegment("حفظ")],
  targetType: "track",
  teacher: "",
  track: "",
  students: [],
  holidays: [],
  startDate: todayISO(),
  endType: "activeDays",
  activeDaysCount: "10",
  endDate: "",
  gradeRubric: DEFAULT_GRADE_RUBRIC.map((c) => ({ ...c })),
  openWard: false,
};

export function getId(v: { _id: string } | string) {
  return typeof v === "object" ? v._id : v;
}

export function fieldsFromPlan(plan: QuranPlan, nameSuffix = ""): FormFields {
  return {
    name: `${plan.name}${nameSuffix}`,
    description: plan.description ?? "",
    // An open-ward plan's segments carry no range — the defaults are never
    // sent (see handleSubmit), they only keep FormSegment's shape total.
    segments: plan.segments.map((seg) => ({
      type: seg.type,
      days: seg.days,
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
