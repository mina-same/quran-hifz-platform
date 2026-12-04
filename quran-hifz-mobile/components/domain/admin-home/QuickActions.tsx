import { View } from 'react-native';
import { useRouter } from 'expo-router';
import { IconUserPlus, IconReport, IconChalkboard, IconUserHeart, IconBuildingMosque, IconTarget } from '@tabler/icons-react-native';
import Text from '@/components/ui/Text';
import Pressable from '@/components/ui/Pressable';
import { useAppTheme } from '@/lib/hooks/useAppTheme';
import { useHomeStyles } from './styles';

const ACTIONS = [
  { id: 'register', label: 'تسجيل طالب', Icon: IconUserPlus, create: true },
  { id: 'dailyreports', label: 'التقارير اليومية', Icon: IconReport },
  { id: 'teachers', label: 'المعلمون', Icon: IconChalkboard },
  { id: 'parents', label: 'أولياء الأمور', Icon: IconUserHeart },
  { id: 'masajid', label: 'المساجد', Icon: IconBuildingMosque },
  { id: 'kpis', label: 'مؤشرات الأداء', Icon: IconTarget },
];

/** Shortcuts to the pages an admin opens most — create actions hidden when read-only. */
export default function QuickActions({ readOnly }: { readOnly: boolean }) {
  const theme = useAppTheme();
  const s = useHomeStyles();
  const router = useRouter();
  return (
    <View>
      <Text style={s.section}>اختصارات</Text>
      <View style={s.grid}>
        {ACTIONS.filter((a) => !(readOnly && a.create)).map(({ id, label, Icon }) => (
          <Pressable
            key={id}
            haptic="select"
            accessibilityRole="button"
            accessibilityLabel={label}
            onPress={() => router.push(`/(portal)/admin/${id}` as never)}
            style={s.action}
          >
            <View style={s.actionIcon}><Icon size={18} color={theme.brand} /></View>
            <Text style={s.actionLabel}>{label}</Text>
          </Pressable>
        ))}
      </View>
    </View>
  );
}
