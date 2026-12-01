import { SURAHS } from "../../data/surahs";
import { RangePoint, countRangeAyahs, fromFlatIndex, pageRangeOfAyahRange, toFlatIndex } from "./points";
import { NO_HOLIDAYS, PlanScheduleInput, SCHEDULE_WALK_LIMIT_DAYS, ScheduleEntry, computeScheduleBreakdown, countMatchingDays, dateKey, dateOnly, dayLabel, isOccurrenceDay } from "./schedule";

/* ─── Multi-segment plans ───────────────────────────────────────────────────
 *
 * A plan carries one segment per type (حفظ / مراجعة). All
 * segments share the plan's window — start date, end, holidays — and differ
 * only in which weekdays they own and which stretch of the mushaf they cover.
 *
 * Weekdays may now be SHARED: a single weekday can belong to more than one
 * segment (e.g. both حفظ and مراجعة on Saturday), so a date can have multiple
 * segments. Each segment still tracks its own wards/occurrences independently.
 */

export type PlanType = 'حفظ' | 'مراجعة' | 'ختمة';
export const PLAN_TYPES: PlanType[] = ['حفظ', 'مراجعة', 'ختمة'];

export type PlanSegmentInput = {
  type: PlanType;
  days: string[];
  /** Absent on an open-ward plan (`QuranPlan.openWard`). */
  rangeStart?: RangePoint;
  rangeEnd?: RangePoint;
};

/** The plan-level window every segment shares. */
export type PlanWindowInput = {
  startDate: Date;
  endType: 'activeDays' | 'date';
  activeDaysCount?: number;
  endDate?: Date;
  holidays?: string[];
};

export type MultiPlanInput = PlanWindowInput & { segments: PlanSegmentInput[] };

/** Every weekday the plan is active on, across all its segments. */
export function unionDays(segments: PlanSegmentInput[]): string[] {
  return Array.from(new Set(segments.flatMap((s) => s.days)));
}

/**
 * How many occurrences each segment gets inside the shared window.
 *
 * For `endType: 'date'` this is just each segment's matching days in range.
 *
 * For `activeDays` the count is the plan's TOTAL active days across all types
 * (confirmed with the user: the duration is one shared duration, and the types
 * differ only in how the week is split between them). So the walk counts days
 * matching ANY segment until it has seen `activeDaysCount` of them, tallying
 * which segment each one belongs to along the way.
 */
export function segmentOccurrenceCounts(plan: MultiPlanInput): Map<PlanType, number> {
  const counts = new Map<PlanType, number>();
  for (const seg of plan.segments) counts.set(seg.type, 0);

  const holidays = plan.holidays && plan.holidays.length > 0 ? new Set(plan.holidays) : NO_HOLIDAYS;

  if (plan.endType === 'date') {
    for (const seg of plan.segments) {
      counts.set(seg.type, countMatchingDays(plan.startDate, plan.endDate!, seg.days, holidays));
    }
    return counts;
  }

  const target = plan.activeDaysCount ?? 0;
  const cursor = dateOnly(plan.startDate);
  let seen = 0;
  let walked = 0;
  while (seen < target && walked < SCHEDULE_WALK_LIMIT_DAYS) {
    if (!holidays.has(dateKey(cursor))) {
      const label = dayLabel(cursor);
      // A day can now fund more than one segment (حفظ + مراجعة sharing a
      // weekday) — every matching segment gets an occurrence, but the day
      // still consumes only one unit of the shared calendar-day budget.
      const matching = plan.segments.filter((s) => s.days.includes(label));
      if (matching.length > 0) {
        for (const seg of matching) counts.set(seg.type, (counts.get(seg.type) ?? 0) + 1);
        seen++;
      }
    }
    cursor.setDate(cursor.getDate() + 1);
    walked++;
  }
  return counts;
}

/** One segment expressed as the single-track input the existing math takes.
 * The occurrence count is pinned, so the walk stops exactly where the shared
 * window says it should. */
function segmentAsScheduleInput(
  plan: PlanWindowInput,
  seg: PlanSegmentInput,
  occurrenceCount: number,
): PlanScheduleInput {
  return {
    days: seg.days,
    startDate: plan.startDate,
    holidays: plan.holidays,
    endType: 'activeDays',
    activeDaysCount: occurrenceCount,
    rangeStart: seg.rangeStart!,
    rangeEnd: seg.rangeEnd!,
  };
}

export type SegmentScheduleEntry = ScheduleEntry & { type: PlanType };

/**
 * Day-by-day breakdown for every segment, merged and sorted by date.
 *
 * `occurrenceIndex` stays 1-based **within its own segment** — that is what
 * reflow walks when a student falls short, and it must not be shared across
 * types. Pair it with `type` to address a day uniquely.
 */
export function computeMultiScheduleBreakdown(plan: MultiPlanInput): SegmentScheduleEntry[] {
  const counts = segmentOccurrenceCounts(plan);
  const out: SegmentScheduleEntry[] = [];
  for (const seg of plan.segments) {
    if (!seg.rangeStart || !seg.rangeEnd) continue;
    const count = counts.get(seg.type) ?? 0;
    if (count <= 0) continue;
    for (const entry of computeScheduleBreakdown(segmentAsScheduleInput(plan, seg, count))) {
      out.push({ ...entry, type: seg.type });
    }
  }
  return out.sort((a, b) => a.date.localeCompare(b.date) || a.type.localeCompare(b.type));
}

/** Every segment that owns a given date — a date can now belong to more than
 * one segment (حفظ + مراجعة sharing a weekday), so this returns an array,
 * not a single winner. Empty on an off day/holiday. */
export function segmentsForDate(plan: MultiPlanInput, d: Date): PlanSegmentInput[] {
  const holidays = plan.holidays && plan.holidays.length > 0 ? new Set(plan.holidays) : NO_HOLIDAYS;
  const day = dateOnly(d);
  if (holidays.has(dateKey(day))) return [];
  const label = dayLabel(day);
  return plan.segments.filter((s) => s.days.includes(label));
}

/**
 * Rejects a segment set where a segment has no days, or a type appears
 * twice. Returns an Arabic message, or null when the set is valid. Shared
 * by the API and both clients' forms. Two different types MAY claim the
 * same weekday — that is exactly what lets a plan run حفظ and مراجعة on the
 * same day; each still tracks its own ward/occurrence independently.
 */
export function validateSegmentDays(segments: PlanSegmentInput[]): string | null {
  if (segments.length === 0) return 'يجب اختيار نوع واحد على الأقل';

  const seenTypes = new Set<PlanType>();
  for (const seg of segments) {
    if (seenTypes.has(seg.type)) return `النوع "${seg.type}" مكرر — كل نوع مرة واحدة فقط`;
    seenTypes.add(seg.type);

    if (seg.days.length === 0) return `اختر أيام "${seg.type}"`;
  }
  if (seenTypes.has('ختمة') && seenTypes.size > 1) {
    return 'لا يمكن دمج "ختمة" مع نوع آخر في نفس الخطة';
  }
  return null;
}

export type OpenScheduleEntry = { occurrenceIndex: number; date: string; type: PlanType; open: true };

/**
 * An open-ward plan's calendar — mirrors the server's computeOpenScheduleDates
 * (quran-hifz-server/src/lib/quranRange.ts); keep the two in sync. Which types
 * are due on which days, with no slice. `date` is the LOCAL calendar key
 * suffixed with a UTC midnight, so `date.slice(0, 10)` is always the right day.
 */
export function computeOpenScheduleDates(plan: MultiPlanInput): OpenScheduleEntry[] {
  const counts = segmentOccurrenceCounts(plan);
  const holidays = plan.holidays && plan.holidays.length > 0 ? new Set(plan.holidays) : NO_HOLIDAYS;
  const out: OpenScheduleEntry[] = [];
  for (const seg of plan.segments) {
    const target = counts.get(seg.type) ?? 0;
    const cursor = dateOnly(plan.startDate);
    let n = 0;
    let walked = 0;
    while (n < target && walked < SCHEDULE_WALK_LIMIT_DAYS) {
      if (isOccurrenceDay(cursor, seg.days, holidays)) {
        n++;
        out.push({ occurrenceIndex: n, date: `${dateKey(cursor)}T00:00:00.000Z`, type: seg.type, open: true });
      }
      cursor.setDate(cursor.getDate() + 1);
      walked++;
    }
  }
  return out.sort((a, b) => a.date.localeCompare(b.date) || a.type.localeCompare(b.type));
}

/** Types due on a calendar day, read from a plan's (open or fixed) schedule. */
export function typesDueOn(schedule: { date: string; type: PlanType }[], dateKey: string): PlanType[] {
  return Array.from(new Set(schedule.filter((e) => String(e.date).slice(0, 10) === dateKey).map((e) => e.type)));
}

/** Union of recorded open-ward ranges as merged inclusive flat-index spans. */
export function coveredFlatRanges(
  entries: { status: string; from?: RangePoint; to?: RangePoint }[],
): [number, number][] {
  const spans = entries
    .filter((e) => e.status === "recorded" && e.from && e.to)
    .map((e) => [toFlatIndex(e.from!), toFlatIndex(e.to!)] as [number, number])
    .sort((a, b) => a[0] - b[0]);
  const out: [number, number][] = [];
  for (const [lo, hi] of spans) {
    const last = out[out.length - 1];
    if (last && lo <= last[1] + 1) last[1] = Math.max(last[1], hi);
    else out.push([lo, hi]);
  }
  return out;
}

/** The ayah right after `p` — the natural "من" for the next open-ward day. */
export function nextPointAfter(p: RangePoint): RangePoint {
  const last = toFlatIndex({ surahNumber: 114, ayah: 6 });
  return fromFlatIndex(Math.min(last, toFlatIndex(p) + 1));
}

// ── Open-ward ranges that run BACKWARDS through the Mushaf ───────────────────
// A student memorizing «من آخر المصحف» goes surah by surah from the end
// (الناس، الفلق، الإخلاص…) but still reads each surah in its own ayah order.
// So a record «من الناس ١ إلى الإخلاص ٤» means: الناس 1→end, الفلق whole,
// الإخلاص 1→4. A backwards range is only valid ACROSS surahs; within one surah
// the start must not come after the end. Mirrored in all three quranRange.ts.

const SURAH_AYAH_COUNT = new Map(SURAHS.map((s) => [s.number, s.ayahCount]));

/** True when the range moves to earlier surahs (memorizing from the end). */
export function isReverseWard(from: RangePoint, to: RangePoint): boolean {
  return from.surahNumber > to.surahNumber;
}

/** Valid forward range, or a backwards range across different surahs. */
export function isValidWardRange(from: RangePoint, to: RangePoint): boolean {
  return isReverseWard(from, to) || toFlatIndex(from) <= toFlatIndex(to);
}

/** The forward (Mushaf-order) pieces a ward range actually covers. */
export function wardPieces(from: RangePoint, to: RangePoint): { from: RangePoint; to: RangePoint }[] {
  if (!isReverseWard(from, to)) return [{ from, to }];
  const pieces: { from: RangePoint; to: RangePoint }[] = [
    { from: { surahNumber: to.surahNumber, ayah: 1 }, to },
  ];
  if (from.surahNumber - to.surahNumber > 1) {
    const lastMiddle = from.surahNumber - 1;
    pieces.push({
      from: { surahNumber: to.surahNumber + 1, ayah: 1 },
      to: { surahNumber: lastMiddle, ayah: SURAH_AYAH_COUNT.get(lastMiddle) ?? 1 },
    });
  }
  pieces.push({ from, to: { surahNumber: from.surahNumber, ayah: SURAH_AYAH_COUNT.get(from.surahNumber) ?? from.ayah } });
  return pieces;
}

/** Ayahs covered by a ward range (forward or backwards). */
export function countWardAyahs(from: RangePoint, to: RangePoint): number {
  return wardPieces(from, to).reduce((n, p) => n + countRangeAyahs(p.from, p.to), 0);
}

/** Pages covered by a ward range — gaps between backwards pieces don't count. */
export function wardPageRange(from: RangePoint, to: RangePoint): { pageStart: number; pageEnd: number; pageCount: number } {
  const pages = new Set<number>();
  for (const p of wardPieces(from, to)) {
    const r = pageRangeOfAyahRange(p.from, p.to);
    for (let pg = r.pageStart; pg <= r.pageEnd; pg++) pages.add(pg);
  }
  const all = [...pages];
  return { pageStart: Math.min(...all), pageEnd: Math.max(...all), pageCount: all.length };
}

/** Where the next day continues. `reverse` is the student's direction
 * (memorizing from the end of the Mushaf); a single-surah day carries no
 * direction of its own, so callers pass the one they know. Backwards → once a
 * surah is finished, the next day starts at the surah before it. */
export function nextWardStart(from: RangePoint, to: RangePoint, reverse = isReverseWard(from, to)): RangePoint {
  if (!reverse) {
    const last = toFlatIndex({ surahNumber: 114, ayah: 6 });
    return fromFlatIndex(Math.min(last, toFlatIndex(to) + 1));
  }
  const count = SURAH_AYAH_COUNT.get(to.surahNumber) ?? to.ayah;
  if (to.ayah < count) return { surahNumber: to.surahNumber, ayah: to.ayah + 1 };
  return { surahNumber: Math.max(1, to.surahNumber - 1), ayah: 1 };
}
