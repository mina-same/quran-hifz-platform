import { act, fireEvent, render, screen } from '@testing-library/react-native';
import AdminHome from '@/app/(portal)/admin/(tabs)/dashboard';
import { usePortalStore } from '@/lib/store/portalStore';

const mockPush = jest.fn();
jest.mock('expo-router', () => ({ useRouter: () => ({ push: mockPush, replace: jest.fn(), back: jest.fn() }) }));
jest.mock('react-native-safe-area-context', () => {
  const { View } = require('react-native');
  return { SafeAreaView: View, useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }) };
});
const q = <T,>(data: T) => ({ data, isLoading: false, isError: false, isRefetching: false, refetch: jest.fn() });
let mockAlerts = { absent: [{ name: 'أحمد', pct: 40 }], nearCapacity: [], excellent: ['سعد', 'خالد'], reportMissing: ['الفجر', 'النور'], gradeEdits: 0 };
jest.mock('@/lib/queries/stats', () => ({
  useStats: () => q({ totalStudents: 90, totalTracks: 16, totalTeachers: 7, avgAttendancePct: 84 }),
  useDashboardAlerts: () => q(mockAlerts),
}));
jest.mock('@/lib/queries/kpis', () => ({ ...jest.requireActual('@/lib/queries/kpis'), useKpis: () => q([]) }));
jest.mock('@/lib/queries/students', () => ({ useStudents: () => q([]) }));
jest.mock('@/lib/queries/messages', () => ({ useMessages: () => q([{ _id: 'm1', readAt: undefined }, { _id: 'm2', readAt: '2026-12-01' }]) }));

beforeEach(async () => {
  mockPush.mockClear();
  await act(async () => usePortalStore.setState({ authUser: { role: 'admin', name: 'مدير النظام' }, readOnly: false } as never));
});

test('home greets the admin and leads with what needs attention today', async () => {
  await render(<AdminHome />);
  expect(screen.getByText(/مدير النظام/)).toBeTruthy();
  expect(screen.getByText('يحتاج انتباهك اليوم')).toBeTruthy();
  expect(screen.getByText('حلقتان لم ترسل تقرير اليوم')).toBeTruthy();
  expect(screen.getByText('رسالة واحدة غير مقروءة')).toBeTruthy();
  await fireEvent.press(screen.getByText('حلقتان لم ترسل تقرير اليوم'));
  expect(mockPush).toHaveBeenCalledWith('/(portal)/admin/dailyreports');
  // compact numbers + quick actions
  for (const t of ['الطلاب', 'المسارات', 'المعلمون', 'الحضور', 'تسجيل طالب', 'التقارير اليومية', 'أولياء الأمور']) {
    expect(screen.getAllByText(t).length).toBeGreaterThan(0);
  }
  expect(screen.getByText('٩٠')).toBeTruthy();
  // wins of the month
  expect(screen.getByText(/طالبان متوسط تقييمهم ٩ من ١٠/)).toBeTruthy();
});

test('all clear → a calm success state instead of an empty list', async () => {
  mockAlerts = { absent: [], nearCapacity: [], excellent: [], reportMissing: [], gradeEdits: 0 };
  jest.requireMock('@/lib/queries/messages').useMessages = () => q([]);
  await render(<AdminHome />);
  expect(screen.getByText('لا شيء يحتاج انتباهك الآن')).toBeTruthy();
});

test('read-only supervisor gets no create shortcut', async () => {
  await act(async () => usePortalStore.setState({ readOnly: true } as never));
  await render(<AdminHome />);
  expect(screen.queryByText('تسجيل طالب')).toBeNull();
});
