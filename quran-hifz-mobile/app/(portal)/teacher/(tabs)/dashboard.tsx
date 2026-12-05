import { useMemo } from 'react';
import { ScrollView, View, RefreshControl, StyleSheet } from 'react-native';
import Text from '@/components/ui/Text';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import HomeGreeting from '@/components/layout/HomeGreeting';
import AyahBar from '@/components/ui/AyahBar';
import StatsRow from '@/components/ui/StatsRow';
import Card from '@/components/ui/Card';
import CardHeader from '@/components/ui/CardHeader';
import Badge from '@/components/ui/Badge';
import Button from '@/components/ui/Button';
import Alert from '@/components/ui/Alert';
import { SkeletonRows } from '@/components/ui/Skeleton';
import { usePortalStore } from '@/lib/store/portalStore';
import { useTracks } from '@/lib/queries/tracks';
import { useHomework } from '@/lib/queries/homework';
import { useStudents } from '@/lib/queries/students';
import { toAr } from '@/lib/format';
import { useAppTheme } from '@/lib/hooks/useAppTheme';
import { trackToContext } from '@/components/domain/ContextCard';


export default function TeacherDashboard() {
  const theme = useAppTheme();
  const router = useRouter();
  const authUser = usePortalStore((s) => s.authUser);

  const {
    data: tracks = [],
    isLoading: tracksLoading,
    isError: tracksError,
    refetch: refetchTracks,
    isRefetching: tracksRefetching,
  } = useTracks(undefined, authUser?.profileId);
  const {
    data: pendingHW = [],
    isLoading: hwLoading,
    isError: hwError,
    refetch: refetchHW,
    isRefetching: hwRefetching,
  } = useHomework({ teacher: authUser?.profileId, status: 'معلق' });

  const isError = tracksError || hwError;
  const isRefreshing = tracksRefetching || hwRefetching;
  const onRefresh = () => {
    refetchTracks();
    refetchHW();
  };

  const totalStudents = tracks.reduce((sum, t) => sum + (t.studentCount ?? 0), 0);

  // This teacher's own students (in their halqas): the best by progress, and
  // their attendance average — not the association-wide figure.
  const { data: allStudents = [] } = useStudents();
  const myStudents = useMemo(() => {
    const ids = new Set(tracks.map((t) => t._id));
    return allStudents.filter((st) => ids.has(typeof st.track === 'object' ? st.track?._id : st.track));
  }, [allStudents, tracks]);
  const topStudents = useMemo(
    () => [...myStudents].sort((a, b) => (b.progressPct ?? 0) - (a.progressPct ?? 0)).slice(0, 3),
    [myStudents],
  );
  const myAttendance = myStudents.length
    ? Math.round(myStudents.reduce((a, st) => a + (st.attendancePct ?? 0), 0) / myStudents.length)
    : null;

  const STATS = [
    { label: 'طلابي الكلي', value: totalStudents, color: theme.green },
    { label: 'مساراتي', value: tracks.length, color: theme.gold },
    { label: 'متوسط الحضور', value: myAttendance === null ? '—' : `${toAr(myAttendance)}٪`, color: theme.blue },
    { label: 'واجبات معلقة', value: pendingHW.length, color: theme.red },
  ];

  const styles = useMemo(() => StyleSheet.create({
    safe: { flex: 1, backgroundColor: theme.bg },
    page: { padding: theme.pagePadding, gap: 14 },
    bold: { fontSize: 13, fontFamily: theme.fontCairoBold, color: theme.text },
    muted: { fontSize: 13, fontFamily: theme.fontCairo, color: theme.textMuted },
    halqaRow: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      alignItems: 'center',
      gap: 10,
      paddingBottom: 10,
      borderBottomWidth: 1,
      borderBottomColor: theme.border,
    },
    topRow: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 10 },
    topBorder: { borderTopWidth: 1, borderTopColor: theme.border },
    topRank: { minWidth: 18, fontSize: 15, fontFamily: theme.fontCairoBold, color: theme.gold },
  }), [theme]);

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <ScrollView
        contentContainerStyle={styles.page}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={isRefreshing} onRefresh={onRefresh} colors={[theme.spinner]} tintColor={theme.spinner} />}
      >
        <HomeGreeting name={authUser?.name ?? ''} />
        <AyahBar />
        <StatsRow stats={STATS} />

        {isError && <Alert variant="error">تعذر تحميل بيانات لوحة التحكم</Alert>}

        <Button
          label="تسجيل الحضور"
          onPress={() => router.push('/(portal)/teacher/attendance' as any)}
          fullWidth
        />

        {/* My tracks */}
        <Card>
          <CardHeader title="حلقاتي ومساراتي" />
          {tracksLoading ? (
            <SkeletonRows count={2} rowHeight={40} />
          ) : tracks.length === 0 ? (
            <Text style={styles.muted}>لا توجد حلقات أو مسارات مسجلة</Text>
          ) : (
            <View style={{ gap: 10 }}>
              {tracks.map((t) => trackToContext(t)).map((c) => (
                <View key={c.id} style={styles.halqaRow}>
                  <Text style={styles.bold}>{c.title}</Text>
                  <Badge label={c.subtitle || '—'} variant="gold" />
                  <Text style={styles.muted}>{c.scheduleLabel || '—'}</Text>
                  <Text style={styles.muted}>{c.studentCount ?? 0} طالب</Text>
                </View>
              ))}
            </View>
          )}
        </Card>

        {/* Homework needing review */}
        <Card>
          <CardHeader title="واجبات تحتاج مراجعة" />
          {hwLoading ? (
            <SkeletonRows count={1} rowHeight={40} />
          ) : pendingHW.length > 0 ? (
            <Alert variant="warning">{`${pendingHW.length} واجب صوتي بانتظار المراجعة`}</Alert>
          ) : (
            <Alert variant="success">لا توجد واجبات معلقة</Alert>
          )}
          <Button
            label="مراجعة الواجبات الآن"
            onPress={() => router.push('/(portal)/teacher/homework' as any)}
            fullWidth
            style={{ marginTop: 12 }}
          />
        </Card>

        {/* The teacher's best students by memorisation progress (real data). */}
        {topStudents.length > 0 && (
          <Card>
            <CardHeader title="أفضل طلابي" subtitle="حسب نسبة إنجاز الحفظ" />
            {topStudents.map((st, i) => {
              const trackTitle = typeof st.track === 'object' ? st.track?.title ?? '' : '';
              return (
                <View key={st._id} testID="top-student" accessibilityLabel={st.name} style={[styles.topRow, i > 0 && styles.topBorder]}>
                  <Text style={styles.topRank}>{toAr(i + 1)}</Text>
                  <View style={{ flex: 1, gap: 2 }}>
                    <Text style={styles.bold}>{st.name}</Text>
                    <Text style={styles.muted}>{`${trackTitle} · الحضور ${toAr(st.attendancePct ?? 0)}٪`}</Text>
                  </View>
                  <Badge label={`${toAr(st.progressPct ?? 0)}٪`} variant="gold" />
                </View>
              );
            })}
          </Card>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}
