import { useMemo } from 'react';
import { useQueries } from '@tanstack/react-query';
import { useQuranPlans, openWardQueryOptions, type QuranPlan } from '@/lib/queries/quranPlan';
import { openPlanIdsForReport } from '@/lib/openWard';
import { coveredFlatRanges } from '@/lib/quranRange';
import { computeJuzRows, computeJuzSummary } from '@/lib/studentReport';

/** One student's juz coverage — port of the web's useStudentJuz: the plans that
 *  name the student, plus their track's plans, plus what was recorded on
 *  open-ward plans (حفظ only — مراجعة doesn't add coverage). Same endpoints the
 *  mobile reports panel already calls. */
export function useStudentJuz(studentId: string | undefined, trackId: string | undefined) {
  const { data: studentPlans = [] } = useQuranPlans({ student: studentId ?? '__none__' }, { enabled: !!studentId });
  const { data: trackPlans = [] } = useQuranPlans({ track: trackId ?? '__none__' }, { enabled: !!trackId });

  const plans = useMemo(() => {
    const byId = new Map<string, QuranPlan>();
    for (const p of [...studentPlans, ...trackPlans]) byId.set(p._id, p);
    return [...byId.values()];
  }, [studentPlans, trackPlans]);

  const openWardResults = useQueries({
    queries: (studentId ? openPlanIdsForReport(studentPlans, trackPlans) : [])
      .map((id) => openWardQueryOptions(id, { student: studentId })),
  });
  const openKey = openWardResults.map((r) => r.dataUpdatedAt).join(',');
  const openSpans = useMemo(
    () => coveredFlatRanges(openWardResults.flatMap((r) => r.data ?? []).filter((e) => e.type === 'حفظ')),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [openKey],
  );

  return useMemo(() => {
    const rows = computeJuzRows(plans, openSpans);
    return {
      plans,
      rows,
      summary: computeJuzSummary(rows),
      done: rows.filter((r) => r.status === 'مكتمل').map((r) => r.juz),
      current: rows.filter((r) => r.status === 'قيد الحفظ').map((r) => r.juz),
    };
  }, [plans, openSpans]);
}
