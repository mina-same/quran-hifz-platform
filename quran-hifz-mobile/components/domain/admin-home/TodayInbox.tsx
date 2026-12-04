import { View } from 'react-native';
import { useRouter } from 'expo-router';
import {
  IconReport, IconUserX, IconTarget, IconHistory, IconMessage, IconUsersGroup, IconChevronLeft, IconCircleCheck,
} from '@tabler/icons-react-native';
import Text from '@/components/ui/Text';
import Pressable from '@/components/ui/Pressable';
import { SkeletonRows } from '@/components/ui/Skeleton';
import { useAppTheme } from '@/lib/hooks/useAppTheme';
import type { InboxIcon, InboxItem } from './inbox';
import { useHomeStyles } from './styles';

const ICONS: Record<InboxIcon, typeof IconReport> = {
  report: IconReport, absent: IconUserX, kpi: IconTarget, edit: IconHistory, message: IconMessage, capacity: IconUsersGroup,
};

/** «يحتاج انتباهك اليوم» — each row is one job; tapping it opens the page that resolves it. */
export default function TodayInbox({ items }: { items: InboxItem[] | null }) {
  const theme = useAppTheme();
  const s = useHomeStyles();
  const router = useRouter();

  return (
    <View>
      <Text style={s.section}>يحتاج انتباهك اليوم</Text>
      <View style={s.card}>
        {items === null && <View style={{ padding: 14 }}><SkeletonRows count={3} /></View>}
        {items?.length === 0 && (
          <View style={s.allClear}>
            <IconCircleCheck size={24} color={theme.tone.green.text} />
            <Text style={s.allClearText}>لا شيء يحتاج انتباهك الآن</Text>
          </View>
        )}
        {items?.map((it, i) => {
          const Icon = ICONS[it.icon];
          const tone = theme.tone[it.tone];
          return (
            <Pressable
              key={it.id}
              haptic="select"
              accessibilityRole="button"
              accessibilityLabel={it.sub ? `${it.title}. ${it.sub}` : it.title}
              onPress={() => router.push(it.route as never)}
              style={[s.row, i > 0 && s.rowBorder]}
            >
              <View style={[s.rowIcon, { backgroundColor: tone.bg }]}><Icon size={20} color={tone.text} /></View>
              <View style={s.rowBody}>
                <Text style={s.rowTitle} numberOfLines={2}>{it.title}</Text>
                {it.sub ? <Text style={s.rowSub} numberOfLines={1}>{it.sub}</Text> : null}
              </View>
              <IconChevronLeft size={18} color={theme.textMuted} />
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}
