import { DEFAULT_GRADE_RUBRIC, type GradeCriterion } from '@/lib/evaluationRubric';
import type { PlanType, RangePoint } from '@/lib/quranRange';
import { AR_LOCALE } from '@/lib/date';

// "ختمة" is deliberately not offered here — a plan is حفظ, مراجعة, or both.
export const PLAN_TYPES: PlanType[] = ['حفظ', 'مراجعة'];

export function todayISO(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

/** Human-readable Arabic label for a bare `YYYY-MM-DD` date — parsed at local
    midnight so the day never shifts (see the date-arithmetic rule in cerebrum). */
export function fmtDate(iso: string): string {
  return new Date(`${iso}T00:00:00`).toLocaleDateString(AR_LOCALE, { year: 'numeric', month: 'short', day: 'numeric' });
}

/** One type's track in the form: its own days and its own range. The plan's
 * window (start, end, holidays) is shared by every segment. */
export type FormSegment = {
  type: PlanType;
  days: string[];
  rangeStart: RangePoint;
  rangeEnd: RangePoint;
};

export type FormFields = {
  name: string;
  description: string;
  /** 'track' (the only option offered) or a pre-existing 'students' plan. */
  targetType: 'track' | 'students';
  track: string;
  students: string[];
  /** One per selected type, max four. Their days must not overlap. */
  segments: FormSegment[];
  holidays: string[];
  startDate: string;
  endType: 'activeDays' | 'date';
  activeDaysCount: string;
  endDate: string;
  /** Daily grading split for this plan. Seeded from DEFAULT_GRADE_RUBRIC. */
  gradeRubric: GradeCriterion[];
  /** «بدون مقطع محدد» — no range; the teacher records each day what the
   * student memorized. Fixed once the plan exists. */
  openWard: boolean;
};

export function emptySegment(type: PlanType): FormSegment {
  return {
    type, days: [],
    rangeStart: { surahNumber: 1, ayah: 1 },
    rangeEnd: { surahNumber: 1, ayah: 1 },
  };
}

/** Distribution-bar palette; every segment is also labelled in the legend so
 *  colour is never the only signal. */
export const RUBRIC_BAR_COLORS = ['#1B5E20', '#1d4ed8', '#c2410c', '#7c3aed', '#0891b2', '#b45309'];

export const EMPTY: FormFields = {
  name: '', description: '', targetType: 'track', track: '', students: [],
  segments: [emptySegment('حفظ')],
  holidays: [], startDate: todayISO(),
  endType: 'activeDays', activeDaysCount: '10', endDate: '',
  gradeRubric: DEFAULT_GRADE_RUBRIC.map((c) => ({ ...c })),
  openWard: false,
};
