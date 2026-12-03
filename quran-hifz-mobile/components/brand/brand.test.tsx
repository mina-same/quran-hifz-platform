import { StyleSheet, Text } from 'react-native';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import Loader from './Loader';
import ArchCard from './ArchCard';
import Pattern, { PATTERN_PATHS } from './Pattern';
import { LOGO_SOURCES } from './Logo';
import { usePortalStore } from '@/lib/store/portalStore';

afterEach(async () => {
  await act(async () => usePortalStore.setState({ themeMode: 'light' }));
});

test('Loader shows the colour symbol in light mode', async () => {
  await render(<Loader />);
  expect(screen.getByTestId('brand-logo').props.source).toBe(LOGO_SOURCES['symbol-color']);
  expect(screen.getByLabelText('جارٍ التحميل')).toBeTruthy();
});

test('Loader shows the gold symbol in dark mode', async () => {
  await act(async () => usePortalStore.setState({ themeMode: 'dark' }));
  await render(<Loader />);
  expect(screen.getByTestId('brand-logo').props.source).toBe(LOGO_SOURCES['symbol-gold']);
});

test('Loader tone overrides the mode', async () => {
  await render(<Loader tone="gold" />);
  expect(screen.getByTestId('brand-logo').props.source).toBe(LOGO_SOURCES['symbol-gold']);
});

test('ArchCard rounds its top corners into an arch, capped by archHeight', async () => {
  await render(<ArchCard archHeight={60}><Text>x</Text></ArchCard>);
  const card = screen.getByTestId('arch-card');
  await fireEvent(card, 'layout', { nativeEvent: { layout: { width: 300, height: 200, x: 0, y: 0 } } });
  const s = StyleSheet.flatten(screen.getByTestId('arch-card').props.style);
  expect(s.borderTopLeftRadius).toBe(60);
  expect(s.borderTopRightRadius).toBe(60);
  expect(s.borderBottomLeftRadius).not.toBe(60);
});

test('ArchCard on a narrow card uses half its width', async () => {
  await render(<ArchCard><Text>x</Text></ArchCard>);
  await fireEvent(screen.getByTestId('arch-card'), 'layout', { nativeEvent: { layout: { width: 100, height: 200, x: 0, y: 0 } } });
  expect(StyleSheet.flatten(screen.getByTestId('arch-card').props.style).borderTopLeftRadius).toBe(50);
});

test('Pattern carries the 48 shapes of the brand pattern', () => {
  expect(PATTERN_PATHS).toHaveLength(48);
});

test('Pattern renders without crashing', async () => {
  await render(<Pattern />);
  expect(screen.getByTestId('brand-pattern')).toBeTruthy();
});
