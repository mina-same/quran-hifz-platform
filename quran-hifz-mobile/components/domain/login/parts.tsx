import { View, StyleSheet, TextInput, type TextInputProps } from 'react-native';
import Text from '@/components/ui/Text';
import {
  IconAlertCircle,
  IconCalendarCheck,
  IconReportAnalytics,
  IconShieldLock,
} from '@tabler/icons-react-native';
import type {  } from '@/lib/queries/parent';
import { useFieldFocus } from '@/components/forms/useFieldFocus';

import { type AppTheme } from './styles';

export type FormData = { email: string; password: string };
/** Web NdLoginPage's TRUST row, under the card. */
export const TRUST = [
  { Icon: IconCalendarCheck, text: 'متابعة يومية' },
  { Icon: IconReportAnalytics, text: 'تقارير فورية' },
  { Icon: IconShieldLock, text: 'حساب آمن' },
];

/** Icon-led input with the web focus ring (NdIconInput / NdPasswordInput). */
export function LoginField({
  theme, icon, error: hasError, trailing, ...input
}: TextInputProps & { theme: AppTheme; icon: React.ReactNode; error?: boolean; trailing?: React.ReactNode }) {
  const { border, handlers } = useFieldFocus(theme, { error: hasError, onFocus: input.onFocus, onBlur: input.onBlur, padH: 14, padV: 0 });
  return (
    <View style={[fieldStyles.wrap, { backgroundColor: theme.card }, border]}>
      {icon}
      <TextInput
        {...input}
        {...handlers}
        selectionColor={theme.ring}
        placeholderTextColor={theme.textMuted}
        style={[fieldStyles.input, { color: theme.text, fontFamily: theme.fontRegular }]}
      />
      {trailing}
    </View>
  );
}

const fieldStyles = StyleSheet.create({
  wrap: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 48, borderRadius: 12 },
  input: { flex: 1, fontSize: 15, textAlign: 'right', paddingVertical: 12 },
});


export function FieldError({ theme, text }: { theme: AppTheme; text?: string }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
      <IconAlertCircle size={14} color={theme.danger} />
      <Text style={{ fontSize: 12, color: theme.danger, fontFamily: theme.fontRegular }}>{text}</Text>
    </View>
  );
}
