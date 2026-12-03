import { useMemo } from 'react';
import { TextInput, StyleSheet, TextInputProps } from 'react-native';
import { useAppTheme } from '@/lib/hooks/useAppTheme';
import { useFieldFocus } from './useFieldFocus';

interface Props extends TextInputProps {
  rows?: number;
  error?: boolean;
}

export default function FormTextarea({ rows = 4, error, style, onFocus, onBlur, ...rest }: Props) {
  const theme = useAppTheme();

  const styles = useMemo(() => StyleSheet.create({
    textarea: {
      borderRadius: theme.radiusSm,
      paddingHorizontal: 12,
      paddingVertical: 10,
      fontSize: 14,
      fontFamily: theme.fontRegular,
      color: theme.text,
      backgroundColor: theme.inputBg,
      textAlign: 'right',
    },
  }), [theme]);
  const field = useFieldFocus(theme, { error, onFocus, onBlur, padH: 12, padV: 10 });

  return (
    <TextInput
      multiline
      numberOfLines={rows}
      textAlignVertical="top"
      style={[styles.textarea, { minHeight: rows * 22 }, field.border, style]}
      textAlign="right"
      placeholderTextColor={theme.textMuted}
      selectionColor={theme.ring}
      keyboardAppearance={theme.mode === 'dark' ? 'dark' : 'light'}
      {...rest}
      {...field.handlers}
    />
  );
}
