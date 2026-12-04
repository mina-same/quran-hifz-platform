import { act, fireEvent, render, screen } from '@testing-library/react-native';
import AdminTracks from '@/app/(portal)/admin/(tabs)/tracks';
import { usePortalStore } from '@/lib/store/portalStore';

jest.mock('expo-router', () => ({ useRouter: () => ({ push: jest.fn(), back: jest.fn(), replace: jest.fn() }) }));
jest.mock('@gorhom/bottom-sheet', () => require('@gorhom/bottom-sheet/mock'));
jest.mock('react-native-safe-area-context', () => {
  const { View } = require('react-native');
  return { SafeAreaView: View, useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }) };
});
jest.mock('@/components/domain/TrackStudentsPanel', () => () => null);

const mockDelete = jest.fn(async () => { throw new Error('لا يمكن حذف مسار به سجلات تاريخية مرتبطة به'); });
const track = (id: string, title: string, status: string) => ({
  _id: id, title, status, type: 'حفظ', isOnline: false, timeSlot: 'بعد العصر', maxStudents: 20, studentsCount: 5,
  masjid: { _id: 'm1', name: 'جامع العماير', gender: 'male' }, teachers: [{ _id: 'tc1', name: 'الشيخ نصر' }],
});
jest.mock('@/lib/queries/tracks', () => ({
  useTracks: () => ({ data: [track('t1', 'حلقة النور', 'active'), track('t2', 'حلقة الفجر', 'ended')], isLoading: false, isRefetching: false, refetch: jest.fn() }),
  useDeleteOrArchiveTrack: () => ({ mutateAsync: mockDelete, isPending: false }),
}));
jest.mock('@/lib/queries/quranPlan', () => ({
  useQuranPlans: () => ({ data: [] }), segmentReversed: () => false, isSlice: () => false,
}));

beforeEach(async () => {
  await act(async () => usePortalStore.setState({ genderScope: 'all', readOnly: false } as never));
});

test('admin tracks: status sections, search + clear, delete falls back to archive', async () => {
  await render(<AdminTracks />);
  expect(screen.getByText('المسارات النشطة')).toBeTruthy();
  expect(screen.getByText('المسارات المنتهية')).toBeTruthy();
  expect(screen.getByText('حلقة النور')).toBeTruthy();
  await fireEvent.changeText(screen.getByPlaceholderText('ابحث باسم المسار أو المسجد أو المعلم...'), 'الفجر');
  expect(screen.queryByText('حلقة النور')).toBeNull();
  expect(screen.getByText('مسح (1 من 2)')).toBeTruthy();
  await fireEvent.press(screen.getByText('مسح (1 من 2)'));
  expect(screen.getByText('حلقة النور')).toBeTruthy();
  expect(screen.queryByText('تعديل')).toBeNull(); // edit/delete live in the long-press menu now
  const sheet = jest.spyOn(require('react-native').ActionSheetIOS, 'showActionSheetWithOptions')
    .mockImplementation((...a: unknown[]) => (a[1] as (i: number) => void)(2));
  await fireEvent(screen.getByLabelText(/حلقة النور/), 'longPress');
  expect((sheet.mock.calls[0][0] as { options: string[] }).options).toEqual(['الطلاب', 'تعديل', 'حذف', 'إلغاء']);
  expect(screen.getByText('حذف المسار')).toBeTruthy();
  await act(async () => { fireEvent.press(screen.getAllByText('حذف').at(-1)!); });
  expect(await screen.findByText('لا يمكن حذف هذا المسار نهائياً')).toBeTruthy();
});
