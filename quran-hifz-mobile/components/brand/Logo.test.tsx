import { StyleSheet } from 'react-native';
import { render, screen } from '@testing-library/react-native';
import Logo, { LOGO_SOURCES } from './Logo';

function img() {
  return screen.getByTestId('brand-logo');
}

test('horizontal logo keeps the artwork aspect ratio (width = height × 1414/480)', async () => {
  await render(<Logo height={30} />);
  const s = StyleSheet.flatten(img().props.style);
  expect(s.height).toBe(30);
  expect(Math.abs(s.width - (30 * 1414) / 480)).toBeLessThanOrEqual(1);
});

test('gold tone uses the gold artwork', async () => {
  await render(<Logo tone="gold" />);
  expect(img().props.source).toBe(LOGO_SOURCES['horizontal-gold']);
});

test('symbol is decorative: no accessibility label', async () => {
  await render(<Logo variant="symbol" />);
  expect(img().props.accessibilityLabel).toBeUndefined();
  expect(img().props.source).toBe(LOGO_SOURCES['symbol-color']);
});

test('the full logo is labelled with the association name', async () => {
  await render(<Logo variant="stacked" />);
  expect(img().props.accessibilityLabel).toBe('جمعية تحفيظ القرآن بالعماير');
});
