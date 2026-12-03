import { useMemo } from "react";
import { useQueries } from "@tanstack/react-query";
import { useQuranPlans, type QuranPlan } from "../api/quran-plans";
import { openWardQueryOptions } from "../api/open-ward";
import { openPlanIdsForReport } from "./openWard";
import { coveredFlatRanges } from "./quranRange";
import { computeJuzRows, computeJuzSummary } from "./studentReport";

/** One student's juz coverage, from the same data the reports page uses:
 *  the plans that name the student, plus their track's plans, plus what was
 *  recorded on open-ward plans (حفظ only — مراجعة doesn't add coverage). */
export function useStudentJuz(studentId: string | undefined, trackId: string | undefined) {
  const { data: studentPlans = [] } = useQuranPlans({ student: studentId ?? "__none__" });
  const { data: trackPlans = [] } = useQuranPlans({ track: trackId ?? "__none__" });

  const plans = useMemo(() => {
    const byId = new Map<string, QuranPlan>();
    for (const p of [...studentPlans, ...trackPlans]) byId.set(p._id, p);
    return [...byId.values()];
  }, [studentPlans, trackPlans]);

  const openWardResults = useQueries({
    queries: (studentId ? openPlanIdsForReport(studentPlans, trackPlans) : []).map((id) =>
      openWardQueryOptions(id, { student: studentId }),
    ),
  });
  const openSpans = useMemo(
    () =>
      coveredFlatRanges(
        openWardResults.flatMap((r) => r.data ?? []).filter((e) => e.type === "حفظ"),
      ),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [openWardResults.map((r) => r.dataUpdatedAt).join(",")],
  );

  return useMemo(() => {
    const rows = computeJuzRows(plans, openSpans);
    return {
      plans,
      rows,
      summary: computeJuzSummary(rows),
      done: rows.filter((r) => r.status === "مكتمل").map((r) => r.juz),
      current: rows.filter((r) => r.status === "قيد الحفظ").map((r) => r.juz),
    };
  }, [plans, openSpans]);
}
