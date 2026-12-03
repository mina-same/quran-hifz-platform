import { StyleSheet } from 'react-native';
import { render, screen } from '@testing-library/react-native';
import Text from './Text';
import { buildTheme } from '@/lib/theme';

function familyOf(label: string) {
  return StyleSheet.flatten(screen.getByText(label).props.style).fontFamily;
}

test('defaults to Almarai regular', async () => {
  await render(<Text>a</Text>);
  expect(familyOf('a')).toBe('Almarai_400Regular');
});

test('weight="bold" picks the bold family', async () => {
  await render(<Text weight="bold">b</Text>);
  expect(familyOf('b')).toBe('Almarai_700Bold');
});

test('weight wins over a style fontWeight', async () => {
  await render(<Text weight="extrabold" style={{ fontWeight: '700' }}>c</Text>);
  expect(familyOf('c')).toBe('Almarai_800ExtraBold');
});

test('a style fontWeight alone still renders bold (Android ignores fontWeight)', async () => {
  await render(<Text style={{ fontWeight: '700' }}>d</Text>);
  expect(familyOf('d')).toBe('Almarai_700Bold');
});

test('legacy theme.fontCairoBold resolves to Almarai bold', async () => {
  await render(<Text style={{ fontFamily: buildTheme('light').fontCairoBold }}>e</Text>);
  expect(familyOf('e')).toBe('Almarai_700Bold');
});
