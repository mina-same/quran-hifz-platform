import { fireEvent, render, screen } from '@testing-library/react-native';
import EvaluationRoster from '@/components/domain/EvaluationRoster';

const mockMutate = jest.fn();
const q = (data: unknown) => ({ data, isLoading: false, isError: false });
const m = () => ({ mutate: mockMutate, mutateAsync: jest.fn(), isPending: false, isSuccess: false });
jest.mock('@/lib/queries/evaluations', () => ({
  useEvaluations: () => q([{ _id: 'e1', student: 's2', date: '2026-12-01', attendanceStatus: 'حاضر', total: 7, criteria: [] }]),
  useRubric: () => q(undefined),
  useBulkEvaluate: m,
}));
jest.mock('@/lib/queries/quranPlan', () => ({
  useStudentPlanProgressList: () => ({}),
  useRecordStudentOccurrence: m,
  segmentReversed: () => false,
  isOpenPlan: () => false,
  useOpenWardEntries: () => q([]),
  useUpsertOpenWard: m,
  useDeleteOpenWard: m,
  entryStudentId: () => '',
}));

const day = { effectiveDate: '2026-12-01', isFutureDay: false, assignmentByDate: new Map() } as never;
const STUDENTS = [{ _id: 's1', name: 'أحمد علي' }, { _id: 's2', name: 'خالد سعد' }];

test('roster: rows, saved state, absent + save sends the bulk record', async () => {
  await render(<EvaluationRoster students={STUDENTS} context={{ id: 't1' }} teacherId="tc1" daySchedule={day} />);
  expect(screen.getByText('أع')).toBeTruthy();
  expect(screen.getByText('لم يُسجَّل لهذا اليوم بعد')).toBeTruthy();
  expect(screen.getByText(/^حاضر — /)).toBeTruthy();
  await fireEvent.press(screen.getByText('أحمد علي'));
  expect(screen.getByText('لا يوجد جزء مخصص لهذا اليوم')).toBeTruthy();
  await fireEvent.press(screen.getByText('غائب'));
  expect(screen.getByText(/^المجموع 0\//)).toBeTruthy();
  await fireEvent.press(screen.getByText('حفظ لهذا الطالب'));
  expect(mockMutate).toHaveBeenCalledWith(
    expect.objectContaining({ teacher: 'tc1', track: 't1', date: '2026-12-01', records: [expect.objectContaining({ student: 's1', attendanceStatus: 'غائب' })] }),
    expect.anything(),
  );
});

test('roster: read-only shows the supervisor notice and no save', async () => {
  await render(<EvaluationRoster students={STUDENTS} context={{ id: 't1' }} teacherId="tc1" readOnly daySchedule={day} />);
  expect(screen.getByText(/العرض للاطلاع فقط/)).toBeTruthy();
  await fireEvent.press(screen.getByText('أحمد علي'));
  expect(screen.getByText('عرض فقط')).toBeTruthy();
  expect(screen.queryByText('حفظ لهذا الطالب')).toBeNull();
});
