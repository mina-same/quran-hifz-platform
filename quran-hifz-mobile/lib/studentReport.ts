import type { PlanSegment } from '@/lib/queries/quranPlan';
import type { EvaluationRecord } from '@/lib/queries/evaluations';
import { TOTAL_MAX } from '@/lib/evaluationRubric';
import { toFlatIndex, fromFlatIndex, juzFlatRange } from '@/lib/quranRange';

/* Pure maths shared by the student dashboard, StudentReportPanel and the
   student profile — port of the web's src/quran/lib/studentReport.ts. */

export type JuzStatus = 'مكتمل' | 'قيد الحفظ' | 'غير مخصص';

/** Per-juz' coverage derived client-side from a student's plans. A juz' is
 * covered when ANY segment spans it; each segment carries its own range and
 * progress (حفظ and مراجعة advance independently). Open-ward plans have no
 * segment range — what the student recorded counts instead, as memorised. */
export function computeJuzRows(plans: { segments?: PlanSegment[] }[], openSpans: [number, number][] = []) {
  const ranges = [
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
    let status: JuzStatus = 'غير مخصص';
    for (const p of ranges) {
      if (!(p.start <= juzEnd && p.end >= juzStart)) continue;
      const fullyCovered = p.start <= juzStart && p.end >= juzEnd;
      if (fullyCovered && p.percent >= 100) { status = 'مكتمل'; break; }
      status = 'قيد الحفظ';
    }
    return { juz, status, from: fromFlatIndex(juzStart), to: fromFlatIndex(juzEnd) };
  });
}

export type JuzRow = ReturnType<typeof computeJuzRows>[number];

export function computeJuzSummary(rows: JuzRow[]) {
  const done = rows.filter((r) => r.status === 'مكتمل').length;
  const inProgress = rows.filter((r) => r.status === 'قيد الحفظ').length;
  return { done, inProgress, notAssigned: 30 - done - inProgress };
}

/** One evaluation's total as a 0–100 share of its own rubric's max. */
export function totalPctOf(e: Pick<EvaluationRecord, 'total' | 'totalMax'>): number {
  return (e.total / (e.totalMax || TOTAL_MAX)) * 100;
}
