import { useMemo } from 'react';
import { View, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import { IconChevronRight } from '@tabler/icons-react-native';
import Text from '@/components/ui/Text';
import Pressable from '@/components/ui/Pressable';
import { useAppTheme } from '@/lib/hooks/useAppTheme';

/**
 * Web NdTopbar on a phone: optional back chevron, icon chip, small crumb over
 * an 18 extrabold title, actions at the far end. Sits INSIDE the screen's
 * SafeAreaView (it adds no inset of its own).
 */
export default function ScreenHeader({
  title,
  subtitle,
  icon,
  back,
  actions,
}: {
  title: string;
  /** Small line above the title (web `crumb`). */
  subtitle?: string;
  /** Receives the brand ink colour. */
  icon?: (color: string) => React.ReactNode;
  back?: boolean;
  actions?: React.ReactNode;
}) {
  const theme = useAppTheme();
  const router = useRouter();
  const s = useMemo(() => StyleSheet.create({
    bar: {
      minHeight: 56,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
      paddingHorizontal: theme.pagePadding,
      paddingVertical: 8,
      backgroundColor: theme.card,
      borderBottomWidth: 1,
      borderBottomColor: theme.border,
    },
    back: {
      width: 36, height: 36, borderRadius: 10,
      alignItems: 'center', justifyContent: 'center',
      borderWidth: 1, borderColor: theme.border,
    },
    chip: {
      width: 36, height: 36, borderRadius: 12,
      alignItems: 'center', justifyContent: 'center',
      backgroundColor: theme.brandSoft,
    },
    titles: { flex: 1, minWidth: 0 },
    crumb: { fontSize: 12, color: theme.textMuted, fontFamily: theme.fontRegular },
    title: { fontSize: 18, lineHeight: 26, color: theme.text, fontFamily: theme.fontExtraBold },
    actions: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  }), [theme]);

  return (
    <View style={s.bar}>
      {back ? (
        <Pressable accessibilityRole="button" accessibilityLabel="رجوع" hitSlop={8} onPress={() => router.back()} style={s.back}>
          <IconChevronRight size={20} color={theme.text} />
        </Pressable>
      ) : null}
      {icon ? <View style={s.chip}>{icon(theme.brand)}</View> : null}
      <View style={s.titles}>
        {subtitle ? <Text style={s.crumb} numberOfLines={1}>{subtitle}</Text> : null}
        <Text accessibilityRole="header" style={s.title} numberOfLines={1}>{title}</Text>
      </View>
      {actions ? <View style={s.actions}>{actions}</View> : null}
    </View>
  );
}
