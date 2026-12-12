import { useMemo } from "react";
import { useQueries } from "@tanstack/react-query";
import { usePortal } from "../../../context/PortalContext";
import { useStudent, useStudentTransfers } from "../../../api/students";
import { useEvaluations } from "../../../api/evaluations";
import { useQuranPlans, type QuranPlan } from "../../../api/quran-plans";
import { get } from "../../../../lib/api";
import { todayKey } from "../../../lib/dailyReport";
import { useTracks } from "../../../api/tracks";
import { useRankings } from "../../../api/rankings";
import { useStudentParent } from "../../../api/admin-parents";
import { openWardQueryOptions } from "../../../api/open-ward";
import { openPlanIdsForReport } from "../../../lib/openWard";
import { coveredFlatRanges } from "../../../lib/quranRange";
import { planCoversStudent } from "../../../components/common/IndividualPlanPanel";
import { computeJuzRows } from "../../../lib/studentReport";
import { summarizeEvaluations } from "./profileStats";
import { countedTrackIds, mergeSpans, trackWindows, windowedClassSpans } from "./trackHistory";

/** Everything the profile page reads — existing hooks only; the server scopes
 * each list to what the signed-in role may see. */
export function useStudentProfileData(id: string | null) {
  const { user } = usePortal();
  const role = user?.role;
  // GET /admin/students/:id/parent and GET /rankings are admin/supervisor only.
  const canAdminRead = role === "admin" || role === "supervisor";
  // GET /students/:id/transfers is staff only.
  const canReadTransfers = canAdminRead || role === "teacher";
  const teacherId = role === "teacher" ? (user?.profileId as string | undefined) : undefined;
  const sid = id ?? undefined;

  const studentQ = useStudent(sid);
  const student = studentQ.data;
  const track = student?.track && typeof student.track === "object" ? student.track : null;
  const trackId = track?._id ?? (typeof student?.track === "string" ? student.track : undefined);

  const { data: transfers = [] } = useStudentTransfers(canReadTransfers ? sid : undefined);
  const moved = transfers.length > 0;
  const windows = useMemo(() => (moved ? trackWindows(trackId, transfers) : []), [moved, trackId, transfers]);
  // Class plans of every track the student was in (same cache keys as useQuranPlans).
  const historyIds = useMemo(() => Array.from(new Set(windows.map((w) => w.trackId))), [windows]);
  const historyPlans = useQueries({
    queries: historyIds.map((tid) => ({
      queryKey: ["quran-plans", "", tid, ""],
      queryFn: () => get<{ data: QuranPlan[] }>(`/quran-plans?track=${tid}`).then((r) => r.data),
    })),
  });
  const historyKey = historyPlans.map((q) => q.dataUpdatedAt).join(",");

  const evalsQ = useEvaluations(sid ? { student: sid } : undefined);
  const { data: studentPlans = [] } = useQuranPlans({ student: sid ?? "__none__" });
  const { data: trackPlans = [] } = useQuranPlans({ track: trackId ?? "__none__" });
  const { data: tracks = [] } = useTracks(undefined, teacherId);
  const { data: parent } = useStudentParent(canAdminRead && sid ? sid : null);
  const { data: rankings } = useRankings("all", canAdminRead && !!trackId, { track: trackId });

  // Plans that actually cover this student, deduped (a track plan shows up in
  // both lists when it also names the student).
  const plans = useMemo(() => {
    const seen = new Set<string>();
    return [...studentPlans, ...trackPlans].filter((p) => {
      if (seen.has(p._id) || !sid || !planCoversStudent(p, sid)) return false;
      seen.add(p._id);
      return true;
    });
  }, [studentPlans, trackPlans, sid]);

  // Same coverage logic as StudentReportPanel: recorded open-ward حفظ spans count.
  const openWardResults = useQueries({
    queries: (sid ? openPlanIdsForReport(studentPlans, trackPlans) : []).map((pid) =>
      openWardQueryOptions(pid, { student: sid }),
    ),
  });
  const openKey = openWardResults.map((r) => r.dataUpdatedAt).join(",");
  const openSpans = useMemo(
    () =>
      coveredFlatRanges(
        openWardResults.flatMap((r) => r.data ?? []).filter((e) => e.type === "حفظ"),
      ),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [openKey],
  );
  // No transfers: the plans as they are. After a transfer, a class plan only
  // counts for the days the student was actually in that track.
  const juzRows = useMemo(() => {
    if (!moved) return computeJuzRows(plans, openSpans);
    const byTrack = new Map(historyIds.map((tid, n) => [tid, historyPlans[n]?.data ?? []]));
    const { done, upcoming } = windowedClassSpans(byTrack, windows, todayKey());
    const ownPlans = plans.filter((p) => p.targetType === "students");
    return computeJuzRows(ownPlans, mergeSpans([...openSpans, ...done]), upcoming);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [moved, plans, openSpans, windows, historyIds, historyKey]);

  const evaluations = useMemo(
    () => [...(evalsQ.data ?? [])].sort((a, b) => a.date.localeCompare(b.date)),
    [evalsQ.data],
  );
  const stats = useMemo(() => summarizeEvaluations(evaluations), [evaluations]);
  // Points that count now (same chain as the rankings) vs. since the beginning.
  const pointsNow = useMemo(() => {
    if (!moved) return stats.points;
    const counted = countedTrackIds(trackId, transfers);
    const sum = evaluations
      .filter((e) => {
        const t = typeof e.track === "object" ? e.track?._id : e.track;
        return !!t && counted.has(t);
      })
      .reduce((n, e) => n + e.total, 0);
    return Math.round(sum * 100) / 100;
  }, [moved, stats.points, trackId, transfers, evaluations]);

  const teacherNames = useMemo(() => {
    const t = tracks.find((x) => x._id === trackId);
    return (t?.teachers ?? [])
      .map((x) => (typeof x === "object" ? x?.name : ""))
      .filter(Boolean)
      .join("، ");
  }, [tracks, trackId]);

  // Rank by points among this halqa's students (all-time period).
  const rank = useMemo(() => {
    if (!rankings || !sid) return null;
    const rows = Object.values(rankings.sections)
      .flatMap((s) => s?.students ?? [])
      .filter((s) => s.trackId === trackId);
    const unique = Array.from(new Map(rows.map((r) => [r.id, r])).values()).sort(
      (a, b) => b.points - a.points,
    );
    const i = unique.findIndex((r) => r.id === sid);
    return i < 0 ? null : { rank: i + 1, of: unique.length };
  }, [rankings, sid, trackId]);

  return {
    student,
    isLoading: studentQ.isLoading,
    isError: studentQ.isError,
    track,
    trackId,
    evaluations,
    evalsLoading: evalsQ.isLoading,
    stats,
    pointsNow,
    plans,
    juzRows,
    teacherNames,
    parent: parent ?? null,
    rank,
    canAdminRead,
  };
}
