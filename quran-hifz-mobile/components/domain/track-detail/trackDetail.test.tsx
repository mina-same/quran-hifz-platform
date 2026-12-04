import { act, fireEvent, render, screen } from '@testing-library/react-native';
import TrackDetail from '@/components/domain/TrackDetail';
import { usePortalStore } from '@/lib/store/portalStore';

jest.mock('expo-router', () => ({ useRouter: () => ({ push: jest.fn(), back: jest.fn(), replace: jest.fn() }) }));
jest.mock('@gorhom/bottom-sheet', () => require('@gorhom/bottom-sheet/mock'));
jest.mock('react-native-safe-area-context', () => ({ useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }) }));
jest.mock('@/components/domain/TrackStudentsPanel', () => () => null);
jest.mock('@/components/domain/DailyReportPrompt', () => () => null);
jest.mock('@/components/domain/MessageParentsSheet', () => () => null);
jest.mock('@/components/domain/TrackDetailScheduleSheet', () => () => null);
jest.mock('@/components/domain/TeacherStudentPlanToggle', () => () => null);
jest.mock('@/components/domain/OpenWardLogSheet', () => () => null);
jest.mock('@/components/domain/EvaluationRoster', () => {
  const { Text } = require('react-native');
  return ({ students }: { students: { name: string }[] }) => <Text>{`roster:${students.length}`}</Text>;
});
jest.mock('@/components/domain/DaySlider', () => ({
  __esModule: true,
  default: () => null,
  useDaySchedule: () => ({ scheduledSorted: [{}], effectiveDate: '2026-12-01', isFutureDay: false, assignmentByDate: new Map() }),
}));

const TRACK = {
  _id: 't1', title: 'حلقة النور', status: 'active', type: 'حفظ', isOnline: false, timeSlot: 'بعد العصر', maxStudents: 20,
  masjid: { _id: 'm1', name: 'جامع العماير' }, teachers: [{ _id: 'tc1', name: 'نصر محمد' }],
};
const PLAN = {
  _id: 'p1', name: 'خطة جزء عم', targetType: 'track', track: 't1', segments: [{ type: 'حفظ', days: ['الأحد'] }], days: ['الأحد'],
  startDate: '2026-11-01', endType: 'activeDays', activeDaysCount: 30, schedule: [], todayAssignments: [],
  progress: { percent: 40, completed: 12, total: 30 }, scheduleIsPersisted: true,
};
const q = (data: unknown) => ({ data, isLoading: false, isError: false });
const m = () => ({ mutate: jest.fn(), mutateAsync: jest.fn(), isPending: false });
jest.mock('@/lib/queries/tracks', () => ({ useTracks: () => q([TRACK]), useAddTeacherToTrack: m }));
jest.mock('@/lib/queries/teachers', () => ({ useTeachers: () => q([{ _id: 'tc2', name: 'سعد علي' }]) }));
jest.mock('@/lib/queries/students', () => ({ useStudents: () => q([{ _id: 's1', name: 'أحمد' }, { _id: 's2', name: 'خالد' }]) }));
jest.mock('@/lib/queries/quranPlan', () => ({
  useQuranPlans: () => q([PLAN]), useUpdateQuranPlan: m, useGenerateSchedule: m, useUpdateScheduleEntry: m,
  segmentReversed: () => false, isOpenPlan: () => false, isSlice: () => true,
}));

beforeEach(async () => {
  await act(async () => usePortalStore.setState({ readOnly: false, authUser: { role: 'admin', name: 'مدير' } } as never));
});

test('track detail: overview, students tab default, teachers and plan tabs', async () => {
  await render(<TrackDetail trackId="t1" role="admin" />);
  expect(screen.getByText('حلقة النور')).toBeTruthy();
  expect(screen.getByText('بعد العصر')).toBeTruthy();
  expect(screen.getByText('جامع العماير')).toBeTruthy();
  expect(screen.getByText('roster:2')).toBeTruthy();
  expect(screen.getByText('2 / 20')).toBeTruthy();
  await fireEvent.press(screen.getByText('المعلمون'));
  expect(screen.getByText('نصر محمد')).toBeTruthy();
  expect(screen.getByText('إضافة معلم إلى هذا المسار')).toBeTruthy();
  await fireEvent.press(screen.getByText('الخطة'));
  expect(screen.getByText('خطة جزء عم')).toBeTruthy();
  expect(screen.getByText('الجزء المطلوب اليوم')).toBeTruthy();
  expect(screen.getByText('تعديل الخطة')).toBeTruthy();
});

test('track detail: unknown track shows the error', async () => {
  await render(<TrackDetail trackId="nope" role="teacher" />);
  expect(screen.getByText('هذا المسار غير موجود أو لم تعد مُسنَداً إليه.')).toBeTruthy();
});

test('students still loading → roster shows a skeleton, not an empty «no students» roster', async () => {
  const students = jest.requireMock('@/lib/queries/students');
  const real = students.useStudents;
  students.useStudents = () => ({ data: undefined, isLoading: true, isError: false });
  await render(<TrackDetail trackId="t1" role="admin" />);
  expect(screen.queryByText(/^roster:/)).toBeNull();
  expect(screen.getByTestId('roster-loading')).toBeTruthy();
  students.useStudents = real;
});
