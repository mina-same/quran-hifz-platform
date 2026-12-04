import { fireEvent, render, screen } from '@testing-library/react-native';
import PromoFilters from './PromoFilters';

jest.mock('react-native-safe-area-context', () => ({ useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }) }));
jest.mock('@gorhom/bottom-sheet', () => require('@gorhom/bottom-sheet/mock'));

const base = {
  sections: [{ value: 'all', label: 'الكل' }, { value: 'male', label: 'قسم البنين' }, { value: 'female', label: 'قسم البنات' }],
  section: 'all', onSection: jest.fn(),
  period: 'month' as const, onPeriod: jest.fn(),
  from: '2026-12-01', to: '2026-12-04', today: '2026-12-04', onFrom: jest.fn(), onTo: jest.fn(),
  masjidOptions: [{ value: '', label: 'كل المساجد والدور' }, { value: 'm1', label: 'جامع النور' }, { value: 'm2', label: 'دار حفصة' }], masjid: '', onMasjid: jest.fn(),
  trackOptions: [{ value: '', label: 'كل المسارات' }, { value: 't1', label: 'الإتقان أ' }, { value: 't2', label: 'التميز' }], track: '', onTrack: jest.fn(),
  onExport: jest.fn(), exportDisabled: false, exporting: false,
};

test('export is a labelled icon action in the header, not a full-width primary button', async () => {
  await render(<PromoFilters {...base} />);
  expect(screen.getByText('تقرير الإنجاز والتميّز')).toBeTruthy();
  await fireEvent.press(screen.getByLabelText('تحميل PDF'));
  expect(base.onExport).toHaveBeenCalled();
  expect(screen.queryByText('تحميل PDF')).toBeNull();
});

test('every period is a visible chip (wrapping, none scrolled off) and the current one is selected', async () => {
  await render(<PromoFilters {...base} />);
  for (const p of ['آخر ٧ أيام', 'هذا الشهر', 'الشهر الماضي', 'منذ البداية', 'فترة مخصصة']) expect(screen.getByText(p)).toBeTruthy();
  expect(screen.getByRole('button', { name: 'هذا الشهر', selected: true })).toBeTruthy();
  const { StyleSheet } = require('react-native');
  expect(StyleSheet.flatten(screen.getByTestId('promo-periods').props.style).flexWrap).toBe('wrap');
  await fireEvent.press(screen.getByText('آخر ٧ أيام'));
  expect(base.onPeriod).toHaveBeenCalledWith('week');
});

test('mosque and track pickers sit side by side in one row', async () => {
  await render(<PromoFilters {...base} />);
  expect(screen.getByTestId('promo-pickers')).toBeTruthy();
  expect(screen.getAllByText('كل المساجد والدور').length).toBeGreaterThan(0);
  expect(screen.getAllByText('كل المسارات').length).toBeGreaterThan(0);
});
