import { useMemo } from "react";
import { type EvaluationRecord } from "../../../api/evaluations";
import { TOTAL_MAX, type GradeCriterion } from "../../../lib/evaluationRubric";
import { SURAHS } from "../../../data/surahs";
import { toAr, pct, AR_LOCALE } from "../../../../lib/format";

export function surahName(n: number) {
  return SURAHS.find((s) => s.number === n)?.name ?? "";
}
export function avatarInitials(name: string) {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0] ?? "")
    .join("");
}

// Matches the server's ARABIC_WEEKDAYS (attendance.controller.ts), indexed by
// Date.getDay(): 0=الأحد (Sunday) … 6=السبت (Saturday).
export const ARABIC_WEEKDAYS = [
  "الأحد",
  "الاثنين",
  "الثلاثاء",
  "الأربعاء",
  "الخميس",
  "الجمعة",
  "السبت",
];

export function weekdayOf(iso: string): string {
  return ARABIC_WEEKDAYS[new Date(iso + "T00:00:00").getDay()];
}
/** Add `n` calendar days to a bare YYYY-MM-DD string using pure UTC arithmetic.
 *  Building the Date via local midnight (`new Date(iso + "T00:00:00")`) then
 *  reading it back via `toISOString()` (UTC) is NOT a no-op round trip for any
 *  timezone ahead of UTC (e.g. Cairo/Riyadh, UTC+2/+3): local midnight of day X
 *  converts to UTC as day X-1 at (24-offset):00, so `addDays(X, 1)` silently
 *  returned X again — a fixed point that froze the entire day-slider on one
 *  repeated date. Date.UTC(...) sidesteps local time entirely so the result
 *  never depends on the browser's offset. */
export function addDays(iso: string, n: number): string {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d + n)).toISOString().split("T")[0];
}
/** Normalize any date-ish string (full ISO timestamp OR bare YYYY-MM-DD) to a
 *  bare `YYYY-MM-DD` so date math + set keys are consistent. The server stores
 *  schedule dates as full ISO timestamps, so without this `new Date(iso + "T00:00:00")`
 *  double-appends a time component and yields an Invalid Date → page crash. */
export function toDateOnly(s: string): string {
  return String(s).slice(0, 10);
}
export function fmtDate(iso: string): string {
  return toAr(
    new Date(iso + "T00:00:00").toLocaleDateString(AR_LOCALE, {
      weekday: "long",
      day: "numeric",
      month: "long",
    }),
  );
}

export type DayChip = { iso: string; weekday: string; dayNum: number; isToday: boolean };
export function buildDayChips(minIso: string, maxIso: string, today: string): DayChip[] {
  const out: DayChip[] = [];
  let cur = minIso;
  let guard = 0;
  while (cur <= maxIso && guard < 1095) {
    const d = new Date(cur + "T00:00:00");
    out.push({ iso: cur, weekday: weekdayOf(cur), dayNum: d.getDate(), isToday: cur === today });
    cur = addDays(cur, 1);
    guard++;
  }
  return out;
}

/** Scores are keyed by the active plan's rubric, so the categories are not
 *  known at compile time any more. */
export type StudentEval = {
  attendanceStatus: "حاضر" | "غائب" | "مستأذن";
  scores: Record<string, number>;
};

/** Default eval for a present student — manual scores start at 0 so the
 *  teacher consciously awards points rather than every student defaulting to
 *  full marks. `auto` criteria (حضور) start at full marks — same starting
 *  point as the old forced-max behavior — but the teacher can lower it like
 *  any other chip; it's just a default now, not enforced. */
export function blankEval(rubric: GradeCriterion[]): StudentEval {
  return {
    attendanceStatus: "حاضر",
    scores: Object.fromEntries(rubric.filter((c) => c.auto).map((c) => [c.key, c.max])),
  };
}

/** Absent / excused → 0 across the board. Present: every criterion (`auto` included)
 *  takes whatever the teacher entered, mirroring the server's bulkEvaluate. */
export function totalOf(e: StudentEval, rubric: GradeCriterion[]): number {
  if (e.attendanceStatus !== "حاضر") return 0;
  // Rounded: fractional grades (2.5 + 1.1) mustn't show float noise.
  return (
    Math.round(rubric.reduce((a, c) => a + Math.min(e.scores[c.key] ?? 0, c.max), 0) * 100) / 100
  );
}

/** Per-student rollup for «أبرز الطلاب» — body of the page's former useMemo. */
export function computeTopRows(history: EvaluationRecord[]) {
  type Agg = {
    id: string;
    name: string;
    totalSum: number;
    sessions: number;
    present: number;
    attSessions: number;
  };
  const byStudent = new Map<string, Agg>();
  for (const r of history) {
    // Excused (مستأذن) sessions score 0 in the average (like absent) but
    // are not held against attendance.
    const id = typeof r.student === "string" ? r.student : (r.student?._id ?? "");
    const name = typeof r.student === "string" ? r.student : (r.student?.name ?? "طالب محذوف");
    const agg = byStudent.get(id) ?? {
      id,
      name,
      totalSum: 0,
      sessions: 0,
      present: 0,
      attSessions: 0,
    };
    agg.totalSum += r.total;
    agg.sessions += 1;
    if (r.attendanceStatus !== "مستأذن") agg.attSessions += 1;
    if (r.attendanceStatus === "حاضر") agg.present += 1;
    byStudent.set(id, agg);
  }
  const all = Array.from(byStudent.values());

  const byScore = [...all]
    .sort((a, b) => b.totalSum / b.sessions - a.totalSum / a.sessions)
    .slice(0, 3)
    .map((a) => {
      const avg = a.totalSum / a.sessions;
      return {
        id: a.id,
        name: a.name,
        subtitle: a.sessions === 1 ? "جلسة واحدة" : `متوسط ${toAr(a.sessions)} جلسات`,
        meter: (avg / TOTAL_MAX) * 100,
        display: `${toAr(Math.round(avg))}/${toAr(TOTAL_MAX)}`,
      };
    });

  const attRate = (a: Agg) => (a.attSessions ? a.present / a.attSessions : 0);
  const byAttendance = [...all]
    .filter((a) => a.attSessions > 0)
    .sort((a, b) => attRate(b) - attRate(a))
    .slice(0, 3)
    .map((a) => {
      const rate = attRate(a) * 100;
      return {
        id: a.id,
        name: a.name,
        subtitle: `${toAr(a.present)} من ${toAr(a.attSessions)} جلسة`,
        meter: rate,
        display: pct(rate),
      };
    });

  return { topScoreRows: byScore, topAttendanceRows: byAttendance };
}
