import { View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import Text from '@/components/ui/Text';
import { useAppTheme } from '@/lib/hooks/useAppTheme';
import { toAr } from '@/lib/format';

/** Web NdGoalRing: a ring filled to value/target in series-2 (gold), number in the middle. */
export default function GoalRing({
  value,
  target,
  label,
  sub,
  size = 160,
}: {
  value: number;
  target: number;
  label: string;
  sub?: string;
  size?: number;
}) {
  const theme = useAppTheme();
  const stroke = 14;
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const pct = Math.max(0, Math.min(1, target > 0 ? value / target : 0));
  return (
    <View style={{ width: size, height: size, alignSelf: 'center' }}>
      <Svg width={size} height={size} style={{ transform: [{ rotate: '-90deg' }] }}>
        <Circle cx={size / 2} cy={size / 2} r={r} stroke={theme.surface2} strokeWidth={stroke} fill="none" />
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          stroke={theme.series[1]}
          strokeWidth={stroke}
          fill="none"
          strokeLinecap="round"
          strokeDasharray={`${c * pct} ${c}`}
        />
      </Svg>
      <View style={{ position: 'absolute', inset: 0, alignItems: 'center', justifyContent: 'center' }}>
        <Text weight="extrabold" style={{ fontSize: 28, color: theme.text, fontVariant: ['tabular-nums'], textAlign: 'center' }}>
          {toAr(value)}
          <Text weight="bold" style={{ fontSize: 15, color: theme.textMuted }}>{` / ${toAr(target)}`}</Text>
        </Text>
        <Text style={{ fontSize: 12, color: theme.textMuted, textAlign: 'center' }}>{sub ?? label}</Text>
      </View>
    </View>
  );
}
