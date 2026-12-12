import type { PlanSegment } from "../api/quran-plans";
import type { EvaluationRecord } from "../api/evaluations";
import { MAX_SCORES, TOTAL_MAX, legacyScoresOf } from "./evaluationRubric";
import { toFlatIndex, fromFlatIndex, juzFlatRange } from "./quranRange";
import { toAr, AR_LOCALE } from "../../lib/format";

/* Pure maths behind StudentReportPanel (and the student profile page). */

export type JuzStatus = "مكتمل" | "قيد الحفظ" | "غير مخصص";

/** Per-juz' coverage derived client-side from a student's plans — no dedicated
 * backend aggregation exists (or is needed): each plan already carries its own
 * rangeStart/rangeEnd + progress.percent, so we just check, for every juz' 1-30,
 * whether any plan's ayah range overlaps it (and whether a fully-covering plan
 * is 100% complete). */
export function computeJuzRows(
  plans: { segments?: PlanSegment[] }[],
  openSpans: [number, number][] = [],
  /** Ranges still to come (count as «قيد الحفظ», never «مكتمل»). */
  upcomingSpans: [number, number][] = [],
) {
  // A juz' is covered when ANY segment spans it. Each segment carries its own
  // range and its own progress — حفظ and مراجعة cover different stretches of
  // the mushaf and advance at different rates, so they contribute
  // independently rather than being averaged into one plan-wide range.
  // Open-ward plans have no segment range — what the student actually
  // recorded counts instead, and a recorded span is memorized by definition.
  const planRanges = [
    ...plans
      .flatMap((p) => p.segments ?? [])
      .filter((seg) => seg.rangeStart && seg.rangeEnd)
      .map((seg) => ({
        start: toFlatIndex(seg.rangeStart!),
        end: toFlatIndex(seg.rangeEnd!),
        percent: seg.progress?.percent ?? 0,
      })),
    ...openSpans.map(([start, end]) => ({ start, end, percent: 100 })),
    ...upcomingSpans.map(([start, end]) => ({ start, end, percent: 0 })),
  ];

  return Array.from({ length: 30 }, (_, i) => {
    const juz = i + 1;
    const { start: juzStart, end: juzEnd } = juzFlatRange(juz);
    let status: JuzStatus = "غير مخصص";
    for (const p of planRanges) {
      const overlaps = p.start <= juzEnd && p.end >= juzStart;
      if (!overlaps) continue;
      const fullyCovered = p.start <= juzStart && p.end >= juzEnd;
      if (fullyCovered && p.percent >= 100) {
        status = "مكتمل";
        break;
      }
      status = "قيد الحفظ";
    }
    const from = fromFlatIndex(juzStart);
    const to = fromFlatIndex(juzEnd);
    return { juz, status, from, to };
  });
}

export function computeJuzSummary(juzRows: ReturnType<typeof computeJuzRows>) {
  const done = juzRows.filter((r) => r.status === "مكتمل").length;
  const inProgress = juzRows.filter((r) => r.status === "قيد الحفظ").length;
  return { done, inProgress, notAssigned: 30 - done - inProgress };
}

/** Each criterion of one evaluation as a 0–100 share of its own max — works
 *  for the legacy fixed rubric and for a plan's custom rubric alike. */
export function criterionPcts(e: EvaluationRecord): { key: string; label: string; pct: number }[] {
  if (e.criteria?.length) {
    return e.criteria
      .filter((c) => c.max > 0)
      .map((c) => ({ key: c.key, label: c.label, pct: (c.value / c.max) * 100 }));
  }
  const s = legacyScoresOf(e);
  return [
    { key: "attendance", label: "حضور", pct: (s.attendance / MAX_SCORES.attendance) * 100 },
    { key: "hifz", label: "حفظ", pct: (s.hifz / MAX_SCORES.hifz) * 100 },
    { key: "tajweed", label: "تجويد", pct: (s.tajweed / MAX_SCORES.tajweed) * 100 },
    { key: "talawah", label: "تلاوة", pct: (s.talawah / MAX_SCORES.talawah) * 100 },
  ];
}

/** One evaluation's total as a 0–100 share of its own rubric's max. */
export function totalPctOf(e: EvaluationRecord): number {
  const max = e.totalMax || TOTAL_MAX;
  return (e.total / max) * 100;
}

/** One legacy criterion (حضور/حفظ/تجويد/تلاوة) as a 0–100 share of the max
 *  that evaluation was graded on; undefined when the rubric has no such key. */
export function legacyPctOf(
  e: EvaluationRecord,
  key: "attendance" | "hifz" | "tajweed" | "talawah",
): number | undefined {
  if (e.criteria?.length) {
    const c = e.criteria.find((x) => x.key === key);
    return c && c.max > 0 ? (c.value / c.max) * 100 : undefined;
  }
  return e.scores ? (e.scores[key] / MAX_SCORES[key]) * 100 : undefined;
}

/** Mean of the defined values, or 0 when there are none. */
export function meanDefined(vals: (number | undefined)[]): number {
  const v = vals.filter((x): x is number => x !== undefined);
  return v.length ? v.reduce((a, b) => a + b, 0) / v.length : 0;
}

/** Average % per criterion label, in first-seen order. */
function averageByLabel(evals: EvaluationRecord[]): Map<string, number> {
  const acc = new Map<string, { sum: number; n: number }>();
  for (const e of evals) {
    for (const c of criterionPcts(e)) {
      const a = acc.get(c.label) ?? { sum: 0, n: 0 };
      a.sum += c.pct;
      a.n += 1;
      acc.set(c.label, a);
    }
  }
  return new Map([...acc].map(([k, a]) => [k, Math.round(a.sum / a.n)]));
}

export function computeRadarData(studentEvals: EvaluationRecord[]) {
  return [...averageByLabel(studentEvals)].map(([skill, value]) => ({ skill, value }));
}

export function computeTrendData(studentEvals: EvaluationRecord[]) {
  return [...studentEvals]
    .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())
    .map((e) => ({
      date: toAr(
        new Date(e.date).toLocaleDateString(AR_LOCALE, { month: "numeric", day: "numeric" }),
      ),
      pct: Math.round(totalPctOf(e)),
    }));
}

// One row per student — averages across every evaluation on record, sourced
// from the same `allEvals` query the aggregate chart uses, so the chart and
// the table never disagree. Every score is a % of its own rubric's max.
export function computeComparisonRows(allEvals: EvaluationRecord[]) {
  const byStudent = new Map<
    string,
    { id: string; name: string; evals: EvaluationRecord[]; present: number; attCount: number }
  >();
  for (const e of allEvals) {
    const id = typeof e.student === "string" ? e.student : (e.student?._id ?? "");
    const name = typeof e.student === "string" ? id : (e.student?.name ?? "طالب محذوف");
    const entry = byStudent.get(id) ?? { id, name, evals: [], present: 0, attCount: 0 };
    entry.evals.push(e);
    if (e.attendanceStatus !== "مستأذن") entry.attCount += 1;
    if (e.attendanceStatus === "حاضر") entry.present += 1;
    byStudent.set(id, entry);
  }
  return Array.from(byStudent.values())
    .map((s) => ({
      id: s.id,
      name: s.name,
      attendancePct: s.attCount ? Math.round((s.present / s.attCount) * 100) : 0,
      byCriterion: averageByLabel(s.evals),
      avgPct: Math.round(s.evals.reduce((n, e) => n + totalPctOf(e), 0) / s.evals.length),
      count: s.evals.length,
    }))
    .sort((a, b) => b.avgPct - a.avgPct);
}

/** Criterion labels across all rows, for the comparison table's columns. */
export function criterionLabels(rows: ReturnType<typeof computeComparisonRows>): string[] {
  const seen = new Set<string>();
  for (const r of rows) for (const k of r.byCriterion.keys()) seen.add(k);
  return [...seen];
}

export function computeOverallStats(
  comparisonRows: ReturnType<typeof computeComparisonRows>,
  allEvals: EvaluationRecord[],
) {
  if (comparisonRows.length === 0) return null;
  const avgPct = comparisonRows.reduce((sum, r) => sum + r.avgPct, 0) / comparisonRows.length;
  const avgAttendance =
    comparisonRows.reduce((sum, r) => sum + r.attendancePct, 0) / comparisonRows.length;
  return {
    studentCount: comparisonRows.length,
    avgPct: Math.round(avgPct),
    avgAttendance: Math.round(avgAttendance),
    top: comparisonRows[0],
    sessionsLogged: allEvals.length,
  };
}
