import { useMemo } from 'react';
import { TextInput, StyleSheet, TextInputProps } from 'react-native';
import { useAppTheme } from '@/lib/hooks/useAppTheme';
import { useFieldFocus } from './useFieldFocus';

interface Props extends TextInputProps {
  error?: boolean;
}

export default function FormInput({ error, style, onFocus, onBlur, ...rest }: Props) {
  const theme = useAppTheme();

  const styles = useMemo(() => StyleSheet.create({
    input: {
      borderRadius: theme.radiusSm,
      paddingHorizontal: 12,
      paddingVertical: 12,
      minHeight: 44,
      fontSize: 14,
      fontFamily: theme.fontRegular,
      color: theme.text,
      backgroundColor: theme.inputBg,
      textAlign: 'right',
    },
  }), [theme]);
  const field = useFieldFocus(theme, { error, onFocus, onBlur, padH: 12, padV: 12 });

  return (
    <TextInput
      style={[styles.input, field.border, style]}
      textAlign="right"
      placeholderTextColor={theme.textMuted}
      // Without this the OS draws a black caret and black selection on the dark field.
      selectionColor={theme.ring}
      keyboardAppearance={theme.mode === 'dark' ? 'dark' : 'light'}
      {...rest}
      {...field.handlers}
    />
  );
}
