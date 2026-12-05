import { useMemo } from 'react';
import { View, StyleSheet } from 'react-native';
import Text from '@/components/ui/Text';
import Logo from '@/components/brand/Logo';
import { useAppTheme } from '@/lib/hooks/useAppTheme';

interface Props {
  label: string;
  /** Omit when the tile's body comes from `children` (web feature tiles). */
  value?: string | number;
  sub?: string;
  color?: string;
  icon?: React.ReactNode;
  /** 1 = half-width tile, 2 = full-width tile — mirrors the web BentoTile's span prop. */
  span?: 1 | 2;
  /** The burgundy hero tile (web NdBentoTile `feature`) — one per screen. */
  feature?: boolean;
  /** Small element at the label row's far end (a Badge). */
  badge?: React.ReactNode;
  children?: React.ReactNode;
}

/** Bento tile — the web's NdBentoTile on a phone. Place inside `tileGridStyle`. */
export default function Tile({ label, value, sub, color, icon, span = 1, feature, badge, children }: Props) {
  const theme = useAppTheme();
  const accent = feature ? theme.goldScale[50] : color ?? theme.text;

  const styles = useMemo(() => StyleSheet.create({
    tile: {
      backgroundColor: theme.card,
      borderRadius: theme.radiusLg,
      borderWidth: 1,
      borderColor: theme.border,
      padding: 16,
      gap: 10,
      overflow: 'hidden',
    },
    feature: {
      backgroundColor: theme.deep,
      borderColor: theme.mode === 'dark' ? 'rgba(201,177,131,0.25)' : 'transparent',
    },
    watermark: { position: 'absolute', bottom: -40, left: -28, opacity: 0.12 },
    span1: { flexBasis: '47%', flexGrow: 1 },
    span2: { width: '100%' },
    head: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    label: { flex: 1, fontSize: 13, fontFamily: theme.fontBold, color: theme.textMuted },
    labelFeature: { color: theme.goldScale[300] },
    value: { fontSize: 26, lineHeight: 34, fontFamily: theme.fontExtraBold, fontVariant: ['tabular-nums'] },
    sub: { fontSize: 12, fontFamily: theme.fontRegular, color: theme.textMuted },
    subFeature: { color: 'rgba(251,248,242,0.7)' },
  }), [theme]);

  return (
    <View testID="tile" style={[styles.tile, feature && styles.feature, span === 2 ? styles.span2 : styles.span1]}>
      {feature && (
        <View style={styles.watermark} pointerEvents="none">
          <Logo variant="symbol" tone="gold" height={170} />
        </View>
      )}
      <View style={styles.head}>
        {icon}
        <Text style={[styles.label, feature && styles.labelFeature]} numberOfLines={1}>{label}</Text>
        {badge}
      </View>
      {value !== undefined && value !== '' && (
        <Text style={[styles.value, { color: accent }]} numberOfLines={1}>{value}</Text>
      )}
      {!!sub && <Text style={[styles.sub, feature && styles.subFeature]} numberOfLines={2}>{sub}</Text>}
      {children}
    </View>
  );
}

export const tileGridStyle = { flexDirection: 'row' as const, flexWrap: 'wrap' as const, gap: 12 };
