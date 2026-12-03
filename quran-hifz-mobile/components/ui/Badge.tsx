import { useMemo } from 'react';
import { View, StyleSheet, type StyleProp, type ViewStyle } from 'react-native';
import Text from '@/components/ui/Text';
import { useAppTheme } from '@/lib/hooks/useAppTheme';

/** Old tone names + the web NdBadge tones. */
export type BadgeVariant =
  | 'green' | 'gold' | 'red' | 'blue' | 'gray' | 'brown'
  | 'brand' | 'success' | 'warning' | 'danger' | 'info';

function toneOf(theme: ReturnType<typeof useAppTheme>, v: BadgeVariant): { bg: string; text: string } {
  switch (v) {
    case 'brand':   return { bg: theme.brandSoft, text: theme.brand };
    case 'warning': return { bg: theme.warningSoft, text: theme.warning };
    case 'success': return theme.tone.green;
    case 'danger':  return theme.tone.red;
    case 'info':    return theme.tone.blue;
    case 'brown':   return theme.tone.gold;
    default:        return theme.tone[v];
  }
}

interface Props {
  label: string;
  variant?: BadgeVariant;
  /**
   * A chip is one line by default: a long label (a full special-track title, a
   * masjid name) ellipsizes instead of running off the edge of a phone screen.
   */
  numberOfLines?: number;
  style?: StyleProp<ViewStyle>;
}

export default function Badge({ label, variant = 'gray', numberOfLines = 1, style }: Props) {
  const theme = useAppTheme();
  // Soft background + ink text per tone, in BOTH modes (web NdBadge).
  const v = toneOf(theme, variant);

  const styles = useMemo(() => StyleSheet.create({
    badge: {
      borderRadius: theme.radiusFull,
      paddingHorizontal: 10,
      paddingVertical: 2,
      alignSelf: 'flex-start',
      // Shrink before overflowing: only bites when the row runs out of width.
      flexShrink: 1,
      maxWidth: '100%',
    },
    text: {
      fontSize: 12,
      lineHeight: 20,
      fontFamily: theme.fontBold,
    },
  }), [theme]);

  return (
    <View style={[styles.badge, { backgroundColor: v.bg }, style]}>
      <Text style={[styles.text, { color: v.text }]} numberOfLines={numberOfLines}>{label}</Text>
    </View>
  );
}
