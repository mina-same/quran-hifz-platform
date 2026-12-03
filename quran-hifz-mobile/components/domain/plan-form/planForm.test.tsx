import { fireEvent, render, screen } from '@testing-library/react-native';
import TeacherPlanForm from '@/app/(portal)/teacher/plan-form';

jest.mock('expo-router', () => ({
  useRouter: () => ({ back: jest.fn(), push: jest.fn(), replace: jest.fn() }),
  useLocalSearchParams: () => ({}),
}));
jest.mock('@gorhom/bottom-sheet', () => require('@gorhom/bottom-sheet/mock'));
jest.mock('react-native-safe-area-context', () => {
  const { View } = require('react-native');
  return { SafeAreaView: View, useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }) };
});
const q = (data: unknown) => ({ data, isLoading: false, isError: false });
const m = () => ({ mutateAsync: jest.fn(), isPending: false });
jest.mock('@/lib/queries/tracks', () => ({ useTracks: () => q([]) }));
jest.mock('@/lib/queries/teachers', () => ({ useTeachersWhen: () => q([]) }));
jest.mock('@/lib/queries/students', () => ({ useStudents: () => q([]) }));
jest.mock('@/lib/queries/quranPlan', () => ({
  useQuranPlan: () => q(undefined), useCreateQuranPlan: m, useUpdateQuranPlan: m, useStudentPlanProgressList: () => ({}),
}));

test('plan form renders every section and validates the name on save', async () => {
  await render(<TeacherPlanForm />);
  for (const t of ['خطة قرآنية جديدة', 'اسم الخطة', 'أنواع الخطة', 'حفظ', 'أيام العطلات', 'مدة الخطة', 'تقسيمة الدرجات اليومية', 'التقسيمة اليومية (معاينة)']) {
    expect(screen.getAllByText(new RegExp(t.replace(/[()]/g, '\\$&'))).length).toBeGreaterThan(0);
  }
  expect(screen.queryByText('طلاب الخطة')).toBeNull();
  await fireEvent.press(screen.getByText('حفظ الخطة'));
  expect(await screen.findByText('اسم الخطة مطلوب')).toBeTruthy();
});
