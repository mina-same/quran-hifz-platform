import { useMemo, useState, type ReactNode } from "react";
import { toAr, pct, AR_LOCALE } from "../../../../lib/format";
import { useStudents, type StudentFilters } from "../../../api/students";
import { useEvaluations, type EvaluationRecord } from "../../../api/evaluations";
import { matchesGenderScope, teacherIdsInScope, type GenderScope } from "../../../lib/genderScope";
import { MAX_SCORES, TOTAL_MAX, legacyScoresOf } from "../../../lib/evaluationRubric";
import type { Teacher } from "../../../api/teachers";
import type { Track } from "../../../api/tracks";
import type { LeaderRow } from "../Leaderboard";
import { useTableControls } from "../../../lib/useTableControls";
import { useReportExports } from "./useReportExports";
import {
  studentsCount,
  studentIdOf,
  studentNameOf,
  evalTrackId,
  evalTrackName,
  round1,
  avg,
  bucket,
  DIM_META,
  pctOfMax,
} from "./helpers";

export type Insight = {
  key: string;
  tone: "warning" | "success" | "danger" | "info";
  icon: string;
  text: ReactNode;
};

/** Data, derived stats, exports and PDF state behind ReportsDashboard. */
export function useReportsDashboardData({
  baseFilter,
  tracks,
  teachers,
  showAdmin,
  genderScope,
}: {
  baseFilter: StudentFilters;
  tracks: Track[];
  teachers?: Teacher[];
  showAdmin: boolean;
  genderScope: GenderScope;
}) {
  const [scope, setScope] = useState("");
  const scopedFilter: StudentFilters = useMemo(() => {
    if (scope === "") return baseFilter;
    if (scope.startsWith("track:")) return { track: scope.slice(6) };
    return baseFilter;
  }, [scope, baseFilter]);

  // Tracks under a masjid outside the active gender scope — every list/stat
  // below is scoped through this, the same join key AdminTeachers uses.
  const scopedTracks = useMemo(
    () => tracks.filter((t) => matchesGenderScope(t.masjid, genderScope)),
    [tracks, genderScope],
  );
  const scopedTrackIds = useMemo(() => new Set(scopedTracks.map((t) => t._id)), [scopedTracks]);
  const scopedTeacherIds = useMemo(
    () => teacherIdsInScope(tracks, genderScope),
    [tracks, genderScope],
  );

  const { data: rawStudents = [], isLoading } = useStudents(scopedFilter);
  const { data: rawEvaluations = [] } = useEvaluations(scopedFilter);
  const students = useMemo(
    () =>
      rawStudents.filter((s) =>
        matchesGenderScope(typeof s.track === "string" ? undefined : s.track.masjid, genderScope),
      ),
    [rawStudents, genderScope],
  );
  // Excused (مستأذن) sessions score 0 like absent ones — they stay in every
  // average, so a student's percentage is never taken over fewer days.
  const evaluations = useMemo(() => {
    if (genderScope === "all") return rawEvaluations;
    return rawEvaluations.filter((e) => {
      const id = evalTrackId(e);
      return !id || scopedTrackIds.has(id);
    });
  }, [rawEvaluations, genderScope, scopedTrackIds]);

  /* ── cohort overview (attendance/progress, still useful independent of evaluations) ── */
  const m = useMemo(() => {
    const n = students.length;
    const avgAtt = n ? Math.round(avg(students.map((s) => s.attendancePct ?? 0))) : 0;
    const avgProg = n ? Math.round(avg(students.map((s) => s.progressPct ?? 0))) : 0;
    // Needs follow-up: ≥ 3 evaluated days in scope and either absent > 25% of
    // them or averaging < 5/10 on the days present. (Student.progressPct is not
    // maintained — it is 0 for everyone — so it can't drive this.)
    const per = new Map<string, { days: number; absent: number; score: number; max: number }>();
    for (const e of evaluations) {
      if (e.attendanceStatus === "مستأذن") continue; // excused is not an absence
      const id = studentIdOf(e);
      const a = per.get(id) ?? { days: 0, absent: 0, score: 0, max: 0 };
      a.days += 1;
      if (e.attendanceStatus === "غائب") a.absent += 1;
      else {
        a.score += e.total;
        a.max += e.totalMax ?? 10;
      }
      per.set(id, a);
    }
    const atRisk = students.filter((s) => {
      const a = per.get(s._id);
      if (!a || a.days < 3) return false;
      return a.absent / a.days > 0.25 || (a.max > 0 && a.score / a.max < 0.5);
    });
    return { n, avgAtt, avgProg, atRisk };
  }, [students, evaluations]);
  const progBuckets = useMemo(() => bucket(students.map((s) => s.progressPct)), [students]);

  /* ── evaluation rubric aggregate (the new centerpiece) ── */
  const evalStats = useMemo(() => {
    if (evaluations.length === 0) return null;
    const sums = { attendance: 0, hifz: 0, tajweed: 0, talawah: 0, total: 0 };
    for (const e of evaluations) {
      sums.attendance += legacyScoresOf(e).attendance;
      sums.hifz += legacyScoresOf(e).hifz;
      sums.tajweed += legacyScoresOf(e).tajweed;
      sums.talawah += legacyScoresOf(e).talawah;
      sums.total += e.total;
    }
    const n = evaluations.length;
    const dims = DIM_META.map((d) => ({
      ...d,
      pctVal: pctOfMax(sums[d.key] / n, MAX_SCORES[d.key]),
    }));
    const weakest = [...dims].sort((a, b) => a.pctVal - b.pctVal)[0];
    return {
      dims,
      avgTotal: round1(sums.total / n),
      avgTotalPct: pctOfMax(sums.total / n, TOTAL_MAX),
      sessions: n,
      weakest,
    };
  }, [evaluations]);

  /* ── trend: cohort avg total score per evaluation date (for the trend chart + hero sparkline) ── */
  const trendData = useMemo(() => {
    const byDate = new Map<string, { sum: number; count: number }>();
    for (const e of evaluations) {
      const key = e.date.slice(0, 10);
      const entry = byDate.get(key) ?? { sum: 0, count: 0 };
      entry.sum += e.total;
      entry.count += 1;
      byDate.set(key, entry);
    }
    return Array.from(byDate.entries())
      .sort((a, b) => a[0].localeCompare(b[0]))
      .map(([date, v]) => ({
        date: toAr(
          new Date(date).toLocaleDateString(AR_LOCALE, { month: "numeric", day: "numeric" }),
        ),
        avg: round1(v.sum / v.count),
      }));
  }, [evaluations]);

  /* ── half-over-half delta (recent sessions vs earlier ones) per dimension + total,
     used for the hero trend chip and the small up/down arrows on the metric tiles ── */
  const halfSplit = useMemo(() => {
    // Require enough samples per half (≥4 each) that a delta reflects a real
    // shift rather than noise from 2-3 sparse records — a 3-vs-3 split on
    // thin data can swing by several points and read as a false alarm.
    if (evaluations.length < 8) return null;
    const sorted = [...evaluations].sort(
      (a, b) => new Date(a.date).getTime() - new Date(b.date).getTime(),
    );
    const half = Math.floor(sorted.length / 2);
    const first = sorted.slice(0, half);
    const second = sorted.slice(half);
    const deltaOf = (pick: (e: EvaluationRecord) => number) =>
      avg(second.map(pick)) - avg(first.map(pick));
    return {
      total: round1(deltaOf((e) => e.total)),
      attendance: round1(deltaOf((e) => legacyScoresOf(e).attendance)),
      hifz: round1(deltaOf((e) => legacyScoresOf(e).hifz)),
      tajweed: round1(deltaOf((e) => legacyScoresOf(e).tajweed)),
      talawah: round1(deltaOf((e) => legacyScoresOf(e).talawah)),
    };
  }, [evaluations]);

  /* ── track comparison (only meaningful when more than one track is in scope) ── */
  const trackEvalStats = useMemo(() => {
    const map = new Map<
      string,
      {
        name: string;
        sums: { attendance: number; hifz: number; tajweed: number; talawah: number; total: number };
        count: number;
      }
    >();
    for (const e of evaluations) {
      const id = evalTrackId(e);
      if (!id) continue;
      const name = evalTrackName(e) || scopedTracks.find((t) => t._id === id)?.title || "—";
      const entry = map.get(id) ?? {
        name,
        sums: { attendance: 0, hifz: 0, tajweed: 0, talawah: 0, total: 0 },
        count: 0,
      };
      entry.sums.attendance += legacyScoresOf(e).attendance;
      entry.sums.hifz += legacyScoresOf(e).hifz;
      entry.sums.tajweed += legacyScoresOf(e).tajweed;
      entry.sums.talawah += legacyScoresOf(e).talawah;
      entry.sums.total += e.total;
      entry.count += 1;
      map.set(id, entry);
    }
    return Array.from(map.values())
      .map((e) => ({
        name: e.name,
        avgTotal: round1(e.sums.total / e.count),
        avgAttendance: pctOfMax(e.sums.attendance / e.count, MAX_SCORES.attendance),
        avgHifz: pctOfMax(e.sums.hifz / e.count, MAX_SCORES.hifz),
        avgTajweed: pctOfMax(e.sums.tajweed / e.count, MAX_SCORES.tajweed),
        avgTalawah: pctOfMax(e.sums.talawah / e.count, MAX_SCORES.talawah),
        count: e.count,
      }))
      .sort((a, b) => b.avgTotal - a.avgTotal);
  }, [evaluations, scopedTracks]);
  // On-screen only (search/sort/paging) — exportTrackEval keeps using the full trackEvalStats.
  const trackT = useTableControls(trackEvalStats, {
    search: (h) => [h.name],
    sorters: {
      name: (h) => h.name,
      attendance: (h) => h.avgAttendance,
      hifz: (h) => h.avgHifz,
      tajweed: (h) => h.avgTajweed,
      talawah: (h) => h.avgTalawah,
      total: (h) => h.avgTotal,
      count: (h) => h.count,
    },
    pageSize: 10,
  });

  /* ── per-student evaluation leaderboard (honor board top-3 + needs-attention) ── */
  const studentEvalStats = useMemo(() => {
    const map = new Map<string, { name: string; sum: number; count: number }>();
    for (const e of evaluations) {
      const id = studentIdOf(e);
      const name = studentNameOf(e);
      const entry = map.get(id) ?? { name, sum: 0, count: 0 };
      entry.sum += e.total;
      entry.count += 1;
      map.set(id, entry);
    }
    return Array.from(map.entries()).map(([id, e]) => ({
      id,
      name: e.name,
      avgTotal: round1(e.sum / e.count),
      count: e.count,
    }));
  }, [evaluations]);

  const evalTop: LeaderRow[] = useMemo(
    () =>
      [...studentEvalStats]
        .sort((a, b) => b.avgTotal - a.avgTotal)
        .slice(0, 8)
        .map((s) => ({
          id: s.id,
          name: s.name,
          subtitle: `${toAr(s.count)} جلسة تقييم`,
          meter: pctOfMax(s.avgTotal, TOTAL_MAX),
          display: `${toAr(s.avgTotal)}/${toAr(10)}`,
        })),
    [studentEvalStats],
  );
  const evalWatch: LeaderRow[] = useMemo(
    () =>
      [...studentEvalStats]
        .filter((s) => s.avgTotal < 6)
        .sort((a, b) => a.avgTotal - b.avgTotal)
        .slice(0, 8)
        .map((s) => ({
          id: s.id,
          name: s.name,
          subtitle: `${toAr(s.count)} جلسة تقييم`,
          meter: pctOfMax(s.avgTotal, TOTAL_MAX),
          display: `${toAr(s.avgTotal)}/${toAr(10)}`,
          reason: { tone: "red" as const, text: "تقييم منخفض" },
        })),
    [studentEvalStats],
  );

  /* ── auto insights ──────────────────────────────────────────────────── */
  const insights: Insight[] = [];
  if (!isLoading) {
    if (evalStats && evalStats.weakest.pctVal < 70) {
      insights.push({
        key: "weak",
        tone: "warning",
        icon: "ti-focus-2",
        text: (
          <>
            «<b>{evalStats.weakest.label}</b>» أضعف معايير التقييم — متوسطه{" "}
            <b>{pct(evalStats.weakest.pctVal)}</b>، يُنصح بالتركيز عليه في الحلقات القادمة
          </>
        ),
      });
    }
    if (halfSplit && halfSplit.total >= 0.3) {
      insights.push({
        key: "trend-up",
        tone: "success",
        icon: "ti-trending-up",
        text: <>متوسط التقييم في تحسّن مستمر خلال آخر الجلسات</>,
      });
    } else if (halfSplit && halfSplit.total <= -0.3) {
      insights.push({
        key: "trend-down",
        tone: "danger",
        icon: "ti-trending-down",
        text: <>متوسط التقييم في تراجع خلال آخر الجلسات — يستحق المتابعة</>,
      });
    }
    if (scope === "" && trackEvalStats.length > 1) {
      insights.push({
        key: "top-track",
        tone: "info",
        icon: "ti-trophy",
        text: (
          <>
            حلقة «<b>{trackEvalStats[0].name}</b>» تتصدّر التقييم بمتوسط{" "}
            <b>
              {toAr(trackEvalStats[0].avgTotal)}/{toAr(10)}
            </b>
          </>
        ),
      });
    }
    if (m.atRisk.length > 0) {
      insights.push({
        key: "risk",
        tone: "danger",
        icon: "ti-user-exclamation",
        text: (
          <>
            <b>{studentsCount(m.atRisk.length)}</b> {m.atRisk.length === 1 ? "يحتاج" : "يحتاجون"}{" "}
            متابعة — غياب أكثر من ٢٥٪ أو متوسط دون ٥ من ١٠
          </>
        ),
      });
    }
  }

  /* ── admin-only teacher workload (kept — org-wide, unrelated to evaluation focus) ── */
  const teacherRows = useMemo(
    () =>
      (teachers ?? [])
        .filter((t) => genderScope === "all" || scopedTeacherIds.has(t._id))
        .slice()
        .sort((a, b) => (b.studentCount ?? 0) - (a.studentCount ?? 0))
        .slice(0, 10)
        .map((t) => ({ name: t.name, count: t.studentCount ?? 0 })),
    [teachers, genderScope, scopedTeacherIds],
  );
  const maxTeacherCount = useMemo(
    () => teacherRows.reduce((mx, r) => Math.max(mx, r.count), 0) || 1,
    [teacherRows],
  );

  const {
    exportOpen,
    setExportOpen,
    pdfPeriod,
    setPdfPeriod,
    pdfTarget,
    setPdfTarget,
    pdfRef,
    rankingsQuery,
    rankings,
    pdfSections,
    exportItems,
  } = useReportExports({ evaluations, trackEvalStats, m, showAdmin });

  return {
    scope,
    setScope,
    scopedFilter,
    scopedTracks,
    isLoading,
    students,
    m,
    progBuckets,
    evalStats,
    trendData,
    halfSplit,
    trackEvalStats,
    trackT,
    evalTop,
    evalWatch,
    insights,
    teacherRows,
    maxTeacherCount,
    exportOpen,
    setExportOpen,
    pdfPeriod,
    setPdfPeriod,
    pdfTarget,
    setPdfTarget,
    pdfRef,
    rankingsQuery,
    rankings,
    pdfSections,
    exportItems,
  };
}
