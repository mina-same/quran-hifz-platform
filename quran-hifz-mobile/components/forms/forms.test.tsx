import { StyleSheet } from 'react-native';
import { fireEvent, render, screen } from '@testing-library/react-native';
import FormInput from './FormInput';
import FormTextarea from './FormTextarea';
import { buildTheme } from '@/lib/theme';

const t = buildTheme('light');
const styleOf = (ph: string) => StyleSheet.flatten(screen.getByPlaceholderText(ph).props.style);

test('FormInput rests on the input border, radius 12, height 44', async () => {
  await render(<FormInput placeholder="الاسم" />);
  const s = styleOf('الاسم');
  expect(s.borderColor).toBe(t.input);
  expect(s.borderRadius).toBe(12);
  expect(s.minHeight).toBe(44);
});

test('FormInput shows the gold focus ring while focused, and still calls onFocus/onBlur', async () => {
  const onFocus = jest.fn();
  const onBlur = jest.fn();
  await render(<FormInput placeholder="الاسم" onFocus={onFocus} onBlur={onBlur} />);
  await fireEvent(screen.getByPlaceholderText('الاسم'), 'focus');
  expect(styleOf('الاسم').borderColor).toBe(t.ring);
  expect(styleOf('الاسم').borderWidth).toBe(2);
  expect(onFocus).toHaveBeenCalled();
  await fireEvent(screen.getByPlaceholderText('الاسم'), 'blur');
  expect(styleOf('الاسم').borderColor).toBe(t.input);
  expect(onBlur).toHaveBeenCalled();
});

test('FormInput error border is danger, even when focused', async () => {
  await render(<FormInput placeholder="x" error />);
  await fireEvent(screen.getByPlaceholderText('x'), 'focus');
  expect(styleOf('x').borderColor).toBe(t.danger);
});

test('FormTextarea gets the same focus ring', async () => {
  await render(<FormTextarea placeholder="ملاحظات" />);
  await fireEvent(screen.getByPlaceholderText('ملاحظات'), 'focus');
  expect(styleOf('ملاحظات').borderColor).toBe(t.ring);
});
