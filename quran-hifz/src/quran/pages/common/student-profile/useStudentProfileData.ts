import { useMemo } from "react";
import { useQueries } from "@tanstack/react-query";
import { usePortal } from "../../../context/PortalContext";
import { useStudent } from "../../../api/students";
import { useEvaluations } from "../../../api/evaluations";
import { useQuranPlans } from "../../../api/quran-plans";
import { useTracks } from "../../../api/tracks";
import { useRankings } from "../../../api/rankings";
import { useStudentParent } from "../../../api/admin-parents";
import { openWardQueryOptions } from "../../../api/open-ward";
import { openPlanIdsForReport } from "../../../lib/openWard";
import { coveredFlatRanges } from "../../../lib/quranRange";
import { planCoversStudent } from "../../../components/common/IndividualPlanPanel";
import { computeJuzRows } from "../../../components/common/StudentReportPanel";
import { summarizeEvaluations } from "./profileStats";

/** Everything the profile page reads — existing hooks only; the server scopes
 * each list to what the signed-in role may see. */
export function useStudentProfileData(id: string | null) {
  const { user } = usePortal();
  const role = user?.role;
  // GET /admin/students/:id/parent and GET /rankings are admin/supervisor only.
  const canAdminRead = role === "admin" || role === "supervisor";
  const teacherId = role === "teacher" ? (user?.profileId as string | undefined) : undefined;
  const sid = id ?? undefined;

  const studentQ = useStudent(sid);
  const student = studentQ.data;
  const track = student?.track && typeof student.track === "object" ? student.track : null;
  const trackId = track?._id ?? (typeof student?.track === "string" ? student.track : undefined);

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
  const juzRows = useMemo(() => computeJuzRows(plans, openSpans), [plans, openSpans]);

  const evaluations = useMemo(
    () => [...(evalsQ.data ?? [])].sort((a, b) => a.date.localeCompare(b.date)),
    [evalsQ.data],
  );
  const stats = useMemo(() => summarizeEvaluations(evaluations), [evaluations]);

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
    plans,
    juzRows,
    teacherNames,
    parent: parent ?? null,
    rank,
    canAdminRead,
  };
}
