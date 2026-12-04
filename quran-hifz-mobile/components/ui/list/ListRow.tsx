import { useState, type ReactNode } from 'react';
import { View, StyleSheet } from 'react-native';
import { IconChevronLeft } from '@tabler/icons-react-native';
import Text from '@/components/ui/Text';
import Pressable from '@/components/ui/Pressable';
import Avatar from '@/components/ui/Avatar';
import { useAppTheme } from '@/lib/hooks/useAppTheme';
import { textStart } from '@/lib/theme';

/**
 * One compact list row (≥64pt): avatar, title, one line of context, an optional
 * trailing badge/value, and a chevron when it opens something. Long-press for
 * the row's actions (edit/delete) instead of buttons on every row.
 */
export default function ListRow({ title, subtitle, leading, trailing, onPress, onLongPress, divider }: {
  title: string;
  subtitle?: string;
  leading?: ReactNode;
  trailing?: ReactNode;
  onPress?: () => void;
  onLongPress?: () => void;
  divider?: boolean;
}) {
  const theme = useAppTheme();
  const [pressed, setPressed] = useState(false);
  return (
    <Pressable
      haptic={onPress ? 'select' : 'none'}
      disabled={!onPress && !onLongPress}
      accessibilityRole="button"
      accessibilityLabel={subtitle ? `${title}، ${subtitle}` : title}
      accessibilityHint={onLongPress ? 'اضغط مطولاً لمزيد من الخيارات' : undefined}
      onPress={onPress}
      onLongPress={onLongPress}
      delayLongPress={350}
      onPressIn={() => setPressed(true)}
      onPressOut={() => setPressed(false)}
      // Plain array, never `style={({ pressed }) => …}`: NativeWind's JSX interop
      // drops function styles on native and the row stacks vertically (cerebrum).
      style={[styles.row, divider && { borderTopWidth: 1, borderTopColor: theme.border }, pressed && { backgroundColor: theme.surface2 }]}
    >
      {leading ?? <Avatar name={title} size={42} />}
      <View style={styles.body}>
        <Text style={{ fontSize: 15, fontFamily: theme.fontBold, color: theme.text, textAlign: textStart }} numberOfLines={1}>{title}</Text>
        {subtitle ? (
          <Text style={{ fontSize: 12, fontFamily: theme.fontRegular, color: theme.textMuted, marginTop: 2, textAlign: textStart }} numberOfLines={1}>{subtitle}</Text>
        ) : null}
      </View>
      {trailing}
      {onPress ? <IconChevronLeft size={18} color={theme.textMuted} /> : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 64, paddingHorizontal: 16, paddingVertical: 10 },
  body: { flex: 1, minWidth: 0 },
});
