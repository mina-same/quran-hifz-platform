import Svg, { Polyline } from 'react-native-svg';
import { type BadgeVariant } from '@/components/ui/Badge';
import { type EvaluationRecord, type EvaluationScores } from '@/lib/queries/evaluations';
import type {  } from '@/lib/queries/tracks';
import type {  } from '@/lib/queries/teachers';
import { evalStudentId, evalStudentName } from '@/lib/queries/evaluations';

/* ── helpers (ported from quran-hifz/src/quran/components/common/ReportsDashboard.tsx) ── */

export function studentIdOf(e: EvaluationRecord): string {
  return evalStudentId(e) ?? '';
}
export function studentNameOf(e: EvaluationRecord): string {
  return evalStudentName(e);
}
export function evalTrackId(e: EvaluationRecord): string {
  return typeof e.track === 'object' ? (e.track?._id ?? '') : (e.track ?? '');
}
export function evalTrackTitle(e: EvaluationRecord): string {
  return typeof e.track === 'object' ? (e.track?.title ?? '') : '';
}
export function round1(n: number): number {
  return Math.round(n * 10) / 10;
}
export function avg(nums: number[]): number {
  return nums.length ? nums.reduce((s, n) => s + n, 0) / nums.length : 0;
}
export function pctOfMax(avgScore: number, max: number): number {
  return Math.max(0, Math.min(100, Math.round((avgScore / max) * 100)));
}
/** Buckets a 0–100 progress metric into 4 ranges for the distribution donut. */
export function bucket(vals: number[]) {
  return {
    high: vals.filter((v) => v >= 90).length,
    mid: vals.filter((v) => v >= 75 && v < 90).length,
    low: vals.filter((v) => v >= 50 && v < 75).length,
    risk: vals.filter((v) => v < 50).length,
  };
}

export const DIM_META: { key: keyof EvaluationScores; label: string }[] = [
  { key: 'attendance', label: 'حضور' },
  { key: 'hifz', label: 'حفظ' },
  { key: 'tajweed', label: 'تجويد' },
  { key: 'talawah', label: 'تلاوة' },
];

/** «طالب واحد / طالبان / 3 طلاب / 11 طالباً» — Arabic counted-noun agreement (web studentsCount). */
export function studentsCount(n: number): string {
  if (n === 1) return 'طالب واحد';
  if (n === 2) return 'طالبان';
  return `${n} ${n >= 3 && n <= 10 ? 'طلاب' : 'طالباً'}`;
}

export function tierOf(v: number): 'ممتاز' | 'جيد' | 'متوسط' | 'ضعيف' {
  if (v >= 90) return 'ممتاز';
  if (v >= 75) return 'جيد';
  if (v >= 50) return 'متوسط';
  return 'ضعيف';
}
export const TIER_TONE: Record<ReturnType<typeof tierOf>, BadgeVariant> = { ممتاز: 'green', جيد: 'blue', متوسط: 'gold', ضعيف: 'red' };

/** Minimal responsive line sparkline drawn with react-native-svg (no charting lib on RN). */
export function Sparkline({ values, height, color }: { values: number[]; height: number; color: string }) {
  if (values.length < 2) return null;
  const w = 100;
  const min = Math.min(...values);
  const max = Math.max(...values);
  const range = max - min || 1;
  const stepX = w / (values.length - 1);
  const points = values.map((v, i) => `${i * stepX},${height - ((v - min) / range) * height}`).join(' ');
  return (
    <Svg width="100%" height={height} viewBox={`0 0 ${w} ${height}`} preserveAspectRatio="none">
      <Polyline points={points} fill="none" stroke={color} strokeWidth={2} />
    </Svg>
  );
}
