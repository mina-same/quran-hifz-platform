import { useMemo, useState } from 'react';
import { type LeaderboardRow } from '@/components/ui/Leaderboard';
import { useStudents, type StudentFilters } from '@/lib/queries/students';
import { useEvaluations, type EvaluationRecord, type EvaluationScores } from '@/lib/queries/evaluations';
import type { Track } from '@/lib/queries/tracks';
import type { Teacher } from '@/lib/queries/teachers';
import { MAX_SCORES, TOTAL_MAX, legacyScoresOf } from '@/lib/evaluationRubric';
import { matchesGenderScope, teacherIdsInScope, type GenderScope } from '@/lib/constants/genderScope';
import {
  studentIdOf,
  studentNameOf,
  evalTrackId,
  evalTrackTitle,
  round1,
  avg,
  pctOfMax,
  bucket,
  DIM_META,
} from './helpers';

export type ReportsInput = {
  baseFilter: StudentFilters;
  tracks: Track[];
  showAdmin: boolean;
  teachers: Teacher[];
  genderScope: GenderScope;
};

/** Scope, cohort aggregates, rubric stats, trends, leaderboards and CSV
 * exports behind the reports dashboard (web ReportsDashboard maths). */
export function useReportsData({ baseFilter, tracks, showAdmin, teachers, genderScope }: ReportsInput) {
  const [scope, setScope] = useState('');

  /* ── scope ─────────────────────────────────────────────────────────── */
  const scopedFilter: StudentFilters = useMemo(() => {
    if (scope === '') return baseFilter;
    if (scope.startsWith('track:')) return { track: scope.slice(6) };
    return baseFilter;
  }, [scope, baseFilter]);

  // Tracks under a masjid outside the active gender scope — every list/stat
  // below is scoped through this, the same join key admin/teachers.tsx uses.
  const scopedTracks = useMemo(
    () => tracks.filter((t) => matchesGenderScope(t.masjid, genderScope)),
    [tracks, genderScope],
  );
  const scopedTrackIds = useMemo(() => new Set(scopedTracks.map((t) => t._id)), [scopedTracks]);
  const scopedTeacherIds = useMemo(() => teacherIdsInScope(tracks, genderScope), [tracks, genderScope]);

  // Halqas grouped under their masjid for the scope picker (web scopeGroups);
  // the masjid suffix in a halqa's title («الإتقان أ - جامع النور») is dropped inside its group.
  const scopeGroups = useMemo(() => {
    const groups = new Map<string, { label: string; tracks: { value: string; label: string }[] }>();
    for (const t of scopedTracks) {
      const mj = typeof t.masjid === 'object' ? t.masjid : null;
      const name = mj?.name ?? 'حلقات أخرى';
      const label = mj?.gender && genderScope === 'all' ? `${name} — ${mj.gender === 'female' ? 'بنات' : 'بنين'}` : name;
      const short = mj?.name ? t.title.replace(new RegExp(`\\s*-\\s*${mj.name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s*$`), '') : t.title;
      if (!groups.has(label)) groups.set(label, { label, tracks: [] });
      groups.get(label)!.tracks.push({ value: `track:${t._id}`, label: short || t.title });
    }
    return [...groups.values()].sort((a, b) => a.label.localeCompare(b.label, 'ar'));
  }, [scopedTracks, genderScope]);

  const { data: rawStudents = [], isLoading: studentsLoading } = useStudents(scopedFilter);
  const { data: rawEvaluations = [], isLoading: evalLoading } = useEvaluations(scopedFilter);
  const students = useMemo(
    () => rawStudents.filter((s) => matchesGenderScope(typeof s.track === 'string' ? undefined : s.track.masjid, genderScope)),
    [rawStudents, genderScope],
  );
  // Excused (مستأذن) sessions score 0 like absent ones — they stay in every
  // average, so a student's percentage is never taken over fewer days.
  const evaluations = useMemo(() => {
    if (genderScope === 'all') return rawEvaluations;
    return rawEvaluations.filter((e) => {
      const id = evalTrackId(e);
      return !id || scopedTrackIds.has(id);
    });
  }, [rawEvaluations, genderScope, scopedTrackIds]);
  const loading = studentsLoading || evalLoading;

  /* ── cohort overview (attendance/progress — independent of evaluations) ── */
  const m = useMemo(() => {
    const n = students.length;
    const avgAtt = n ? Math.round(avg(students.map((s) => s.attendancePct ?? 0))) : 0;
    const avgProg = n ? Math.round(avg(students.map((s) => s.progressPct ?? 0))) : 0;
    // Needs follow-up: ≥ 3 evaluated days in scope and either absent > 25% of
    // them or averaging < 5/10 on the days present. (Student.progressPct is not
    // maintained — it is 0 for everyone — so it can't drive this; web parity.)
    const per = new Map<string, { days: number; absent: number; score: number; max: number }>();
    for (const e of evaluations) {
      if (e.attendanceStatus === 'مستأذن') continue; // excused is not an absence
      const id = studentIdOf(e);
      const a = per.get(id) ?? { days: 0, absent: 0, score: 0, max: 0 };
      a.days += 1;
      if (e.attendanceStatus === 'غائب') a.absent += 1;
      else { a.score += e.total; a.max += e.totalMax ?? 10; }
      per.set(id, a);
    }
    const atRisk = students.filter((st) => {
      const a = per.get(st._id);
      if (!a || a.days < 3) return false;
      return a.absent / a.days > 0.25 || (a.max > 0 && a.score / a.max < 0.5);
    });
    return { n, avgAtt, avgProg, atRisk };
  }, [students, evaluations]);
  const progBuckets = useMemo(() => bucket(students.map((s) => s.progressPct ?? 0)), [students]);

  /* ── evaluation rubric aggregate ──────────────────────────────────── */
  const evalStats = useMemo(() => {
    if (evaluations.length === 0) return null;
    const sums: EvaluationScores & { total: number } = { attendance: 0, hifz: 0, tajweed: 0, talawah: 0, total: 0 };
    for (const e of evaluations) {
      sums.attendance += legacyScoresOf(e).attendance;
      sums.hifz += legacyScoresOf(e).hifz;
      sums.tajweed += legacyScoresOf(e).tajweed;
      sums.talawah += legacyScoresOf(e).talawah;
      sums.total += e.total;
    }
    const n = evaluations.length;
    const dims = DIM_META.map((d) => ({
      key: d.key,
      label: d.label,
      avgRaw: round1(sums[d.key] / n),
      pctVal: pctOfMax(sums[d.key] / n, MAX_SCORES[d.key]),
    }));
    const weakest = [...dims].sort((a, b) => a.pctVal - b.pctVal)[0];
    return { dims, avgTotal: round1(sums.total / n), avgTotalPct: pctOfMax(sums.total / n, TOTAL_MAX), sessions: n, weakest };
  }, [evaluations]);

  /* ── cohort-wide trend: avg total score per evaluation date ─────────── */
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
      .map(([date, v]) => {
        const d = new Date(date);
        return { label: `${d.getUTCMonth() + 1}/${d.getUTCDate()}`, avg: round1(v.sum / v.count) };
      });
  }, [evaluations]);

  /* ── half-over-half delta (recent sessions vs earlier ones) per dimension + total.
     Requires ≥8 samples total (so each half has ≥4) — a 3-vs-3 split on thin
     data can swing wildly and read as a false trend. See cerebrum 2026-07-04. ── */
  const halfSplit = useMemo(() => {
    if (evaluations.length < 8) return null;
    const sorted = [...evaluations].sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
    const half = Math.floor(sorted.length / 2);
    const first = sorted.slice(0, half);
    const second = sorted.slice(half);
    const deltaOf = (pick: (e: EvaluationRecord) => number) => round1(avg(second.map(pick)) - avg(first.map(pick)));
    return {
      total: deltaOf((e) => e.total),
      attendance: deltaOf((e) => legacyScoresOf(e).attendance),
      hifz: deltaOf((e) => legacyScoresOf(e).hifz),
      tajweed: deltaOf((e) => legacyScoresOf(e).tajweed),
      talawah: deltaOf((e) => legacyScoresOf(e).talawah),
    };
  }, [evaluations]);
  const totalDelta = halfSplit?.total ?? null;

  /* ── track comparison (only meaningful with >1 track in scope) ───────── */
  const trackEvalStats = useMemo(() => {
    const map = new Map<string, { name: string; sums: EvaluationScores & { total: number }; count: number }>();
    for (const e of evaluations) {
      const id = evalTrackId(e);
      if (!id) continue;
      const name = evalTrackTitle(e) || scopedTracks.find((t) => t._id === id)?.title || '—';
      const entry = map.get(id) ?? { name, sums: { attendance: 0, hifz: 0, tajweed: 0, talawah: 0, total: 0 }, count: 0 };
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

  /* ── per-student evaluation leaderboards ─────────────────────────────── */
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
    return Array.from(map.entries()).map(([id, e]) => ({ id, name: e.name, avgTotal: round1(e.sum / e.count), count: e.count }));
  }, [evaluations]);

  const evalTop: LeaderboardRow[] = useMemo(
    () =>
      [...studentEvalStats]
        .sort((a, b) => b.avgTotal - a.avgTotal)
        .slice(0, 8)
        .map((s) => ({ id: s.id, name: s.name, value: s.avgTotal, max: TOTAL_MAX, display: `${s.avgTotal}/${TOTAL_MAX}`, sub: `${s.count} جلسة تقييم` })),
    [studentEvalStats],
  );
  const evalWatch: LeaderboardRow[] = useMemo(
    () =>
      [...studentEvalStats]
        .filter((s) => s.avgTotal < 6)
        .sort((a, b) => a.avgTotal - b.avgTotal)
        .slice(0, 8)
        .map((s) => ({ id: s.id, name: s.name, value: s.avgTotal, max: TOTAL_MAX, display: `${s.avgTotal}/${TOTAL_MAX}`, sub: `${s.count} جلسة تقييم · تقييم منخفض` })),
    [studentEvalStats],
  );

  /* ── admin-only teacher workload ──────────────────────────────────────── */
  const teacherRows = useMemo(
    () =>
      (teachers ?? [])
        .filter((t) => genderScope === 'all' || scopedTeacherIds.has(t._id))
        .slice()
        .sort((a, b) => (b.studentCount ?? 0) - (a.studentCount ?? 0))
        .slice(0, 10)
        .map((t) => ({ id: t._id, name: t.name, count: t.studentCount ?? 0 })),
    [teachers, genderScope, scopedTeacherIds],
  );

  const noStudentsMsg = scope
    ? 'لا يوجد طلاب في هذا النطاق بعد'
    : showAdmin
      ? 'لا يوجد طلاب مسجلون بعد — أضف طلابًا لعرض التقارير'
      : 'لا يوجد طلاب في مساراتك بعد';



  const selectedTrackForTitle = scopedTracks.find((t) => `track:${t._id}` === scope);
  const aggregateTitle = selectedTrackForTitle
    ? `مقارنة طلاب ${selectedTrackForTitle.title}`
    : showAdmin
      ? 'متوسط الدرجات لكل طلاب المدرسة'
      : 'متوسط الدرجات لطلابك';

  const maxTeacherCount = teacherRows.reduce((mx, r) => Math.max(mx, r.count), 0) || 1;

  return {
    scope, setScope, scopedFilter, scopeGroups, students, evaluations, loading, m, progBuckets, evalStats, trendData,
    halfSplit, totalDelta, trackEvalStats, evalTop, evalWatch, teacherRows, maxTeacherCount, noStudentsMsg,
    aggregateTitle,
  };
}

export type ReportsData = ReturnType<typeof useReportsData>;
