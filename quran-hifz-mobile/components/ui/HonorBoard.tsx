import { useMemo } from 'react';
import { View, StyleSheet } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { IconCrown, IconMedal, IconMedal2 } from '@tabler/icons-react-native';
import Text from '@/components/ui/Text';
import Avatar from '@/components/ui/Avatar';
import ArchCard from '@/components/brand/ArchCard';
import { useAppTheme } from '@/lib/hooks/useAppTheme';
import { toAr } from '@/lib/format';

export interface HonorRow {
  id: string;
  name: string;
  value: number | string;
  subtitle?: string;
}

interface Props {
  /** Exactly the top 3, already sorted best-first. Degrades gracefully with fewer than 3. */
  top3: HonorRow[];
}

const STEP_H = [112, 80, 56]; // rank1, rank2, rank3
const ICONS = [IconCrown, IconMedal, IconMedal2];

/**
 * Web NdHonorBoard: podium steps are mihrab arches. Displayed as
 * [rank2, rank1, rank3] so with RTL row layout rank 1 lands centre; the rank
 * comes from the ORIGINAL sorted index, never the display index.
 */
export default function HonorBoard({ top3 }: Props) {
  const theme = useAppTheme();
  const dark = theme.mode === 'dark';

  const styles = useMemo(() => StyleSheet.create({
    row: { flexDirection: 'row', alignItems: 'flex-end', gap: 10, paddingTop: 8 },
    col: { flex: 1, alignItems: 'center', gap: 4 },
    name: { fontSize: 13, fontFamily: theme.fontExtraBold, color: theme.text, textAlign: 'center', marginTop: 6 },
    sub: { fontSize: 11, fontFamily: theme.fontRegular, color: theme.textMuted, textAlign: 'center' },
    value: { fontSize: 13, fontFamily: theme.fontExtraBold, color: theme.goldInk, fontVariant: ['tabular-nums'] },
    step: { width: '100%', marginTop: 8, borderBottomLeftRadius: 6, borderBottomRightRadius: 6 },
    stepFill: { flex: 1, alignItems: 'center', paddingTop: 14 },
    stepNum: { fontSize: 22, fontFamily: theme.fontExtraBold },
  }), [theme]);

  if (top3.length === 0) return null;
  const display = top3.length === 3 ? [top3[1], top3[0], top3[2]] : top3;

  const stepColors = (rank: number): { colors: [string, string]; ink: string } =>
    rank === 0
      ? dark
        ? { colors: [theme.goldScale[400], theme.goldScale[600]], ink: theme.burgundy[950] }
        : { colors: [theme.burgundy[600], theme.burgundy[800]], ink: theme.goldScale[300] }
      : dark
        ? { colors: [theme.brandSoft, theme.surface2], ink: theme.goldScale[300] }
        : { colors: [theme.goldScale[200], theme.goldScale[100]], ink: theme.goldScale[700] };

  return (
    <View style={styles.row}>
      {display.map((row) => {
        const rank = top3.indexOf(row);
        const Icon = ICONS[rank] ?? IconMedal2;
        const step = stepColors(rank);
        return (
          <View key={row.id} style={styles.col}>
            <Icon size={rank === 0 ? 28 : 22} color={theme.goldScale[500]} />
            <Avatar name={row.name} size={rank === 0 ? 60 : 46} />
            <Text testID="podium-name" style={styles.name} numberOfLines={2}>{row.name}</Text>
            {row.subtitle ? <Text style={styles.sub} numberOfLines={1}>{row.subtitle}</Text> : null}
            <Text style={styles.value}>{typeof row.value === 'number' ? toAr(row.value) : row.value}</Text>
            <ArchCard archHeight={40} style={[styles.step, { height: STEP_H[rank] ?? 56 }]}>
              <LinearGradient colors={step.colors} style={styles.stepFill}>
                <Text style={[styles.stepNum, { color: step.ink }]}>{toAr(rank + 1)}</Text>
              </LinearGradient>
            </ArchCard>
          </View>
        );
      })}
    </View>
  );
}
