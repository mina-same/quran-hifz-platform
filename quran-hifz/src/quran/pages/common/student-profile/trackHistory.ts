import type { StudentTransfer } from "../../../api/students";
import type { QuranPlan } from "../../../api/quran-plans";
import { toFlatIndex } from "../../../lib/quranRange";

const idOf = (t: StudentTransfer["fromTrack"]) => t?._id ?? null;
const day = (iso: string) => iso.slice(0, 10);

/**
 * Tracks whose evaluations count toward the student's points now — the same
 * chain the rankings use: the current track, then (newest transfer first) each
 * earlier track moved «بدرجاته»; the first move «من جديد» ends the chain.
 */
export function countedTrackIds(currentTrackId: string | undefined, transfers: StudentTransfer[]): Set<string> {
  const ids = new Set<string>(currentTrackId ? [currentTrackId] : []);
  for (const t of transfers) {
    if (!t.carryScores) break;
    const from = idOf(t.fromTrack);
    if (from) ids.add(from);
  }
  return ids;
}

/** A stretch of time in one track: [from, to) as YYYY-MM-DD; null = open end. */
export type TrackWindow = { trackId: string; from: string | null; to: string | null };

/** The student's time in each track, oldest first; the transfer day belongs to the new track. */
export function trackWindows(currentTrackId: string | undefined, transfers: StudentTransfer[]): TrackWindow[] {
  const asc = [...transfers].sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  const out: TrackWindow[] = [];
  let start: string | null = null;
  asc.forEach((t) => {
    const from = idOf(t.fromTrack);
    if (from) out.push({ trackId: from, from: start, to: day(t.createdAt) });
    start = day(t.createdAt);
  });
  const last = idOf(asc.at(-1)?.toTrack ?? null) ?? currentTrackId;
  if (last) out.push({ trackId: last, from: start, to: null });
  return out;
}

/** Joins touching/overlapping flat ayah spans so a juz' covered day by day reads as covered. */
export function mergeSpans(spans: [number, number][]): [number, number][] {
  const sorted = [...spans].sort((a, b) => a[0] - b[0]);
  const out: [number, number][] = [];
  for (const [s, e] of sorted) {
    const prev = out.at(-1);
    if (prev && s <= prev[1] + 1) prev[1] = Math.max(prev[1], e);
    else out.push([s, e]);
  }
  return out;
}

/**
 * Class-plan coverage limited to the student's time in each track: scheduled
 * days inside a window and not after today are memorized (`done`); the current
 * track's later days are still to come (`upcoming`). Individual plans and
 * open-ward records are handled elsewhere.
 */
export function windowedClassSpans(
  plansByTrack: Map<string, QuranPlan[]>,
  windows: TrackWindow[],
  today: string,
): { done: [number, number][]; upcoming: [number, number][] } {
  const done: [number, number][] = [];
  const upcoming: [number, number][] = [];
  windows.forEach((w, n) => {
    const current = n === windows.length - 1;
    for (const plan of plansByTrack.get(w.trackId) ?? []) {
      // Own plans and open-ward plans (no fixed slices; their records count elsewhere) are skipped.
      if (plan.targetType === "students" || plan.openWard) continue;
      for (const e of plan.schedule ?? []) {
        if (e.open || !e.surahStart || !e.surahEnd) continue;
        const d = day(e.date);
        if ((w.from && d < w.from) || (w.to && d >= w.to)) continue;
        const span: [number, number] = [
          toFlatIndex({ surahNumber: e.surahStart, ayah: e.ayahStart }),
          toFlatIndex({ surahNumber: e.surahEnd, ayah: e.ayahEnd }),
        ];
        if (d <= today) done.push(span);
        else if (current) upcoming.push(span);
      }
    }
  });
  return { done: mergeSpans(done), upcoming: mergeSpans(upcoming) };
}
