import { fireEvent, render, screen } from '@testing-library/react-native';
import ReportsScreen from '@/components/domain/ReportsScreen';

jest.mock('@/components/domain/StudentReportPanel', () => {
  const { Text } = require('react-native');
  return ({ aggregateTitle }: { aggregateTitle: string }) => <Text>{`panel:${aggregateTitle}`}</Text>;
});
jest.mock('@/components/domain/ReportPromoPdfExport', () => () => null);
jest.mock('@/lib/csv', () => ({ shareCsv: jest.fn() }));

const M1 = { _id: 'm1', name: 'جامع النور', gender: 'male' };
const TRACKS = [
  { _id: 't1', title: 'الإتقان أ - جامع النور', masjid: M1, teachers: [] },
  { _id: 't2', title: 'الفجر', masjid: M1, teachers: [] },
];
const mockStudents = [
  { _id: 's1', name: 'أحمد', attendancePct: 90, progressPct: 95, track: { _id: 't1', title: 'الإتقان أ', masjid: M1 } },
  { _id: 's2', name: 'خالد', attendancePct: 60, progressPct: 40, track: { _id: 't2', title: 'الفجر', masjid: M1 } },
];
const ev = (i: number, student: string, track: string, total: number, status = 'حاضر') => ({
  _id: `e${i}`, student: { _id: student, name: student === 's1' ? 'أحمد' : 'خالد' }, track: { _id: track, title: track === 't1' ? 'الإتقان أ' : 'الفجر' },
  date: `2026-11-${String(10 + i).padStart(2, '0')}T00:00:00Z`, attendanceStatus: status, total, totalMax: 10,
  scores: { attendance: 3, hifz: total > 5 ? 4 : 1, tajweed: 1, talawah: 1 },
});
const mockEvals = [
  ev(1, 's1', 't1', 9), ev(2, 's1', 't1', 9), ev(3, 's1', 't1', 8), ev(4, 's1', 't1', 9),
  ev(5, 's2', 't2', 4), ev(6, 's2', 't2', 0, 'غائب'), ev(7, 's2', 't2', 0, 'غائب'), ev(8, 's2', 't2', 3),
];
jest.mock('@/lib/queries/students', () => ({ useStudents: () => ({ data: mockStudents, isLoading: false }) }));
jest.mock('@/lib/queries/evaluations', () => ({ useEvaluations: () => ({ data: mockEvals, isLoading: false }) }));

test('reports: stats, scope groups, insights, hero, leaderboards, halqa comparison, admin KPIs', async () => {
  await render(
    <ReportsScreen
      baseFilter={{}}
      tracks={TRACKS as never}
      scopeAllLabel="كل المدرسة"
      showAdmin
      kpis={[{ _id: 'k1', indicator: 'نسبة الحضور', actual: 80, target: 90, progress: 88, status: 'near', hint: 'شهري' }] as never}
    />,
  );
  for (const t of ['متوسط التقييم العام', 'متوسط الحضور', 'ذوو المتابعة', 'تصدير التقارير', 'نطاق التقرير', 'جامع النور — بنين', 'الإتقان أ', 'الأداء العام', 'الأعلى تقييماً', 'بحاجة لمتابعة', 'مقارنة المسارات في التقييم', 'توزيع إنجاز الحفظ', 'مؤشرات الأداء', 'نسبة الحضور']) {
    expect(screen.getAllByText(t).length).toBeGreaterThan(0);
  }
  expect(screen.getByText('5.3')).toBeTruthy();
  expect(screen.getByText(/يحتاج/)).toBeTruthy();
  expect(screen.getByText('panel:متوسط الدرجات لكل طلاب المدرسة')).toBeTruthy();
  await fireEvent.press(screen.getAllByText('الإتقان أ')[0]);
  expect(screen.getByText('panel:مقارنة طلاب الإتقان أ - جامع النور')).toBeTruthy();
  expect(screen.getByText('عرض كل الطلاب')).toBeTruthy();
});
