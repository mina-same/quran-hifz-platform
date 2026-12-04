import { render, screen } from '@testing-library/react-native';
import TrackStudentsPanel from '@/components/domain/TrackStudentsPanel';

let mockLoading = true;
jest.mock('@/lib/queries/students', () => ({
  useStudents: () => ({ data: mockLoading ? undefined : [], isLoading: mockLoading }),
}));
jest.mock('@/lib/queries/tracks', () => ({ useAssignStudent: () => ({ mutateAsync: jest.fn(), isPending: false }) }));
jest.mock('@gorhom/bottom-sheet', () => require('@gorhom/bottom-sheet/mock'));
jest.mock('react-native-safe-area-context', () => ({ useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }) }));

const TRACK = { _id: 't1', title: 'الإتقان ب', maxStudents: 30, studentCount: 13, teachers: [], status: 'active' } as never;

test('while students load: a skeleton, never «لا يوجد طلاب»', async () => {
  mockLoading = true;
  await render(<TrackStudentsPanel track={TRACK} />);
  expect(screen.queryByText('لا يوجد طلاب مسجّلون بعد')).toBeNull();
  expect(screen.getByTestId('students-loading')).toBeTruthy();
});

test('loaded and truly empty: the empty state', async () => {
  mockLoading = false;
  await render(<TrackStudentsPanel track={TRACK} />);
  expect(screen.getByText('لا يوجد طلاب مسجّلون بعد')).toBeTruthy();
});
