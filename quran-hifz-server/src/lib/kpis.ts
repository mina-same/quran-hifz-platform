/**
 * «مؤشرات الأداء» computed from real records (they used to be hand-typed seed
 * rows nobody updated). Pure — the controller sums one period's records in
 * the database (kpi.controller.ts) and passes the totals.
 */

/** `info`: a plain count with no target (e.g. struggling marks). */
export type KpiStatus = 'achieved' | 'near' | 'below' | 'nodata' | 'info';
export type KpiRow = {
  _id: string;
  key: string;
  indicator: string;
  /** How the value is computed — shown under the indicator. */
  hint: string;
  value: number | null;
  target: string;
  actual: string;
  status: KpiStatus;
  /** 0–100: how far the value is toward its target (inverted when lower is better). */
  progress: number;
  /** Legacy field kept for older screens. */
  rating: 'ممتاز' | 'جيد' | 'مقبول' | 'ضعيف';
};

/** One student's evaluations in the period (excused days not counted in days/absent/presentDays/score/max). */
export type KpiStudent = {
  days: number; absent: number; presentDays: number;
  /** Sums over non-absent, non-excused days (total, totalMax || 10). */
  score: number; max: number;
  /** Sums over حاضر days only — for the average daily grade. */
  presentScore: number; presentMax: number;
};

const AR = '٠١٢٣٤٥٦٧٨٩';
const ar = (n: number) => String(n).replace(/\d/g, (d) => AR[Number(d)]).replace('.', '٫');
const round1 = (n: number) => Math.round(n * 10) / 10;

function row(
  key: string, indicator: string, hint: string, value: number | null,
  target: number, unit: '%' | '/10', lowerIsBetter = false,
): KpiRow {
  const fmt = (n: number) => (unit === '%' ? `${ar(n)}٪` : `${ar(n)}/١٠`);
  let status: KpiStatus = 'nodata';
  let progress = 0;
  if (value !== null) {
    if (lowerIsBetter) {
      status = value <= target ? 'achieved' : value <= target * 1.5 ? 'near' : 'below';
      progress = value === 0 ? 100 : Math.min(100, Math.round((target / value) * 100));
    } else {
      status = value >= target ? 'achieved' : value >= target * 0.9 ? 'near' : 'below';
      progress = target === 0 ? 100 : Math.min(100, Math.round((value / target) * 100));
    }
  }
  const rating = status === 'achieved' ? 'ممتاز' : status === 'near' ? 'مقبول' : status === 'below' ? 'ضعيف' : 'جيد';
  return {
    _id: key, key, indicator, hint, value,
    target: `${lowerIsBetter ? '≤ ' : ''}${fmt(target)}`,
    actual: value === null ? '—' : fmt(value),
    status, progress, rating,
  };
}

export function computeKpis(input: {
  students: KpiStudent[];
  /** Non-excused attendance sessions, and how many of them were حاضر. */
  attendance: { counted: number; present: number };
  /** "trackId|YYYY-MM-DD" for every daily report sent in the period. */
  /** Struggling lines teachers wrote in daily reports during the period. */
  strugglingMarks: number;
}): KpiRow[] {
  const { students, attendance, strugglingMarks } = input;

  // 1. Attendance (excused days count neither way).
  const attendancePct = attendance.counted
    ? Math.round((attendance.present / attendance.counted) * 100) : null;

  // 2. Average daily grade over present days.
  const maxSum = students.reduce((n, s) => n + s.presentMax, 0);
  const avgEval = maxSum ? round1((students.reduce((n, s) => n + s.presentScore, 0) / maxSum) * 10) : null;

  // 3–4. Per student — only those with at least one non-excused day.
  const rows = students.filter((s) => s.days > 0);
  // Excellent: any student present in the chosen period averaging 9/10+ (no minimum days).
  const eligibleEx = rows.filter((a) => a.presentDays > 0);
  const excellentPct = eligibleEx.length
    ? Math.round((eligibleEx.filter((a) => a.score / a.max >= 0.9).length / eligibleEx.length) * 100) : null;
  // Absence: students absent on more than 25% of their (non-excused) days.
  const absentPct = rows.length
    ? Math.round((rows.filter((a) => a.absent / a.days > 0.25).length / rows.length) * 100) : null;

  return [
    row('attendance', 'نسبة الحضور', 'الحاضرون من كل الحصص المسجّلة (الاستئذان لا يُحتسب)', attendancePct, 90, '%'),
    row('avgEval', 'متوسط التقييم اليومي', 'متوسط درجات الطلاب في أيام حضورهم', avgEval, 8, '/10'),
    row('excellent', 'نسبة الطلاب المتميزين', 'من حضر في الفترة المحددة بمتوسط ٩ من ١٠ فأكثر', excellentPct, 30, '%'),
    row('absence', 'نسبة الغياب', 'الطلاب الذين تجاوز غيابهم ٢٥٪ من أيامهم (الاستئذان لا يُحتسب)', absentPct, 10, '%', true),
    countRow('struggling', 'مؤشر التعثر', 'عدد مرات تسجيل الطلاب متعثرين في التقارير اليومية خلال الفترة', strugglingMarks),
  ];
}

/** A plain count with no target: shown as-is, status `info`. */
function countRow(key: string, indicator: string, hint: string, value: number): KpiRow {
  return {
    _id: key, key, indicator, hint, value,
    target: '', actual: ar(value), status: 'info', progress: 0, rating: 'جيد',
  };
}
