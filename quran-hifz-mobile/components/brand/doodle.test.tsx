import { render, screen } from '@testing-library/react-native';
import Doodle, { DOODLES } from './Doodle';
import Empty from '@/components/ui/Empty';

test('all 11 web doodles exist (same names as quran-hifz/src/redesign/components/doodles.tsx)', () => {
  expect(Object.keys(DOODLES).sort()).toEqual(
    ['award', 'book', 'box', 'calendar', 'chart', 'clipboard', 'message', 'mic', 'mosque', 'people', 'search'],
  );
});

test('Doodle renders the named illustration', async () => {
  await render(<Doodle name="people" />);
  expect(screen.getByTestId('doodle-people', { includeHiddenElements: true })).toBeTruthy();
});

test('Empty shows the web doodle (default «box»), not an icon in an arch', async () => {
  await render(<Empty title="لا يوجد طلاب" doodle="people" />);
  expect(screen.getByTestId('doodle-people', { includeHiddenElements: true })).toBeTruthy();
  await render(<Empty title="فارغ" />);
  expect(screen.getByTestId('doodle-box', { includeHiddenElements: true })).toBeTruthy();
});
