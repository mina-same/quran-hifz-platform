import { View } from 'react-native';
import { IconBuildingMosque, IconChevronLeft, IconMapPin, IconUsers } from '@tabler/icons-react-native';
import Text from '@/components/ui/Text';
import Pressable from '@/components/ui/Pressable';
import Button from '@/components/ui/Button';
import ProgressBar from '@/components/ui/ProgressBar';
import { useAppTheme } from '@/lib/hooks/useAppTheme';
import { splitHalqaTitle, studentsWord, toAr } from '@/lib/format';

export interface HalqaFact {
  label: string;
  value: React.ReactNode;
  icon?: (color: string) => React.ReactNode;
}

/** Web NdHalqaCard: mosque chip, name (+ place), badges, fact pills, students line/capacity bar, optional action. */
export default function HalqaCard({
  title,
  place,
  badges,
  facts = [],
  students,
  maxStudents,
  children,
  actionLabel,
  onOpen,
}: {
  title: string;
  place?: string;
  badges?: React.ReactNode;
  facts?: HalqaFact[];
  students?: number;
  maxStudents?: number;
  children?: React.ReactNode;
  actionLabel?: string;
  onOpen: () => void;
}) {
  const theme = useAppTheme();
  const { name, place: where } = splitHalqaTitle(title, place);
  const fill = maxStudents ? Math.min(100, Math.round(((students ?? 0) / maxStudents) * 100)) : 0;

  return (
    <Pressable
      onPress={onOpen}
      accessibilityRole="button"
      style={{ borderRadius: theme.radiusLg, borderWidth: 1, borderColor: theme.border, backgroundColor: theme.card, padding: 16, gap: 14 }}
    >
      <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 12 }}>
        <View style={{ width: 40, height: 40, borderRadius: 12, backgroundColor: theme.brandSoft, alignItems: 'center', justifyContent: 'center' }}>
          <IconBuildingMosque size={20} color={theme.brand} />
        </View>
        <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
          <Text weight="extrabold" style={{ fontSize: 16, lineHeight: 24, color: theme.text }}>{name}</Text>
          {where ? (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
              <IconMapPin size={14} color={theme.goldInk} />
              <Text style={{ fontSize: 13, color: theme.textMuted, flexShrink: 1 }}>{where}</Text>
            </View>
          ) : null}
          {badges ? <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 6 }}>{badges}</View> : null}
        </View>
        {!actionLabel && <IconChevronLeft size={20} color={theme.textMuted} style={{ marginTop: 4 }} />}
      </View>

      {facts.length > 0 && (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {facts.map((f) => (
            <View
              key={f.label}
              style={{ flexDirection: 'row', alignItems: 'center', gap: 6, maxWidth: '100%', borderRadius: 999, backgroundColor: theme.surface2, paddingHorizontal: 12, paddingVertical: 6 }}
            >
              {f.icon?.(theme.goldInk)}
              <Text style={{ fontSize: 12, color: theme.textMuted }}>{f.label}</Text>
              {typeof f.value === 'string' || typeof f.value === 'number'
                ? <Text weight="bold" style={{ fontSize: 12, color: theme.text, flexShrink: 1 }} numberOfLines={1}>{f.value}</Text>
                : f.value}
            </View>
          ))}
        </View>
      )}

      {students !== undefined && (
        <View style={{ gap: 6 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
              <IconUsers size={14} color={theme.textMuted} />
              <Text style={{ fontSize: 12, color: theme.textMuted }}>الطلاب</Text>
            </View>
            <Text weight="bold" style={{ fontSize: 12, color: theme.text, fontVariant: ['tabular-nums'] }}>
              {maxStudents ? `${toAr(students)} / ${toAr(maxStudents)}` : studentsWord(students)}
            </Text>
          </View>
          {maxStudents ? <ProgressBar value={fill} showPercent={false} color={fill >= 90 ? theme.danger : theme.brand} /> : null}
        </View>
      )}

      {children}

      {actionLabel && <Button label={actionLabel} fullWidth onPress={onOpen} />}
    </Pressable>
  );
}
