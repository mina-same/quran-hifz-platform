import { act, render, screen } from '@testing-library/react-native';
import TeacherDashboard from '@/app/(portal)/teacher/(tabs)/dashboard';
import { usePortalStore } from '@/lib/store/portalStore';

jest.mock('expo-router', () => ({ useRouter: () => ({ push: jest.fn() }) }));
jest.mock('react-native-safe-area-context', () => {
  const { View } = require('react-native');
  return { SafeAreaView: View, useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }) };
});
const q = <T,>(data: T) => ({ data, isLoading: false, isError: false, isRefetching: false, refetch: jest.fn() });
jest.mock('@/lib/queries/stats', () => ({ useStats: () => q({ avgAttendancePct: 84 }) }));
jest.mock('@/lib/queries/tracks', () => ({
  useTracks: () => q([{ _id: 't1', title: 'الإتقان أ - جامع النور', studentCount: 2, teachers: [], masjid: { _id: 'm', name: 'جامع النور' } },
                      { _id: 't2', title: 'التميز', studentCount: 1, teachers: [] }]),
}));
jest.mock('@/lib/queries/homework', () => ({ useHomework: () => q([{ _id: 'h1' }, { _id: 'h2' }]) }));
jest.mock('@/lib/queries/students', () => ({
  useStudents: () => q([
    { _id: 's1', name: 'سعد', attendancePct: 70, progressPct: 40, track: { _id: 't1', title: 'الإتقان أ - جامع النور' } },
    { _id: 's2', name: 'خالد', attendancePct: 100, progressPct: 90, track: { _id: 't1', title: 'الإتقان أ - جامع النور' } },
    { _id: 's3', name: 'زياد', attendancePct: 90, progressPct: 60, track: { _id: 't2', title: 'التميز' } },
    { _id: 's9', name: 'غريب', attendancePct: 100, progressPct: 100, track: { _id: 'tX', title: 'حلقة أخرى' } },
  ]),
}));

beforeEach(async () => {
  await act(async () => usePortalStore.setState({ authUser: { role: 'teacher', profileId: 'tc1', name: 'معلم' } } as never));
});

test("teacher home: best students are the teacher's own (by progress), attendance averages only them, no sample rows", async () => {
  await render(<TeacherDashboard />);
  expect(screen.queryByText('عبدالله الحميداني')).toBeNull();
  expect(screen.queryByText('غريب')).toBeNull(); // not in this teacher's halqas
  const names = screen.getAllByTestId('top-student').map((n) => n.props.accessibilityLabel);
  expect(names).toEqual(['خالد', 'زياد', 'سعد']);
  expect(screen.getByText('٨٧٪')).toBeTruthy(); // (70+100+90)/3 ≈ 87 — not the association-wide 84
});

test('teacher home opens with the greeting and the teacher’s name', async () => {
  await render(<TeacherDashboard />);
  expect(screen.getByText(/صباح الخير|مساء الخير/)).toBeTruthy();
  expect(screen.getByRole('header', { name: 'معلم' })).toBeTruthy();
});
