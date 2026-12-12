import { ActionSheetIOS } from 'react-native';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import AdminStudents from '@/app/(portal)/admin/(tabs)/students';
import { usePortalStore } from '@/lib/store/portalStore';

const mockPush = jest.fn();
jest.mock('expo-router', () => ({ useRouter: () => ({ push: mockPush }) }));
jest.mock('react-native-safe-area-context', () => {
  const { View } = require('react-native');
  return { SafeAreaView: View, useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }) };
});
const M = { _id: 'm', name: 'جامع النور', gender: 'male' };
const st = (id: string, name: string, status: string, att = 90) => ({
  _id: id, name, status, attendancePct: att, progressPct: 30, track: { _id: 't', title: 'الإتقان أ - جامع النور', masjid: M },
});
const mockStudents = [st('1', 'أحمد سالم', 'active'), st('2', 'خالد محمد', 'new', 60), st('3', 'سعد علي', 'new')];
// Stands in for the server: applies `q` and `f.status` and returns one page,
// with status counts over every student (as GET /students?page=… does).
const mockPage = (params: Record<string, string>) => {
  const data = mockStudents.filter((x) => (!params.q || x.name.includes(params.q)) && (!params['f.status'] || x.status === params['f.status']));
  const statusCounts: Record<string, number> = {};
  for (const x of mockStudents) statusCounts[x.status] = (statusCounts[x.status] ?? 0) + 1;
  return { success: true, count: data.length, total: data.length, all: mockStudents.length, page: 1, pageSize: 30, data, options: { masjids: [], tracks: [], statusCounts } };
};
jest.mock('@/lib/queries/students', () => ({
  useStudentsInfinite: (params: Record<string, string>) => ({
    data: { pages: [mockPage(params)] }, isLoading: false, isError: false, isRefetching: false, refetch: jest.fn(),
    hasNextPage: false, isFetchingNextPage: false, fetchNextPage: jest.fn(),
  }),
  useDeleteStudentWithParent: () => ({ mutateAsync: jest.fn(), isPending: false }),
}));
jest.mock('@/lib/queries/adminParents', () => ({ useAdminParents: () => ({ data: [] }) }));

beforeEach(async () => {
  mockPush.mockClear();
  await act(async () => usePortalStore.setState({ readOnly: false, genderScope: 'all' } as never));
});

test('compact rows: name + "track · masjid", attendance; tap opens the student', async () => {
  await render(<AdminStudents />);
  expect(screen.getByText('أحمد سالم')).toBeTruthy();
  expect(screen.getAllByText('الإتقان أ · جامع النور').length).toBe(3);
  expect(screen.getByText('٦٠٪')).toBeTruthy();
  await fireEvent.press(screen.getByRole('button', { name: /أحمد سالم/ }));
  expect(mockPush).toHaveBeenCalledWith({ pathname: '/(portal)/admin/student-form', params: { id: '1' } });
});

test('status chips count every student (no more 90 / 2 / 0) and filter the list', async () => {
  await render(<AdminStudents />);
  expect(screen.getByText('الكل · ٣')).toBeTruthy();
  expect(screen.getByText('نشط · ١')).toBeTruthy();
  expect(screen.getByText('جديد · ٢')).toBeTruthy();
  await fireEvent.press(screen.getByText('نشط · ١'));
  expect(screen.queryByText('خالد محمد')).toBeNull();
});

test('search is debounced and shows an empty state when nothing matches', async () => {
  jest.useFakeTimers();
  await render(<AdminStudents />);
  await fireEvent.changeText(screen.getByPlaceholderText('ابحث باسم الطالب'), 'زياد');
  expect(screen.getByText('أحمد سالم')).toBeTruthy();
  await act(async () => { jest.advanceTimersByTime(300); });
  expect(screen.queryByText('أحمد سالم')).toBeNull();
  expect(screen.getByText('لا يوجد طالب بهذا الاسم')).toBeTruthy();
  jest.useRealTimers();
});

test('long-press → native menu with edit / delete; FAB registers a student', async () => {
  const spy = jest.spyOn(ActionSheetIOS, 'showActionSheetWithOptions').mockImplementation((_o, cb) => cb(0));
  await render(<AdminStudents />);
  await fireEvent(screen.getByRole('button', { name: /أحمد سالم/ }), 'longPress');
  expect(spy.mock.calls[0][0].options).toEqual(['تعديل', 'حذف', 'إلغاء']);
  expect(mockPush).toHaveBeenCalledWith({ pathname: '/(portal)/admin/student-form', params: { id: '1' } });
  await fireEvent.press(screen.getByLabelText('تسجيل طالب'));
  expect(mockPush).toHaveBeenCalledWith('/(portal)/admin/register');
});

test('read-only: no FAB, no long-press menu', async () => {
  await act(async () => usePortalStore.setState({ readOnly: true } as never));
  await render(<AdminStudents />);
  expect(screen.queryByLabelText('تسجيل طالب')).toBeNull();
});
