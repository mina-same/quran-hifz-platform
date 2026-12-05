import { cloneElement, isValidElement, useMemo } from 'react';
import { View, StyleSheet } from 'react-native';
import Text from '@/components/ui/Text';
import { useAppTheme } from '@/lib/hooks/useAppTheme';

/** The web NdStatsRow tones (old names gold/blue/red included). */
export type StatTone = '' | 'gold' | 'blue' | 'red' | 'info' | 'danger' | 'success';

export interface StatBoxProps {
  label: string;
  value: string | number;
  sub?: string;
  /** Legacy: an ink colour. Used for the icon only when no `tone` is given. */
  color?: string;
  tone?: StatTone;
  icon?: React.ReactNode;
}

/** One stat of the web's NdStatsRow: icon chip + label, then a big tabular number. */
export default function StatBox({ label, value, sub, color, tone, icon }: StatBoxProps) {
  const theme = useAppTheme();

  const chip = useMemo(() => {
    const map: Record<StatTone, { bg: string; ink: string }> = {
      '': { bg: theme.brandSoft, ink: theme.brand },
      gold: { bg: theme.secondary, ink: theme.goldInk },
      blue: { bg: theme.infoSoft, ink: theme.info },
      info: { bg: theme.infoSoft, ink: theme.info },
      red: { bg: theme.dangerSoft, ink: theme.danger },
      danger: { bg: theme.dangerSoft, ink: theme.danger },
      success: { bg: theme.successSoft, ink: theme.success },
    };
    if (tone !== undefined) return map[tone];
    // Legacy `color` → nearest tone, so old callers land on the new palette.
    if (color === theme.red) return map.danger;
    if (color === theme.blue) return map.info;
    if (color === theme.gold || color === theme.brown) return map.gold;
    if (color === theme.amber) return { bg: theme.warningSoft, ink: theme.warning };
    return map[''];
  }, [theme, tone, color]);

  const styles = useMemo(() => StyleSheet.create({
    box: {
      flexBasis: '47%',
      flexGrow: 1,
      minWidth: 0,
      backgroundColor: theme.card,
      borderRadius: theme.radiusLg,
      borderWidth: 1,
      borderColor: theme.border,
      padding: 14,
      gap: 12,
      justifyContent: 'space-between',
    },
    head: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    icon: { width: 32, height: 32, borderRadius: 8, alignItems: 'center', justifyContent: 'center' },
    label: { flex: 1, fontSize: 13, lineHeight: 20, color: theme.textMuted, fontFamily: theme.fontBold },
    value: { fontSize: 26, lineHeight: 34, fontFamily: theme.fontExtraBold, color: theme.text, fontVariant: ['tabular-nums'] },
    sub: { fontSize: 11, color: theme.textMuted, fontFamily: theme.fontRegular },
  }), [theme]);

  // Recolour a passed Tabler icon to the tone's ink (callers pass any colour today).
  const tinted = isValidElement<{ color?: string; size?: number }>(icon)
    ? cloneElement(icon, { color: chip.ink, size: icon.props.size ?? 17 })
    : icon;

  return (
    <View style={styles.box}>
      <View style={styles.head}>
        {icon ? <View testID="stat-icon" style={[styles.icon, { backgroundColor: chip.bg }]}>{tinted}</View> : null}
        <Text style={styles.label} numberOfLines={2}>{label}</Text>
      </View>
      <View>
        <Text style={styles.value} numberOfLines={1} adjustsFontSizeToFit>{value}</Text>
        {!!sub && <Text style={styles.sub} numberOfLines={1}>{sub}</Text>}
      </View>
    </View>
  );
}
