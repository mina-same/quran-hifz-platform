import { act, render, screen } from '@testing-library/react-native';
import StudentDashboard from '@/app/(portal)/student/(tabs)/dashboard';
import { usePortalStore } from '@/lib/store/portalStore';

jest.mock('expo-router', () => ({
  useRouter: () => ({ replace: jest.fn(), push: jest.fn(), back: jest.fn() }),
  useFocusEffect: jest.fn(),
}));
jest.mock('react-native-safe-area-context', () => {
  const { View } = require('react-native');
  return { SafeAreaView: View, useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }) };
});

const q = <T,>(data: T) => ({ data, isLoading: false, isError: false, isRefetching: false, refetch: jest.fn() });

const STUDENT = {
  _id: 's1', name: 'عبدالله', path: 'عشرة أجزاء', attendancePct: 95, progressPct: 30, lastMemorization: 'سورة الملك',
  track: { _id: 't1', title: 'حلقة النور - جامع العماير', timeSlot: 'بعد العصر', masjid: { _id: 'm1', name: 'جامع العماير', location: '', gender: 'male' } },
};
const HOMEWORK = [
  { _id: 'h1', type: 'حفظ', segment: 'الملك ١-١٠', submittedAt: '2026-11-20T10:00:00Z', status: 'مراجع', rating: 'ممتاز' },
  { _id: 'h2', type: 'مراجعة', segment: '', status: 'معلق' },
];
const EVALS = [
  { _id: 'e1', student: 's1', date: '2026-11-18', attendanceStatus: 'حاضر', total: 9, totalMax: 10, note: 'أحسنت' },
  { _id: 'e2', student: 's1', date: '2026-11-19', attendanceStatus: 'حاضر', total: 8, totalMax: 10 },
  { _id: 'e3', student: 's1', date: '2026-11-21', attendanceStatus: 'غائب', total: 0, totalMax: 10 },
];

jest.mock('@/lib/queries/students', () => ({ useStudent: () => q(STUDENT) }));
jest.mock('@/lib/queries/homework', () => ({ useHomework: () => q(HOMEWORK) }));
jest.mock('@/lib/queries/evaluations', () => ({ useEvaluations: () => q(EVALS) }));
jest.mock('@/lib/hooks/useStudentJuz', () => ({
  useStudentJuz: () => ({ plans: [], rows: [], summary: { done: 3, inProgress: 1, notAssigned: 26 }, done: [1, 2, 3], current: [4] }),
}));

beforeEach(async () => {
  await act(async () => usePortalStore.setState({ authUser: { role: 'student', profileId: 's1', name: 'عبدالله' } } as never));
});

describe('student dashboard = web StudentDashboard', () => {
  test('header, stats row and the feature tile against the path goal', async () => {
    await render(<StudentDashboard />);
    // mobile home header: greeting + the student's name (no web-style top bar)
    expect(screen.getByRole('header')).toBeTruthy();
    expect(screen.getByText(/صباح الخير|مساء الخير/)).toBeTruthy();
    expect(screen.getByText('عبدالله')).toBeTruthy();
    expect(screen.queryByText('لوحتي')).toBeNull();
    for (const l of ['جزءاً أتممت حفظه', 'نسبة حضوري', 'معدل تقييمي', 'واجبات أرسلتها']) expect(screen.getByText(l)).toBeTruthy();
    expect(screen.getByText('٩٥٪')).toBeTruthy();
    expect(screen.getByText('رحلة حفظي')).toBeTruthy();
    expect(screen.getByText('/ ١٠ جزءاً')).toBeTruthy();
    expect(screen.getByText('٣٠٪')).toBeTruthy();
    expect(screen.getByText('سورة الملك')).toBeTruthy();
  });

  test('halqa card, juz map, grade trend and real activity (no static rows)', async () => {
    await render(<StudentDashboard />);
    expect(screen.getByText('حلقتي')).toBeTruthy();
    expect(screen.getByText('حلقة النور')).toBeTruthy();
    expect(screen.getByText('بعد العصر')).toBeTruthy();
    expect(screen.queryByText('أداء ممتاز — حضورك وتقييمك فوق المعدل، واصل!')).toBeNull();
    expect(screen.getByText('خريطة الأجزاء')).toBeTruthy();
    expect(screen.getByText('قيد الحفظ: ١')).toBeTruthy();
    expect(screen.getByLabelText('الجزء ١: محفوظ')).toBeTruthy();
    expect(screen.getByText('تطور تقييمي')).toBeTruthy();
    expect(screen.getByText('المعدل: ٥٧٪')).toBeTruthy();
    expect(screen.getByText('آخر الأنشطة')).toBeTruthy();
    expect(screen.getByText('أرسلت واجب حفظ — الملك ١-١٠')).toBeTruthy();
    expect(screen.getByText('غياب عن الحلقة')).toBeTruthy();
    expect(screen.queryByText('حضرت حلقة الفجر')).toBeNull();
  });
});

test('account without a student profile (404): clear message + logout, not a dead-end error', async () => {
  const students = jest.requireMock('@/lib/queries/students');
  const real = students.useStudent;
  const { ApiError } = jest.requireActual('@/lib/api');
  students.useStudent = () => ({ data: undefined, isLoading: false, isError: true, error: new ApiError(404, 'الطالب غير موجود'), isRefetching: false, refetch: jest.fn() });
  const logout = jest.fn(async () => {});
  await act(async () => usePortalStore.setState({ logout } as never));
  await render(<StudentDashboard />);
  expect(screen.getByText('حسابك غير مرتبط بملف طالب')).toBeTruthy();
  const { fireEvent } = require('@testing-library/react-native');
  await fireEvent.press(screen.getByText('تسجيل الخروج'));
  expect(logout).toHaveBeenCalled();
  students.useStudent = real;
});
