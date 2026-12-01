import { SURAHS } from "../../data/surahs";
import { JUZ_STARTS } from "../../data/juz";
import quranPageRangesJson from "../../data/quranPageRanges.json";

const PAGE_STARTS = quranPageRangesJson.map((p) => ({ number: p.page, surahNumber: p.start.surah, ayah: p.start.ayah }));

export type RangePoint = { surahNumber: number; ayah: number };

const CUMULATIVE_BEFORE: number[] = (() => {
  const acc: number[] = [];
  let running = 0;
  for (const s of SURAHS) {
    acc[s.number] = running;
    running += s.ayahCount;
  }
  return acc;
})();

export function toFlatIndex({ surahNumber, ayah }: RangePoint): number {
  return CUMULATIVE_BEFORE[surahNumber] + (ayah - 1);
}

export function fromFlatIndex(index: number): RangePoint {
  for (const s of SURAHS) {
    const before = CUMULATIVE_BEFORE[s.number];
    if (index < before + s.ayahCount) {
      return { surahNumber: s.number, ayah: index - before + 1 };
    }
  }
  const last = SURAHS[SURAHS.length - 1];
  return { surahNumber: last.number, ayah: last.ayahCount };
}

/** arr[i] = flat index where juz' (i+1) starts. */
const JUZ_STARTS_FLAT: number[] = JUZ_STARTS.map((j) => toFlatIndex({ surahNumber: j.surahNumber, ayah: j.ayah }));

/** Which of the 30 ajza' a flat ayah index falls in. */
export function juzOfFlatIndex(flatIndex: number): number {
  let juz = 1;
  for (let i = 0; i < JUZ_STARTS_FLAT.length; i++) {
    if (flatIndex >= JUZ_STARTS_FLAT[i]) juz = i + 1;
    else break;
  }
  return juz;
}

const TOTAL_AYAHS = SURAHS.reduce((sum, s) => sum + s.ayahCount, 0);

/** The [start,end] flat-index range (inclusive) spanned by the given 1-based juz'. */
export function juzFlatRange(juz: number): { start: number; end: number } {
  return {
    start: JUZ_STARTS_FLAT[juz - 1],
    end: juz < 30 ? JUZ_STARTS_FLAT[juz] - 1 : TOTAL_AYAHS - 1,
  };
}

const PAGE_STARTS_FLAT: number[] = PAGE_STARTS.map((p) => toFlatIndex({ surahNumber: p.surahNumber, ayah: p.ayah }));

export function pageOfFlatIndex(flatIndex: number): number {
  let page = 1;
  for (let i = 0; i < PAGE_STARTS_FLAT.length; i++) {
    if (flatIndex >= PAGE_STARTS_FLAT[i]) page = i + 1;
    else break;
  }
  return page;
}

/** Span size (in ayahs) between two points — order-independent, since `start`
 * may sit after `end` in mushaf order (a reverse-direction range). */
export function countRangeAyahs(start: RangePoint, end: RangePoint): number {
  return Math.abs(toFlatIndex(end) - toFlatIndex(start)) + 1;
}

export type PageRange = { pageStart: number; pageEnd: number; pageCount: number };

/** The mushaf page range (and page count) spanned by an ayah range, inclusive —
 * a pure display/span utility, so it always normalizes to `pageStart <= pageEnd`
 * even when `start` sits after `end` in mushaf order (a reverse-direction range). */
export function pageRangeOfAyahRange(start: RangePoint, end: RangePoint): PageRange {
  const a = pageOfFlatIndex(toFlatIndex(start));
  const b = pageOfFlatIndex(toFlatIndex(end));
  const pageStart = Math.min(a, b);
  const pageEnd = Math.max(a, b);
  return { pageStart, pageEnd, pageCount: pageEnd - pageStart + 1 };
}

export function firstFlatOfPage(page: number): number {
  return PAGE_STARTS_FLAT[page - 1];
}
export function lastFlatOfPage(page: number): number {
  return page < PAGE_STARTS_FLAT.length ? PAGE_STARTS_FLAT[page] - 1 : TOTAL_AYAHS - 1;
}

/** Fractional page position for a schedule day's "من"/"إلى" display. An ayah that
 * lands exactly on its page's first ayah (as a range start) or last ayah (as a
 * range end) is a "clean" page boundary — shown as the plain page number. Any
 * other ayah is mid-page — shown as `page + (position within page / page length)`
 * rounded to one decimal, e.g. a day ending 70% through page 2 shows as `2.7`, so
 * a partial-page day reads differently from a day that completes the page. */
export function fractionalPage(point: RangePoint, edge: "start" | "end"): { value: number; isPartial: boolean } {
  const flat = toFlatIndex(point);
  const page = pageOfFlatIndex(flat);
  const first = firstFlatOfPage(page);
  const last = lastFlatOfPage(page);
  const pageLen = last - first + 1;
  const posInPage = flat - first + 1;
  const isCleanBoundary = edge === "start" ? posInPage === 1 : posInPage === pageLen;
  if (isCleanBoundary) return { value: page, isPartial: false };
  return { value: page + Math.round((posInPage / pageLen) * 10) / 10, isPartial: true };
}

/** A reverse-direction plan: rangeStart sits after rangeEnd in mushaf order. */
export function isReversedRange(rangeStart: RangePoint, rangeEnd: RangePoint): boolean {
  return toFlatIndex(rangeStart) > toFlatIndex(rangeEnd);
}

/** A student's own schedule can run a different direction than the shared plan
 * it hangs off (a custom-range individual plan), so direction for anything
 * per-student must be inferred from that student's own occurrences — mirrors
 * the server's `isForwardDoc` in studentPlanReflow.ts. A single occurrence
 * tells us nothing (its own endpoints are always stored low→high), so returns
 * null when there's nothing to compare and the caller should fall back to the
 * base plan's own direction. */
export function isReversedSchedule(
  entries?: { occurrenceIndex: number; basePageStart?: number; pageStart: number }[],
): boolean | null {
  if (!entries || entries.length < 2) return null;
  const sorted = [...entries].sort((a, b) => a.occurrenceIndex - b.occurrenceIndex);
  const first = sorted[0].basePageStart ?? sorted[0].pageStart;
  const second = sorted[1].basePageStart ?? sorted[1].pageStart;
  return second < first;
}

type DaySlice = { surahStart: number; ayahStart: number; surahEnd: number; ayahEnd: number };

/** The point a day's ward *ends* at in the plan's own direction: the slice's
 * high end for a forward plan, its low end for a reverse one — a reverse plan's
 * day is worked from the end of the mushaf backward, so "finished it all" means
 * the student reached the slice's *first* ayah, not its last. Slices are always
 * stored low→high regardless of direction, hence the swap. */
export function dayFinishPoint(slice: DaySlice, reversed: boolean): RangePoint {
  return reversed
    ? { surahNumber: slice.surahStart, ayah: slice.ayahStart }
    : { surahNumber: slice.surahEnd, ayah: slice.ayahEnd };
}

/** Where the point the student actually reached sits relative to the day's own
 * finish point, signed in the plan's own direction: negative = fell short of
 * the assigned ward, positive = recited past it, 0 = exactly the ward. The
 * server settles either sign against the student's remaining days — a
 * shortfall makes them heavier, a surplus makes them lighter. */
export function dayDeltaAyahs(slice: DaySlice, reversed: boolean, reached: RangePoint): number {
  const reachedFlat = toFlatIndex(reached);
  const finishFlat = toFlatIndex(dayFinishPoint(slice, reversed));
  return reversed ? finishFlat - reachedFlat : reachedFlat - finishFlat;
}

/** How much of the day's ward is still undone given the point the student
 * actually reached, measured in the plan's own direction (0 = the whole ward is
 * done, or more). This is the shortfall the server will redistribute across the
 * student's remaining days. */
export function dayShortfallAyahs(slice: DaySlice, reversed: boolean, reached: RangePoint): number {
  return Math.max(0, -dayDeltaAyahs(slice, reversed, reached));
}

type FinishBoundEntry = DaySlice & {
  occurrenceIndex: number;
  baseSurahStart?: number; baseAyahStart?: number;
  baseSurahEnd?: number; baseAyahEnd?: number;
};

/** The very last point a schedule ever reaches, in its own direction — the
 * finish point of its final occurrence, read off the original (`base*`)
 * endpoints so it stays put no matter how the days in between were reflowed.
 * This is the ceiling for "سمّع أكثر من المقرر": a student may run ahead into
 * the following days' ward, but never past the end of their own plan. */
export function planFinishPoint(entries: FinishBoundEntry[], reversed: boolean): RangePoint | null {
  if (entries.length === 0) return null;
  const last = entries.reduce((a, b) => (b.occurrenceIndex > a.occurrenceIndex ? b : a));
  return reversed
    ? { surahNumber: last.baseSurahStart ?? last.surahStart, ayah: last.baseAyahStart ?? last.ayahStart }
    : { surahNumber: last.baseSurahEnd ?? last.surahEnd, ayah: last.baseAyahEnd ?? last.ayahEnd };
}

type OrientableSlice = {
  surahStart: number; ayahStart: number; surahEnd: number; ayahEnd: number;
  pageStart: number; pageEnd: number;
};

/** Reorders a slice's endpoints for *display* in the plan's own direction:
 * returned unchanged for a forward plan, endpoint-swapped for a reverse plan
 * (so "من" reads as the point nearer the plan's start). Storage/computation
 * always stay low→high — this only flips presentation. */
export function orientSlice<T extends OrientableSlice>(slice: T, reversed: boolean): OrientableSlice {
  if (!reversed) {
    return {
      surahStart: slice.surahStart, ayahStart: slice.ayahStart,
      surahEnd: slice.surahEnd, ayahEnd: slice.ayahEnd,
      pageStart: slice.pageStart, pageEnd: slice.pageEnd,
    };
  }
  return {
    surahStart: slice.surahEnd, ayahStart: slice.ayahEnd,
    surahEnd: slice.surahStart, ayahEnd: slice.ayahStart,
    pageStart: slice.pageEnd, pageEnd: slice.pageStart,
  };
}
