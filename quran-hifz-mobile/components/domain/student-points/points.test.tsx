import { act, render, screen } from '@testing-library/react-native';
import { levelsFor } from './levels';
import StudentPoints from '@/app/(portal)/student/points';
import { usePortalStore } from '@/lib/store/portalStore';

jest.mock('react-native-safe-area-context', () => {
  const { View } = require('react-native');
  return { SafeAreaView: View, useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }) };
});
jest.mock('@/lib/queries/rankings', () => ({
  ...jest.requireActual('@/lib/queries/rankings'),
  useMyRanking: () => ({ data: { me: { points: 312, avg10: 8.4, days: 9, rankInTrack: 3, trackSize: 13, rankInSection: 20, sectionSize: 90, trackTitle: 'الإتقان ب' }, track: [], section: [] }, isLoading: false }),
}));
jest.mock('@/lib/queries/evaluations', () => ({
  useEvaluations: () => ({ data: [
    { _id: 'e1', student: 's1', date: '2026-12-01', attendanceStatus: 'حاضر', total: 9, totalMax: 10 },
    { _id: 'e2', student: 's1', date: '2026-12-03', attendanceStatus: 'غائب', total: 0, totalMax: 10 },
  ], isLoading: false }),
}));

test('levelsFor: current level from real points, earlier levels full, later empty', () => {
  const { current, levels } = levelsFor(312);
  expect(current.label).toBe('ناشط');
  expect(levels.map((l) => l.pct)).toEqual([100, 45, 0, 0, 0]);
  expect(levelsFor(1200).current.label).toBe('حافظ');
});

test('points page shows the student’s real numbers and evaluation history — no sample data', async () => {
  await act(async () => usePortalStore.setState({ authUser: { role: 'student', profileId: 's1', name: 'x' } } as never));
  await render(<StudentPoints />);
  expect(screen.getByText('٣١٢')).toBeTruthy();
  expect(screen.getByText('٣ من ١٣')).toBeTruthy();
  expect(screen.getAllByText('ناشط').length).toBeGreaterThan(0);
  expect(screen.getByText('+٩')).toBeTruthy();
  expect(screen.getByText('غياب')).toBeTruthy();
  expect(screen.queryByText('حضور حلقة الفجر')).toBeNull();
  expect(screen.queryByText('٧٤٠')).toBeNull();
});

test('store balance is the student’s real points, and affordability follows it', async () => {
  const StudentStore = require('@/app/(portal)/student/store').default;
  await render(<StudentStore />);
  expect(screen.getByText('٣١٢ نقطة')).toBeTruthy();
  expect(screen.queryByText(/740/)).toBeNull();
  expect(screen.getByText(/تحتاج ٣٨ نقطة/)).toBeTruthy(); // 350-pt item: 350 − 312
});
