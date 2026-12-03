import { useMemo } from 'react';
import { View, StyleSheet } from 'react-native';
import Text from '@/components/ui/Text';
import { useAppTheme } from '@/lib/hooks/useAppTheme';

interface Props {
  value: number;
  max?: number;
  label?: string;
  color?: string;
  showPercent?: boolean;
}

export default function ProgressBar({ value, max = 100, label, color, showPercent = true }: Props) {
  const theme = useAppTheme();
  const fill = color ?? theme.brand;
  const pct = Math.min(100, Math.round((value / max) * 100));

  const styles = useMemo(() => StyleSheet.create({
    wrapper: { gap: 4 },
    row: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
    },
    label: {
      fontSize: 12,
      color: theme.textMuted,
      fontFamily: theme.fontCairo,
    },
    pct: {
      fontSize: 12,
      color: theme.text,
      fontFamily: theme.fontBold,
      fontVariant: ['tabular-nums'],
    },
    track: {
      height: 8,
      backgroundColor: theme.surface2,
      borderRadius: theme.radiusFull,
      overflow: 'hidden',
    },
    fill: {
      height: '100%',
      borderRadius: theme.radiusFull,
    },
  }), [theme]);

  return (
    <View style={styles.wrapper}>
      {(label || showPercent) && (
        <View style={styles.row}>
          {label && <Text style={styles.label}>{label}</Text>}
          {showPercent && <Text style={styles.pct}>{pct}%</Text>}
        </View>
      )}
      <View testID="progress-track" style={styles.track}>
        <View testID="progress-fill" style={[styles.fill, { width: `${pct}%`, backgroundColor: fill }]} />
      </View>
    </View>
  );
}
