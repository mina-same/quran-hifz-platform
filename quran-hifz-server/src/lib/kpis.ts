/**
 * «مؤشرات الأداء» computed from real records (they used to be hand-typed seed
 * rows nobody updated). Pure — the controller loads one period's records.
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

type EvalIn = { student: string; track: string; date: string; total: number; totalMax: number; attendanceStatus: string };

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
  evals: EvalIn[];
  attendance: { status: string }[];
  /** "trackId|YYYY-MM-DD" for every daily report sent in the period. */
  /** Struggling lines teachers wrote in daily reports during the period. */
  strugglingMarks: number;
  homework: { status: string }[];
}): KpiRow[] {
  const { evals, attendance, strugglingMarks } = input;

  // 1. Attendance (excused days count neither way).
  const counted = attendance.filter((a) => a.status !== 'مستأذن');
  const attendancePct = counted.length
    ? Math.round((counted.filter((a) => a.status === 'حاضر').length / counted.length) * 100) : null;

  // 2. Average daily grade over present days.
  const present = evals.filter((e) => e.attendanceStatus === 'حاضر');
  const maxSum = present.reduce((n, e) => n + (e.totalMax || 10), 0);
  const avgEval = maxSum ? round1((present.reduce((n, e) => n + e.total, 0) / maxSum) * 10) : null;

  // 3–4. Per student.
  const per = new Map<string, { days: number; absent: number; score: number; max: number; presentDays: number }>();
  for (const e of evals) {
    if (e.attendanceStatus === 'مستأذن') continue;
    const a = per.get(e.student) ?? { days: 0, absent: 0, score: 0, max: 0, presentDays: 0 };
    a.days += 1;
    if (e.attendanceStatus === 'غائب') a.absent += 1;
    else { a.presentDays += 1; a.score += e.total; a.max += e.totalMax || 10; }
    per.set(e.student, a);
  }
  const rows = [...per.values()];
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
