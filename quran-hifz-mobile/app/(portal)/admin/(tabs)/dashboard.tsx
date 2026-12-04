import { useMemo } from 'react';
import { ScrollView, View, RefreshControl } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { IconTrophy } from '@tabler/icons-react-native';
import Text from '@/components/ui/Text';
import Card from '@/components/ui/Card';
import CardHeader from '@/components/ui/CardHeader';
import ProgressBar from '@/components/ui/ProgressBar';
import TodayInbox from '@/components/domain/admin-home/TodayInbox';
import QuickActions from '@/components/domain/admin-home/QuickActions';
import { buildInbox, greeting } from '@/components/domain/admin-home/inbox';
import { useHomeStyles } from '@/components/domain/admin-home/styles';
import { hijriAr, weekdayAr } from '@/components/domain/daily-report/text';
import { useStats, useDashboardAlerts } from '@/lib/queries/stats';
import { useKpis } from '@/lib/queries/kpis';
import { useStudents } from '@/lib/queries/students';
import { useMessages } from '@/lib/queries/messages';
import { useAppTheme } from '@/lib/hooks/useAppTheme';
import { usePortalStore } from '@/lib/store/portalStore';
import { matchesGenderScope } from '@/lib/constants/genderScope';
import { toAr } from '@/lib/format';
import { todayIso } from '@/lib/date';

/**
 * Admin home = "what needs me today": greeting, the action inbox (each row
 * opens the page that resolves it), the key numbers in one strip, shortcuts,
 * then the month's wins and the programme distribution.
 */
export default function AdminHome() {
  const theme = useAppTheme();
  const s = useHomeStyles();
  const authUser = usePortalStore((st) => st.authUser);
  const genderScope = usePortalStore((st) => st.genderScope);
  const readOnly = usePortalStore((st) => st.readOnly);
  const stats = useStats(genderScope);
  const kpisQuery = useKpis();
  const studentsQuery = useStudents();
  const alertsQuery = useDashboardAlerts(genderScope);
  const messagesQuery = useMessages();

  const queries = [stats, kpisQuery, studentsQuery, alertsQuery, messagesQuery];
  const isRefreshing = queries.some((q) => q.isRefetching);
  const onRefresh = () => queries.forEach((q) => q.refetch());

  const unread = (messagesQuery.data ?? []).filter((m) => !m.readAt).length;
  const alerts = alertsQuery.data;
  const inbox = alerts ? buildInbox({ alerts, kpis: kpisQuery.data ?? [], unread }) : null;

  const pathRows = useMemo(() => {
    const students = (studentsQuery.data ?? []).filter((st) =>
      matchesGenderScope(typeof st.track === 'string' ? undefined : st.track.masjid, genderScope));
    const counts: Record<string, number> = {};
    for (const st of students) counts[st.path || '—'] = (counts[st.path || '—'] ?? 0) + 1;
    const total = students.length || 1;
    return Object.entries(counts).map(([name, count]) => ({ name, count, pct: (count / total) * 100 })).sort((a, b) => b.count - a.count);
  }, [studentsQuery.data, genderScope]);

  const today = todayIso();
  const d = stats.data;
  const STATS = [
    { label: 'الطلاب', value: d ? toAr(d.totalStudents) : '—' },
    { label: 'المسارات', value: d ? toAr(d.totalTracks) : '—' },
    { label: 'المعلمون', value: d ? toAr(d.totalTeachers) : '—' },
    { label: 'الحضور', value: d ? `${toAr(Math.round(d.avgAttendancePct ?? 0))}٪` : '—' },
  ];
  const wins = alerts?.excellent.length ?? 0;

  return (
    <SafeAreaView style={s.safe} edges={['top']}>
      <ScrollView
        contentContainerStyle={s.page}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={isRefreshing} onRefresh={onRefresh} colors={[theme.spinner]} tintColor={theme.spinner} />}
      >
        <View accessibilityRole="header">
          <Text style={s.hello}>{greeting()}</Text>
          <Text style={s.name}>{authUser?.name ?? 'الإدارة'}</Text>
          <Text style={s.date}>{`${weekdayAr(today)} · ${hijriAr(today)} هـ`}</Text>
        </View>

        <TodayInbox items={inbox} />

        <View style={s.strip}>
          {STATS.map((st, i) => (
            <View key={st.label} style={[s.stat, i > 0 && s.statSep]} accessible accessibilityLabel={`${st.label}: ${st.value}`}>
              <Text style={s.statValue}>{st.value}</Text>
              <Text style={s.statLabel}>{st.label}</Text>
            </View>
          ))}
        </View>

        <QuickActions readOnly={readOnly} />

        {wins > 0 && (
          <View style={s.win}>
            <IconTrophy size={22} color={theme.tone.green.text} />
            <Text style={s.winText}>
              {`${wins === 1 ? 'طالب واحد' : wins === 2 ? 'طالبان' : `${toAr(wins)} طلاب`} متوسط تقييمهم ٩ من ١٠ فأكثر هذا الشهر`}
            </Text>
          </View>
        )}

        {pathRows.length > 0 && (
          <Card>
            <CardHeader title="توزيع المسارات" />
            {pathRows.map((r) => (
              <View key={r.name} style={{ gap: 4, marginBottom: 10 }}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                  <Text style={s.rowSub}>{r.name}</Text>
                  <Text style={s.rowTitle}>{toAr(r.count)}</Text>
                </View>
                <ProgressBar value={r.pct} showPercent={false} />
              </View>
            ))}
          </Card>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}
