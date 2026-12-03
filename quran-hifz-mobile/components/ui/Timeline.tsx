import { View } from 'react-native';
import { IconPoint } from '@tabler/icons-react-native';
import Text from '@/components/ui/Text';
import { useAppTheme } from '@/lib/hooks/useAppTheme';

export type TimelineTone = 'brand' | 'gold' | 'success' | 'warning' | 'danger' | 'info' | 'neutral';

export interface TimelineItem {
  id: string;
  title: React.ReactNode;
  meta: string;
  body?: React.ReactNode;
  tone?: TimelineTone;
  /** Receives the tone's ink colour. */
  icon?: (color: string) => React.ReactNode;
}

/** Web NdTimeline: tone-tinted icon dots joined by a hairline, title + meta, optional body. */
export default function Timeline({ items }: { items: TimelineItem[] }) {
  const theme = useAppTheme();
  const tone: Record<TimelineTone, { bg: string; ink: string }> = {
    brand: { bg: theme.brandSoft, ink: theme.brand },
    gold: { bg: theme.secondary, ink: theme.goldInk },
    success: { bg: theme.successSoft, ink: theme.success },
    warning: { bg: theme.warningSoft, ink: theme.warning },
    danger: { bg: theme.dangerSoft, ink: theme.danger },
    info: { bg: theme.infoSoft, ink: theme.info },
    neutral: { bg: theme.surface2, ink: theme.textMuted },
  };
  return (
    <View>
      {items.map((it, i) => {
        const tn = tone[it.tone ?? 'brand'];
        const last = i === items.length - 1;
        return (
          <View key={it.id} style={{ flexDirection: 'row', gap: 14, paddingBottom: last ? 0 : 20 }}>
            {!last && <View style={{ position: 'absolute', top: 40, bottom: 0, start: 19, width: 1, backgroundColor: theme.border }} />}
            <View
              style={{
                width: 40, height: 40, borderRadius: 20,
                alignItems: 'center', justifyContent: 'center',
                backgroundColor: tn.bg, borderWidth: 4, borderColor: theme.card,
              }}
            >
              {it.icon ? it.icon(tn.ink) : <IconPoint size={18} color={tn.ink} />}
            </View>
            <View style={{ flex: 1, minWidth: 0, paddingTop: 6, gap: 4 }}>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'baseline', columnGap: 12 }}>
                {typeof it.title === 'string'
                  ? <Text weight="bold" style={{ fontSize: 14, color: theme.text, flexShrink: 1 }}>{it.title}</Text>
                  : it.title}
                <Text style={{ fontSize: 12, color: theme.textMuted }}>{it.meta}</Text>
              </View>
              {it.body
                ? typeof it.body === 'string'
                  ? <Text style={{ fontSize: 14, lineHeight: 24, color: theme.textMuted }}>{it.body}</Text>
                  : it.body
                : null}
            </View>
          </View>
        );
      })}
    </View>
  );
}
