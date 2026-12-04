import { ActionSheetIOS } from 'react-native';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import AdminTeachers from '@/app/(portal)/admin/teachers';
import { usePortalStore } from '@/lib/store/portalStore';

const mockPush = jest.fn();
jest.mock('expo-router', () => ({ useRouter: () => ({ push: mockPush }) }));
jest.mock('react-native-safe-area-context', () => {
  const { View } = require('react-native');
  return { SafeAreaView: View, useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }) };
});
const ok = <T,>(data: T) => ({ data, isLoading: false, isError: false, isRefetching: false, refetch: jest.fn() });
jest.mock('@/lib/queries/teachers', () => ({
  useTeachers: () => ok([
    { _id: 't1', name: 'جميلة مهدي', specialty: 'تحفيظ القرآن الكريم', rating: 'ممتاز', status: 'active', tracksCount: 1, studentCount: 13 },
    { _id: 't2', name: 'فاطمة عايض', specialty: '', rating: '', status: 'inactive', tracksCount: 3, studentCount: 5 },
  ]),
  useDeleteTeacher: () => ({ mutateAsync: jest.fn(), isPending: false }),
}));
jest.mock('@/lib/queries/tracks', () => ({ useTracks: () => ok([]) }));

beforeEach(async () => {
  mockPush.mockClear();
  await act(async () => usePortalStore.setState({ readOnly: false, genderScope: 'all' } as never));
});

test('teachers: compact rows with halqas + students, rating, inactive flagged; tap edits', async () => {
  await render(<AdminTeachers />);
  expect(screen.getByText('جميلة مهدي')).toBeTruthy();
  expect(screen.getByText('حلقة واحدة · ١٣ طالباً')).toBeTruthy();
  expect(screen.getByText('ممتاز')).toBeTruthy();
  expect(screen.getByText('غير نشط')).toBeTruthy();
  expect(screen.queryByText('تعديل')).toBeNull(); // no per-row buttons
  await fireEvent.press(screen.getByRole('button', { name: /جميلة مهدي/ }));
  expect(mockPush).toHaveBeenCalledWith({ pathname: '/(portal)/admin/teacher-form', params: { id: 't1' } });
});

test('teachers: long-press menu, FAB, and debounced search with a no-match state', async () => {
  jest.spyOn(ActionSheetIOS, 'showActionSheetWithOptions').mockImplementation((_o, cb) => cb(1));
  await render(<AdminTeachers />);
  await fireEvent(screen.getByRole('button', { name: /جميلة مهدي/ }), 'longPress');
  expect(screen.getByText('حذف المعلم')).toBeTruthy(); // confirm dialog opened
  await fireEvent.press(screen.getByLabelText('إضافة معلم'));
  expect(mockPush).toHaveBeenCalledWith('/(portal)/admin/teacher-form');
  jest.useFakeTimers();
  await fireEvent.changeText(screen.getByPlaceholderText('ابحث باسم المعلم'), 'زياد');
  await act(async () => { jest.advanceTimersByTime(300); });
  expect(screen.getByText('لا يوجد معلم بهذا الاسم')).toBeTruthy();
  jest.useRealTimers();
});
