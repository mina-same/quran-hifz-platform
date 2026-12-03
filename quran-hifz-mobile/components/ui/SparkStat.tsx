import { useState } from 'react';
import { View } from 'react-native';
import Svg, { Polyline } from 'react-native-svg';
import Text from '@/components/ui/Text';
import { useAppTheme } from '@/lib/hooks/useAppTheme';

/** Web NdSparkStat: label, big number, and a trend line in series-1. */
export default function SparkStat({ label, value, data }: { label: string; value: string; data: number[] }) {
  const theme = useAppTheme();
  const [w, setW] = useState(0);
  const h = 36;
  const max = Math.max(...data, 1);
  const min = Math.min(...data, 0);
  const span = max - min || 1;
  const pts = data
    .map((d, i) => `${data.length > 1 ? (i / (data.length - 1)) * w : w / 2},${h - ((d - min) / span) * (h - 4) - 2}`)
    .join(' ');
  return (
    <View
      style={{ backgroundColor: theme.card, borderRadius: theme.radiusLg, borderWidth: 1, borderColor: theme.border, padding: 14, gap: 6 }}
    >
      <Text weight="bold" style={{ fontSize: 13, color: theme.textMuted }} numberOfLines={1}>{label}</Text>
      <Text weight="extrabold" style={{ fontSize: 24, color: theme.text, fontVariant: ['tabular-nums'] }}>{value}</Text>
      <View style={{ height: h }} onLayout={(e) => setW(e.nativeEvent.layout.width)}>
        <Svg testID="spark-line" width="100%" height={h}>
          {w > 0 && data.length > 0 ? (
            <Polyline points={pts} fill="none" stroke={theme.series[0]} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
          ) : null}
        </Svg>
      </View>
    </View>
  );
}
