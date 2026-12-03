import { View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { IconGift, IconStarFilled } from '@tabler/icons-react-native';
import Text from '@/components/ui/Text';
import Badge from '@/components/ui/Badge';
import Button from '@/components/ui/Button';
import ProgressBar from '@/components/ui/ProgressBar';
import { useAppTheme } from '@/lib/hooks/useAppTheme';
import { toAr } from '@/lib/format';

/** Web NdRewardCard: gold header when affordable, cost, progress to it, redeem button. */
export default function RewardCard({
  title,
  cost,
  balance,
  icon,
  stock,
  onRedeem,
}: {
  title: string;
  cost: number;
  balance: number;
  icon?: (color: string) => React.ReactNode;
  stock?: number;
  onRedeem?: () => void;
}) {
  const theme = useAppTheme();
  const can = balance >= cost && stock !== 0;
  const pct = cost > 0 ? Math.min(100, (balance / cost) * 100) : 100;
  const fmt = (n: number) => toAr(Number.isInteger(n) ? n : Number(n.toFixed(2))).replace('.', '٫');
  const ink = can ? theme.goldInk : theme.textMuted;

  return (
    <View
      style={{
        flex: 1, minWidth: 0, overflow: 'hidden',
        borderRadius: theme.radiusLg, borderWidth: 1,
        borderColor: can ? theme.goldScale[300] : theme.border,
        backgroundColor: theme.card,
      }}
    >
      <LinearGradient
        colors={can ? [theme.goldScale[100], theme.goldScale[300]] : [theme.secondary, theme.secondary]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={{ height: 96, alignItems: 'center', justifyContent: 'center' }}
      >
        <View style={{ width: 56, height: 56, borderRadius: 16, backgroundColor: theme.card, alignItems: 'center', justifyContent: 'center' }}>
          {icon ? icon(ink) : <IconGift size={28} color={ink} />}
        </View>
        {can && <View style={{ position: 'absolute', top: 8, start: 8 }}><Badge label="متاح لك" variant="success" /></View>}
        {stock !== undefined && (
          <View style={{ position: 'absolute', top: 8, end: 8 }}>
            <Badge label={stock === 0 ? 'نفدت' : `متبقٍ ${toAr(stock)}`} variant={stock === 0 ? 'gray' : 'success'} />
          </View>
        )}
      </LinearGradient>
      <View style={{ padding: 14, gap: 10, flex: 1 }}>
        <Text weight="extrabold" style={{ fontSize: 14, color: theme.text }} numberOfLines={2}>{title}</Text>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
          <IconStarFilled size={15} color={theme.goldInk} />
          <Text weight="extrabold" style={{ fontSize: 17, color: theme.goldInk, fontVariant: ['tabular-nums'] }}>{toAr(cost)}</Text>
          <Text weight="bold" style={{ fontSize: 12, color: theme.textMuted }}>نقطة</Text>
        </View>
        <View style={{ gap: 6, marginTop: 'auto' }}>
          <ProgressBar value={pct} color={theme.goldScale[400]} showPercent={false} />
          <Text weight="bold" style={{ fontSize: 12, color: can ? theme.success : theme.textMuted }}>
            {stock === 0 ? 'غير متوفر حالياً' : can ? 'رصيدك يكفي — اطلبها من أستاذك' : `ينقصك ${fmt(cost - balance)} نقطة`}
          </Text>
        </View>
        {onRedeem && (
          <Button
            size="sm"
            fullWidth
            variant={can ? 'primary' : 'outline'}
            disabled={!can}
            onPress={onRedeem}
            label={stock === 0 ? 'غير متوفر' : can ? 'استبدال' : 'ادّخر نقاطك'}
          />
        )}
      </View>
    </View>
  );
}
