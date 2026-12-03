import { useMemo } from 'react';
import { View, StyleSheet } from 'react-native';
import Text from '@/components/ui/Text';
import { useAppTheme } from '@/lib/hooks/useAppTheme';
import { IconAlertTriangle } from '@tabler/icons-react-native';
import ProgressBar from './ProgressBar';
import Avatar from './Avatar';
import { toAr } from '@/lib/format';

export interface LeaderboardRow {
  id: string;
  name: string;
  value: number;
  max?: number;
  sub?: string;
  /** Text shown instead of the bare value, e.g. "8.5/10" or "92%" (web parity). */
  display?: string;
}

interface Props {
  rows: LeaderboardRow[];
  variant?: 'leader' | 'watch';
}

/** Ranked list with an avatar + inline meter per row — variant 'leader' (top achievers) or 'watch' (needs-attention). */
export default function Leaderboard({ rows, variant = 'leader' }: Props) {
  const theme = useAppTheme();
  const tone = variant === 'leader' ? theme.brand : theme.danger;
  // Web RANK: gold / silver / bronze chips for the top three.
  const dark = theme.mode === 'dark';
  const rankChip = (i: number) =>
    variant === 'watch'
      ? { bg: theme.dangerSoft, ink: theme.danger }
      : i === 0
        ? { bg: theme.goldScale[400], ink: theme.burgundy[950] }
        : i === 1
          ? { bg: dark ? theme.burgundy[800] : theme.muted, ink: dark ? theme.goldScale[100] : theme.textMuted }
          : i === 2
            ? { bg: dark ? theme.surface2 : theme.goldScale[200], ink: theme.goldScale[700] }
            : { bg: theme.surface2, ink: theme.textMuted };

  const styles = useMemo(() => StyleSheet.create({
    list: {},
    row: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 10 },
    rowBorder: { borderTopWidth: 1, borderTopColor: theme.border },
    rank: { width: 30, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center' },
    rankText: { fontSize: 13, fontFamily: theme.fontExtraBold, fontVariant: ['tabular-nums'], textAlign: 'center' },
    info: { flex: 1, gap: 3 },
    name: { fontSize: 14, fontFamily: theme.fontBold, color: theme.text },
    sub: { fontSize: 11, fontFamily: theme.fontCairo, color: theme.textMuted },
    value: { fontSize: 13, fontFamily: theme.fontExtraBold, minWidth: 34, textAlign: 'left', fontVariant: ['tabular-nums'] },
  }), [theme]);

  return (
    <View style={styles.list}>
      {rows.map((row, i) => (
        <View key={row.id} style={[styles.row, i > 0 && styles.rowBorder]}>
          <View testID="rank-chip" style={[styles.rank, { backgroundColor: rankChip(i).bg }]}>
            {variant === 'watch'
              ? <IconAlertTriangle size={15} color={theme.danger} />
              : <Text style={[styles.rankText, { color: rankChip(i).ink }]}>{toAr(i + 1)}</Text>}
          </View>
          <Avatar name={row.name} size={36} />
          <View style={styles.info}>
            <Text style={styles.name} numberOfLines={1}>{row.name}</Text>
            {row.sub && <Text style={styles.sub} numberOfLines={1}>{row.sub}</Text>}
            <ProgressBar value={row.value} max={row.max ?? 100} color={tone} showPercent={false} />
          </View>
          <Text style={[styles.value, { color: tone }]}>{row.display ?? row.value}</Text>
        </View>
      ))}
    </View>
  );
}
