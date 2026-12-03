import { StyleSheet } from 'react-native';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { toAr, studentsWord, splitHalqaTitle } from '@/lib/format';
import JuzGrid from './JuzGrid';
import GoalRing from './GoalRing';
import Timeline from './Timeline';
import RewardCard from './RewardCard';
import HalqaCard from './HalqaCard';
import HonorBoard from './HonorBoard';
import Leaderboard from './Leaderboard';
import { buildTheme } from '@/lib/theme';

const t = buildTheme('light');
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const bg = (el: { props: Record<string, any> }) => StyleSheet.flatten(el.props.style)?.backgroundColor;

test('toAr converts western digits to Arabic-Indic', () => {
  expect(toAr(2025)).toBe('٢٠٢٥');
  expect(toAr('3/10')).toBe('٣/١٠');
});

test('studentsWord follows Arabic counted-noun rules', () => {
  expect(studentsWord(1)).toBe('طالب واحد');
  expect(studentsWord(2)).toBe('طالبان');
  expect(studentsWord(7)).toBe('٧ طلاب');
  expect(studentsWord(12)).toBe('١٢ طالباً');
});

test('splitHalqaTitle drops a repeated place from the title', () => {
  expect(splitHalqaTitle('حلقة عمر - جامع العماير', 'جامع العماير')).toEqual({ name: 'حلقة عمر', place: 'جامع العماير' });
  expect(splitHalqaTitle('حلقة عمر', 'أونلاين')).toEqual({ name: 'حلقة عمر', place: 'أونلاين' });
});

test('JuzGrid colours each juz by state: done, review, current, todo', async () => {
  await render(<JuzGrid done={[1, 2]} review={[2]} current={3} />);
  expect(bg(screen.getByLabelText('الجزء ١: محفوظ'))).toBe(t.primary);
  expect(bg(screen.getByLabelText('الجزء ٢: يحتاج مراجعة'))).toBe(t.warningSoft);
  expect(bg(screen.getByLabelText('الجزء ٣: يحفظه الآن'))).toBe(t.secondary);
  expect(bg(screen.getByLabelText('الجزء ٤: لم يبدأ'))).toBe(t.surface2);
  expect(screen.getAllByLabelText(/^الجزء /)).toHaveLength(30);
});

test('GoalRing shows value over target in Arabic digits', async () => {
  await render(<GoalRing value={3} target={5} label="الختمات" />);
  expect(screen.getByText(/٣/)).toBeTruthy();
  expect(screen.getByText(/\/ ٥/)).toBeTruthy();
  expect(screen.getByText('الختمات')).toBeTruthy();
});

test('Timeline lists every item with its meta', async () => {
  await render(
    <Timeline items={[
      { id: 'a', title: 'حفظ سورة الملك', meta: 'أمس' },
      { id: 'b', title: 'غياب', meta: 'الأحد', tone: 'danger', body: 'بعذر' },
    ]} />,
  );
  expect(screen.getByText('حفظ سورة الملك')).toBeTruthy();
  expect(screen.getByText('الأحد')).toBeTruthy();
  expect(screen.getByText('بعذر')).toBeTruthy();
});

test('RewardCard: enough points → available and redeemable', async () => {
  const onRedeem = jest.fn();
  await render(<RewardCard title="مصحف" cost={50} balance={80} onRedeem={onRedeem} />);
  expect(screen.getByText('متاح لك')).toBeTruthy();
  await fireEvent.press(screen.getByText('استبدال'));
  expect(onRedeem).toHaveBeenCalled();
});

test('RewardCard: short of points → says how many are missing, button disabled', async () => {
  const onRedeem = jest.fn();
  await render(<RewardCard title="مصحف" cost={50} balance={20} onRedeem={onRedeem} />);
  expect(screen.getByText('ينقصك ٣٠ نقطة')).toBeTruthy();
  await fireEvent.press(screen.getByText('ادّخر نقاطك'));
  expect(onRedeem).not.toHaveBeenCalled();
});

test('HalqaCard shows the name without the repeated place, the student count, and opens on press', async () => {
  const onOpen = jest.fn();
  await render(<HalqaCard title="حلقة عمر - جامع العماير" place="جامع العماير" students={12} onOpen={onOpen} />);
  expect(screen.getByText('حلقة عمر')).toBeTruthy();
  expect(screen.getByText('جامع العماير')).toBeTruthy();
  expect(screen.getByText('١٢ طالباً')).toBeTruthy();
  await fireEvent.press(screen.getByText('حلقة عمر'));
  expect(onOpen).toHaveBeenCalled();
});

test('HonorBoard puts rank 1 in the middle column', async () => {
  await render(<HonorBoard top3={[{ id: '1', name: 'الأول', value: 10 }, { id: '2', name: 'الثاني', value: 9 }, { id: '3', name: 'الثالث', value: 8 }]} />);
  const names = screen.getAllByTestId('podium-name').map((n) => n.props.children);
  expect(names).toEqual(['الثاني', 'الأول', 'الثالث']);
});

test('Leaderboard rank 1 chip is gold, watch rows are danger', async () => {
  await render(<Leaderboard rows={[{ id: 'a', name: 'سعد', value: 90 }]} />);
  expect(bg(screen.getByTestId('rank-chip'))).toBe(t.goldScale[400]);
  await render(<Leaderboard variant="watch" rows={[{ id: 'a', name: 'سعد', value: 30 }]} />);
  expect(bg(screen.getByTestId('rank-chip'))).toBe(t.dangerSoft);
});
