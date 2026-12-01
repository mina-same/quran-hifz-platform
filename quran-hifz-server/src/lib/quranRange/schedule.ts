import { DAY_BY_JS_INDEX, JUZ_STARTS_FLAT, RangePoint, SURAH_BY_NUMBER, firstFlatOfPage, fromFlatIndex, juzOfFlatIndex, lastFlatOfPage, pageOfFlatIndex, toFlatIndex } from './points';

export function dateOnly(d: Date): Date {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
}

export function dayLabel(d: Date): string {
  return DAY_BY_JS_INDEX[d.getDay()];
}

/** Local calendar key (YYYY-MM-DD) for a date — the same shape holidays are
 * stored in, compared on local calendar fields like dateOnly/dayLabel do. */
export function dateKey(d: Date): string {
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${month}-${day}`;
}

export const NO_HOLIDAYS: ReadonlySet<string> = new Set<string>();

/** The plan's holidays as a lookup set — built once per top-level call and
 * threaded through the walkers instead of being rebuilt inside their loops. */
function holidaySet(plan: PlanScheduleInput): ReadonlySet<string> {
  return plan.holidays && plan.holidays.length > 0 ? new Set(plan.holidays) : NO_HOLIDAYS;
}

/** Whether `d` earns an occurrence: one of the plan's selected weekdays, and
 * not a holiday. A holiday never consumes an occurrence — the day's content
 * simply lands on the next working day instead. */
export function isOccurrenceDay(d: Date, days: string[], holidays: ReadonlySet<string>): boolean {
  return days.includes(dayLabel(d)) && !holidays.has(dateKey(d));
}

/** Count how many dates in [from, to] (inclusive, date-only) fall on one of `days`
 * and are not holidays. */
export function countMatchingDays(from: Date, to: Date, days: string[], holidays: ReadonlySet<string>): number {
  let count = 0;
  const cursor = dateOnly(from);
  const end = dateOnly(to);
  while (cursor.getTime() <= end.getTime()) {
    if (isOccurrenceDay(cursor, days, holidays)) count++;
    cursor.setDate(cursor.getDate() + 1);
  }
  return count;
}

export type PlanScheduleInput = {
  days: string[];
  startDate: Date;
  endType: 'activeDays' | 'date';
  activeDaysCount?: number;
  endDate?: Date;
  /** Calendar days (YYYY-MM-DD) excluded from the plan even when they fall on
   * one of `days` — they produce no occurrence at all. */
  holidays?: string[];
  rangeStart: RangePoint;
  rangeEnd: RangePoint;
};

/**
 * Total occurrence count for the plan's schedule. For `activeDays` this is the
 * teacher-set count directly (it *is* the occurrence count, not raw calendar days —
 * confirmed with the user: "عدد الأيام النشطة" counts only matching-weekday days).
 */
export function countOccurrences(plan: PlanScheduleInput): number {
  if (plan.endType === 'activeDays') return plan.activeDaysCount ?? 0;
  return countMatchingDays(plan.startDate, plan.endDate!, plan.days, holidaySet(plan));
}

export type TodayAssignment = {
  surahStart: number;
  ayahStart: number;
  surahEnd: number;
  ayahEnd: number;
  pageStart: number;
  pageEnd: number;
};

/**
 * The ayah slice for a given 0-based occurrence index, dividing the full range's
 * mushaf *pages* evenly across all occurrences — never mid-page — so intermediate
 * days always start and end on a page boundary. Only the very first day (which
 * starts at the plan's actual rangeStart) and the very last day (which ends at the
 * plan's actual rangeEnd) may be partial pages; any remainder page count is
 * absorbed by the last occurrence. Returns null if there's nothing left for a
 * non-final day (more occurrences than pages).
 *
 * `rangeStart` is allowed to sit *after* `rangeEnd` in mushaf order — a genuine
 * reverse walk (e.g. starting memorization at An-Nas and working backward toward
 * Al-Fatiha): day 1 anchors at rangeStart regardless of which physical direction
 * that is, and the walk proceeds toward rangeEnd, ending there on the last day.
 * A single occurrence's own `surahStart/ayahStart..surahEnd/ayahEnd` is always
 * reported in natural low→high reading order (a day's passage is still recited
 * forward — only the *sequence of days* runs backward through the mushaf).
 */
function sliceForOccurrence(plan: PlanScheduleInput, occurrenceIndex: number, occurrenceCount: number): TodayAssignment | null {
  const startFlat = toFlatIndex(plan.rangeStart);
  const endFlat = toFlatIndex(plan.rangeEnd);
  const forward = endFlat >= startFlat;
  const anchorPage = pageOfFlatIndex(startFlat); // page containing rangeStart — occurrence 0 anchors here
  const finalPage = pageOfFlatIndex(endFlat);    // page containing rangeEnd — the last occurrence anchors here
  const totalPages = Math.abs(finalPage - anchorPage) + 1;
  const dailyPages = Math.floor(totalPages / occurrenceCount);
  const isLast = occurrenceIndex === occurrenceCount - 1;

  if (dailyPages === 0 && !isLast) return null;

  const step = forward ? 1 : -1;
  const blockNearStartPage = anchorPage + occurrenceIndex * dailyPages * step;
  const blockNearEndPage = isLast ? finalPage : blockNearStartPage + (dailyPages - 1) * step;
  const loPage = Math.min(blockNearStartPage, blockNearEndPage);
  const hiPage = Math.max(blockNearStartPage, blockNearEndPage);

  let start = fromFlatIndex(firstFlatOfPage(loPage));
  let end = fromFlatIndex(lastFlatOfPage(hiPage));
  if (occurrenceIndex === 0) { if (forward) start = plan.rangeStart; else end = plan.rangeStart; }
  if (isLast) { if (forward) end = plan.rangeEnd; else start = plan.rangeEnd; }

  return {
    surahStart: start.surahNumber, ayahStart: start.ayah,
    surahEnd: end.surahNumber, ayahEnd: end.ayah,
    pageStart: loPage, pageEnd: hiPage,
  };
}

/**
 * The ayah slice due today, if today is one of the plan's selected days and falls
 * within the plan's active window.
 */
export function computeTodayAssignment(plan: PlanScheduleInput, today: Date = new Date()): TodayAssignment | null {
  const todayDate = dateOnly(today);
  const startDate = dateOnly(plan.startDate);

  const holidays = holidaySet(plan);

  if (!isOccurrenceDay(todayDate, plan.days, holidays)) return null;
  if (todayDate.getTime() < startDate.getTime()) return null;
  if (plan.endType === 'date' && todayDate.getTime() > dateOnly(plan.endDate!).getTime()) return null;

  const occurrenceCount = countOccurrences(plan);
  if (occurrenceCount <= 0) return null;

  const occurrenceIndex = countMatchingDays(startDate, todayDate, plan.days, holidays) - 1;
  if (occurrenceIndex < 0 || occurrenceIndex >= occurrenceCount) return null;

  return sliceForOccurrence(plan, occurrenceIndex, occurrenceCount);
}

export type ScheduleEntry = TodayAssignment & {
  occurrenceIndex: number; // 1-based
  date: string; // ISO date (date-only, midnight local)
  juz: number; // juz' the slice's first ayah falls in
};

/** Safety cap on how many calendar days computeSchedule will walk looking for
 * occurrences, so a misconfigured plan (e.g. empty `days`, which validation
 * should prevent anyway) can't loop indefinitely. ~10 years of daily dates. */
export const SCHEDULE_WALK_LIMIT_DAYS = 3650;

/** Full day-by-day breakdown of the plan: which ayah slice (and which juz') is
 * due on each occurrence date, from start to finish. */
export function computeScheduleBreakdown(plan: PlanScheduleInput): ScheduleEntry[] {
  const occurrenceCount = countOccurrences(plan);
  if (occurrenceCount <= 0) return [];

  const entries: ScheduleEntry[] = [];
  const holidays = holidaySet(plan);
  const cursor = dateOnly(plan.startDate);
  let occurrenceIndex = 0;
  let walked = 0;

  while (occurrenceIndex < occurrenceCount && walked < SCHEDULE_WALK_LIMIT_DAYS) {
    if (isOccurrenceDay(cursor, plan.days, holidays)) {
      const slice = sliceForOccurrence(plan, occurrenceIndex, occurrenceCount);
      if (slice) {
        entries.push({
          ...slice,
          occurrenceIndex: occurrenceIndex + 1,
          date: cursor.toISOString(),
          juz: juzOfFlatIndex(toFlatIndex({ surahNumber: slice.surahStart, ayah: slice.ayahStart })),
        });
      }
      occurrenceIndex++;
    }
    cursor.setDate(cursor.getDate() + 1);
    walked++;
  }
  return entries;
}

export function surahName(surahNumber: number): string {
  return SURAH_BY_NUMBER.get(surahNumber)?.name ?? '';
}

export type PlanProgress = { completed: number; total: number; percent: number };

/**
 * How far along the plan's schedule is, regardless of whether today happens to be
 * one of its active days (unlike computeTodayAssignment, which only returns
 * something on a matching day). `completed` counts matching-weekday occurrences
 * from startDate through today (capped at endDate/activeDaysCount), so it keeps
 * climbing even on off days and settles at 100% once the plan is done.
 */
export function computePlanProgress(plan: PlanScheduleInput, today: Date = new Date()): PlanProgress | null {
  const total = countOccurrences(plan);
  if (total <= 0) return null;

  const startDate = dateOnly(plan.startDate);
  const todayDate = dateOnly(today);
  if (todayDate.getTime() < startDate.getTime()) return { completed: 0, total, percent: 0 };

  const cappedToday =
    plan.endType === 'date' && plan.endDate && todayDate.getTime() > dateOnly(plan.endDate).getTime()
      ? dateOnly(plan.endDate)
      : todayDate;

  const completed = Math.min(countMatchingDays(startDate, cappedToday, plan.days, holidaySet(plan)), total);
  const percent = Math.round((completed / total) * 100);
  return { completed, total, percent };
}

export type JuzProgress = { completed: number; total: number };

/**
 * How many of the ajza' spanned by the plan's range are fully finished, derived
 * from the same day-based `completed/total` ratio as computePlanProgress. This is
 * an ayah-count approximation (the actual per-day slices are page-aligned via
 * sliceForOccurrence, not perfectly even by ayah), close enough for a progress
 * indicator. `total` is the count of distinct ajza' the
 * plan's rangeStart..rangeEnd touches; `completed` counts only ajza' whose
 * entire span (clamped to the plan's range) has been covered so far — a juz'
 * that's only partially covered doesn't count yet.
 */
export function computeJuzProgress(plan: PlanScheduleInput, dayProgress: PlanProgress | null): JuzProgress | null {
  if (!dayProgress) return null;

  const rangeStartFlat = toFlatIndex(plan.rangeStart);
  const rangeEndFlat = toFlatIndex(plan.rangeEnd);
  const forward = rangeEndFlat >= rangeStartFlat;
  const loFlat = Math.min(rangeStartFlat, rangeEndFlat);
  const hiFlat = Math.max(rangeStartFlat, rangeEndFlat);
  const total = juzOfFlatIndex(hiFlat) - juzOfFlatIndex(loFlat) + 1;

  if (dayProgress.completed <= 0) return { completed: 0, total };

  // Progress accumulates from rangeStart toward rangeEnd — in a reverse-direction
  // plan that means shrinking from the high end downward, not always upward.
  const totalAyahs = hiFlat - loFlat + 1;
  const coveredAyahs = Math.round(totalAyahs * (dayProgress.completed / dayProgress.total));
  const coveredBoundaryFlat = forward
    ? Math.min(rangeStartFlat + coveredAyahs - 1, rangeEndFlat)
    : Math.max(rangeStartFlat - coveredAyahs + 1, rangeEndFlat);
  const loCovered = Math.min(rangeStartFlat, coveredBoundaryFlat);
  const hiCovered = Math.max(rangeStartFlat, coveredBoundaryFlat);

  // Walk juz' starting from rangeStart's side toward rangeEnd's side (matching
  // the direction completion actually accumulates in), stopping at the first
  // not-yet-fully-covered juz'.
  const juzOfRangeStart = juzOfFlatIndex(rangeStartFlat);
  const juzOfRangeEnd = juzOfFlatIndex(rangeEndFlat);
  const juzStep = forward ? 1 : -1;
  let completed = 0;
  let j = juzOfRangeStart;
  // eslint-disable-next-line no-constant-condition
  while (true) {
    const juzStartFlat = JUZ_STARTS_FLAT[j - 1];
    const juzEndFlat = j < 30 ? JUZ_STARTS_FLAT[j] - 1 : Number.MAX_SAFE_INTEGER;
    const effStart = Math.max(juzStartFlat, loFlat);
    const effEnd = Math.min(juzEndFlat, hiFlat);
    if (loCovered <= effStart && hiCovered >= effEnd) completed++;
    else break;
    if (j === juzOfRangeEnd) break;
    j += juzStep;
  }
  return { completed, total };
}

