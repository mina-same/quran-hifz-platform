import { StyleSheet } from 'react-native';
import { render, screen } from '@testing-library/react-native';
import DeepSurface from './DeepSurface';
import Onboarding from '@/app/onboarding';

jest.mock('expo-router', () => ({ useRouter: () => ({ replace: jest.fn(), push: jest.fn() }) }));
jest.mock('react-native-safe-area-context', () => {
  const { View } = require('react-native');
  return { SafeAreaView: View, useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }) };
});

const bg = (id: string) => (StyleSheet.flatten(screen.getByTestId(id).props.style) as { backgroundColor?: string }).backgroundColor;

test('default deep surface stays on the near-black `deeper` (login, lock, picker unchanged)', async () => {
  await render(<DeepSurface testID="s" />);
  expect(bg('s')).toBe('#2e1419');
});

test('lifted surface uses the warmer `deep` maroon', async () => {
  await render(<DeepSurface lifted testID="s" />);
  expect(bg('s')).toBe('#47222b');
});

test('onboarding uses the lifted surface', async () => {
  await render(<Onboarding />);
  expect(bg('onboarding-surface')).toBe('#47222b');
});
