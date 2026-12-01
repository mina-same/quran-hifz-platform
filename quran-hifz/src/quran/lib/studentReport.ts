import type { PlanSegment } from "../api/quran-plans";
import type { EvaluationRecord } from "../api/evaluations";
import { MAX_SCORES, legacyScoresOf } from "./evaluationRubric";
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

export function computeRadarData(studentEvals: EvaluationRecord[]) {
  if (studentEvals.length === 0) return [];
  const sums = { attendance: 0, hifz: 0, tajweed: 0, talawah: 0 };
  for (const e of studentEvals) {
    sums.attendance += legacyScoresOf(e).attendance;
    sums.hifz += legacyScoresOf(e).hifz;
    sums.tajweed += legacyScoresOf(e).tajweed;
    sums.talawah += legacyScoresOf(e).talawah;
  }
  const n = studentEvals.length;
  return [
    { category: "حضور", value: Math.round((sums.attendance / n / MAX_SCORES.attendance) * 100) },
    { category: "حفظ", value: Math.round((sums.hifz / n / MAX_SCORES.hifz) * 100) },
    { category: "تجويد", value: Math.round((sums.tajweed / n / MAX_SCORES.tajweed) * 100) },
    { category: "تلاوة", value: Math.round((sums.talawah / n / MAX_SCORES.talawah) * 100) },
  ];
}

export function computeTrendData(studentEvals: EvaluationRecord[]) {
  return [...studentEvals]
    .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())
    .map((e) => ({
      date: toAr(
        new Date(e.date).toLocaleDateString(AR_LOCALE, { month: "numeric", day: "numeric" }),
      ),
      total: e.total,
    }));
}

// One row per student — averages across every evaluation on record, sourced
// from the same `allEvals` query the aggregate chart uses, so the chart and
// the table never disagree.
export function computeComparisonRows(allEvals: EvaluationRecord[]) {
  const byStudent = new Map<
    string,
    {
      name: string;
      sums: { attendance: number; hifz: number; tajweed: number; talawah: number; total: number };
      count: number;
      present: number;
      /** Sessions that count for attendance % (excused left out). */
      attCount: number;
    }
  >();
  for (const e of allEvals) {
    const id = typeof e.student === "string" ? e.student : (e.student?._id ?? "");
    const name = typeof e.student === "string" ? id : (e.student?.name ?? "طالب محذوف");
    const entry = byStudent.get(id) ?? {
      name,
      sums: { attendance: 0, hifz: 0, tajweed: 0, talawah: 0, total: 0 },
      count: 0,
      present: 0,
      attCount: 0,
    };
    entry.sums.attendance += legacyScoresOf(e).attendance;
    entry.sums.hifz += legacyScoresOf(e).hifz;
    entry.sums.tajweed += legacyScoresOf(e).tajweed;
    entry.sums.talawah += legacyScoresOf(e).talawah;
    entry.sums.total += e.total;
    entry.count += 1;
    if (e.attendanceStatus !== "مستأذن") entry.attCount += 1;
    if (e.attendanceStatus === "حاضر") entry.present += 1;
    byStudent.set(id, entry);
  }
  return Array.from(byStudent.values())
    .map((s) => ({
      name: s.name,
      attendancePct: s.attCount ? Math.round((s.present / s.attCount) * 100) : 0,
      avgHifz: Math.round((s.sums.hifz / s.count) * 10) / 10,
      avgTajweed: Math.round((s.sums.tajweed / s.count) * 10) / 10,
      avgTalawah: Math.round((s.sums.talawah / s.count) * 10) / 10,
      avgTotal: Math.round((s.sums.total / s.count) * 10) / 10,
      count: s.count,
    }))
    .sort((a, b) => b.avgTotal - a.avgTotal);
}

export function computeOverallStats(
  comparisonRows: ReturnType<typeof computeComparisonRows>,
  allEvals: EvaluationRecord[],
) {
  if (comparisonRows.length === 0) return null;
  const avgTotal = comparisonRows.reduce((sum, r) => sum + r.avgTotal, 0) / comparisonRows.length;
  const avgAttendance =
    comparisonRows.reduce((sum, r) => sum + r.attendancePct, 0) / comparisonRows.length;
  return {
    studentCount: comparisonRows.length,
    avgTotal: Math.round(avgTotal * 10) / 10,
    avgAttendance: Math.round(avgAttendance),
    top: comparisonRows[0],
    sessionsLogged: allEvals.length,
  };
}
