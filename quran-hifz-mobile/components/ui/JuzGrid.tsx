import { View } from 'react-native';
import Text from '@/components/ui/Text';
import { useAppTheme } from '@/lib/hooks/useAppTheme';
import { toAr } from '@/lib/format';

type State = 'done' | 'review' | 'current' | 'todo';
const TEXT: Record<State, string> = { done: 'محفوظ', review: 'يحتاج مراجعة', current: 'يحفظه الآن', todo: 'لم يبدأ' };

/** Web NdJuzGrid (compact form): 30 juz squares, 6 per row on a phone, plus a legend. */
export default function JuzGrid({
  done,
  current,
  review = [],
}: {
  done: number[];
  current?: number | number[];
  review?: number[];
}) {
  const theme = useAppTheme();
  const currents = Array.isArray(current) ? current : current !== undefined ? [current] : [];
  const stateOf = (j: number): State =>
    done.includes(j) ? (review.includes(j) ? 'review' : 'done') : currents.includes(j) ? 'current' : 'todo';
  const look: Record<State, { bg: string; ink: string; ring?: string; ringW?: number }> = {
    done: { bg: theme.primary, ink: theme.primaryFg },
    review: { bg: theme.warningSoft, ink: theme.warning, ring: `${theme.warning}80`, ringW: 1 },
    current: { bg: theme.secondary, ink: theme.goldInk, ring: theme.goldScale[400], ringW: 2 },
    todo: { bg: theme.surface2, ink: theme.textMuted },
  };

  const swatch = (s: State) => (
    <View style={{ width: 12, height: 12, borderRadius: 3, backgroundColor: look[s].bg, borderWidth: look[s].ringW ?? 0, borderColor: look[s].ring }} />
  );
  const legend: State[] = review.length > 0 ? ['done', 'review', 'current', 'todo'] : ['done', 'current', 'todo'];

  return (
    <View style={{ gap: 12 }}>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
        {Array.from({ length: 30 }, (_, i) => i + 1).map((j) => {
          const s = stateOf(j);
          const l = look[s];
          return (
            <View
              key={j}
              accessible
              accessibilityLabel={`الجزء ${toAr(j)}: ${TEXT[s]}`}
              style={{
                width: '14.6%',
                aspectRatio: 1,
                borderRadius: 8,
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: l.bg,
                borderWidth: l.ringW ?? 0,
                borderColor: l.ring,
              }}
            >
              <Text weight="bold" style={{ fontSize: 12, color: l.ink, fontVariant: ['tabular-nums'], textAlign: 'center' }}>{toAr(j)}</Text>
            </View>
          );
        })}
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 14 }}>
        {legend.map((s) => (
          <View key={s} style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            {swatch(s)}
            <Text style={{ fontSize: 12, color: theme.textMuted }}>{TEXT[s]}</Text>
          </View>
        ))}
      </View>
    </View>
  );
}
