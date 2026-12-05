import { act, render, screen } from '@testing-library/react-native';
import ParentDashboard from '@/app/(portal)/parent/(tabs)/dashboard';
import { usePortalStore } from '@/lib/store/portalStore';

jest.mock('react-native-safe-area-context', () => {
  const { View } = require('react-native');
  return { SafeAreaView: View, useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }) };
});
jest.mock('@/components/domain/ChildSelector', () => () => null);
const q = <T,>(data: T) => ({ data, isLoading: false, isRefetching: false, refetch: jest.fn() });
let mockAttendance: unknown[] = [];
jest.mock('@/lib/queries/parent', () => ({
  useParentChildren: () => q([{ _id: 'c1', name: 'سعد', path: '', attendancePct: 92, progressPct: 30, progressPages: 64,
    track: { _id: 't1', title: 'الإتقان أ - جامع النور', masjid: { name: 'جامع النور' } } }]),
  useChildHifz: () => q([]),
  useChildAttendance: () => q(mockAttendance),
  useChildHomework: () => q({ individual: [
    { _id: 'h1', type: 'حفظ', segment: 'الملك ١-١٠', dueDate: '2026-12-06', status: 'معلق' },
    { _id: 'h2', type: 'مراجعة', segment: 'الكهف', dueDate: '2026-12-01', submittedAt: '2026-12-02T10:00:00Z', status: 'مراجع', rating: 'ممتاز' },
  ], group: [] }),
  useChildRecordings: () => q([]),
}));

beforeEach(async () => {
  mockAttendance = [{ _id: 'a1', date: '2026-12-03', day: 'الأربعاء', time: '', status: 'حاضر' }];
  await act(async () => usePortalStore.setState({ authUser: { role: 'parent', name: 'أبو سعد' }, selectedChildId: 'c1' } as never));
});

test("parent home: greeting, the child's real numbers and activity — no hard-coded rows", async () => {
  await render(<ParentDashboard />);
  expect(screen.getByRole('header', { name: 'أبو سعد' })).toBeTruthy();
  for (const fake of ['حضر حلقة الفجر ✓', 'أرسل الواجب اليومي بنجاح ✓', 'الثلاثاء بعد الفجر', 'ناشط']) expect(screen.queryByText(fake)).toBeNull();
  expect(screen.getByText('صفحة محفوظة')).toBeTruthy();
  expect(screen.getByText('واجبات معلقة')).toBeTruthy();
  expect(screen.getByText('جامع النور')).toBeTruthy();
  expect(screen.getByText('حضر الحلقة')).toBeTruthy();
  expect(screen.getByText('سلّم واجب مراجعة — الكهف')).toBeTruthy();
});

test('no activity yet → the web doodle empty state', async () => {
  mockAttendance = [];
  jest.requireMock('@/lib/queries/parent').useChildHomework = () => q({ individual: [], group: [] });
  await render(<ParentDashboard />);
  expect(screen.getByText('لا توجد أنشطة بعد')).toBeTruthy();
});
