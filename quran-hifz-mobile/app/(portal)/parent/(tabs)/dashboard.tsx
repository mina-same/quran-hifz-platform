import { useMemo } from 'react';
import { ScrollView, View, StyleSheet, RefreshControl } from 'react-native';
import Text from '@/components/ui/Text';
import { SafeAreaView } from 'react-native-safe-area-context';
import AyahBar from '@/components/ui/AyahBar';
import StatsRow from '@/components/ui/StatsRow';
import Card from '@/components/ui/Card';
import CardHeader from '@/components/ui/CardHeader';
import ProgressBar from '@/components/ui/ProgressBar';
import Badge from '@/components/ui/Badge';
import Empty from '@/components/ui/Empty';
import { SkeletonRows } from '@/components/ui/Skeleton';
import HomeGreeting from '@/components/layout/HomeGreeting';
import ChildSelector from '@/components/domain/ChildSelector';
import { useParentChildren, useChildHifz, useChildAttendance, useChildHomework } from '@/lib/queries/parent';
import { usePortalStore } from '@/lib/store/portalStore';
import { useAppTheme } from '@/lib/hooks/useAppTheme';
import { fmtDateShort } from '@/lib/date';
import { toAr, splitHalqaTitle } from '@/lib/format';
import { textStart } from '@/lib/theme';

const ATTEND_TEXT: Record<string, string> = { حاضر: 'حضر الحلقة', غائب: 'غاب عن الحلقة', متأخر: 'حضر متأخراً', مستأذن: 'غاب بعذر' };

/** Parent home: greeting, child switcher, the child's real numbers, plan progress and latest activity. */
export default function ParentDashboard() {
  const theme = useAppTheme();
  const authUser = usePortalStore((s) => s.authUser);
  const selectedChildId = usePortalStore((s) => s.selectedChildId);
  const { data: children = [], isLoading, isRefetching: childrenRefetching, refetch: refetchChildren } = useParentChildren();
  const childId = selectedChildId ?? children[0]?._id;
  const child = children.find((c) => c._id === childId);

  const hifz = useChildHifz(childId);
  const attendance = useChildAttendance(childId);
  const homework = useChildHomework(childId);
  const isRefetching = childrenRefetching || hifz.isRefetching || attendance.isRefetching || homework.isRefetching;
  const onRefresh = () => { refetchChildren(); hifz.refetch(); attendance.refetch(); homework.refetch(); };

  const progressPct = child?.progressPct ?? 0;
  const progressPages = child?.progressPages ?? 0;
  const totalJuz = Math.floor(progressPages / 20);
  const track = child && typeof child.track === 'object' ? child.track : null;
  const masjid = track && typeof track.masjid === 'object' ? track.masjid.name : undefined;
  const individual = homework.data?.individual ?? [];
  const pending = individual.filter((h) => h.status === 'معلق').length;

  const STATS = [
    { label: 'جزءاً محفوظاً', value: toAr(totalJuz), color: theme.green },
    { label: 'نسبة الحضور', value: `${toAr(child?.attendancePct ?? 0)}٪`, color: theme.gold },
    { label: 'صفحة محفوظة', value: toAr(progressPages), color: theme.blue },
    { label: 'واجبات معلقة', value: toAr(pending), color: pending ? theme.red : theme.green },
  ];

  // Real activity: attendance records + submitted homework, newest first.
  const activity = useMemo(() => {
    const att = (attendance.data ?? []).map((a) => ({ id: `a${a._id}`, at: a.date, text: ATTEND_TEXT[a.status] ?? a.status }));
    const hw = individual.filter((h) => h.submittedAt).map((h) => ({
      id: `h${h._id}`, at: h.submittedAt!, text: `سلّم واجب ${h.type}${h.segment ? ` — ${h.segment}` : ''}`,
    }));
    return [...att, ...hw].sort((a, b) => b.at.localeCompare(a.at)).slice(0, 5);
  }, [attendance.data, individual]);

  const s = useMemo(() => StyleSheet.create({
    safe: { flex: 1, backgroundColor: theme.bg },
    page: { padding: theme.pagePadding, gap: 14, paddingBottom: 32 },
    goalLabel: { fontSize: 11, color: theme.textMuted, fontFamily: theme.fontRegular, textAlign: 'center' },
    pctNum: { fontSize: 36, fontFamily: theme.fontExtraBold, color: theme.brand, textAlign: 'center', marginTop: 2, marginBottom: 8 },
    juzBadgeWrap: { alignItems: 'center', marginTop: 10, marginBottom: 4 },
    row: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 6, borderTopWidth: 1, borderTopColor: theme.border },
    key: { fontSize: 12, color: theme.textMuted, fontFamily: theme.fontRegular },
    val: { fontSize: 12, fontFamily: theme.fontBold, color: theme.text },
    actRow: { flexDirection: 'row', gap: 10, paddingVertical: 9 },
    borderTop: { borderTopWidth: 1, borderTopColor: theme.border },
    day: { fontSize: 11, color: theme.textMuted, fontFamily: theme.fontRegular, minWidth: 56, textAlign: textStart },
    actText: { fontSize: 13, fontFamily: theme.fontBold, color: theme.text, flex: 1, textAlign: textStart },
  }), [theme]);

  return (
    <SafeAreaView style={s.safe} edges={['top']}>
      <ScrollView
        contentContainerStyle={s.page}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={isRefetching} onRefresh={onRefresh} tintColor={theme.spinner} colors={[theme.spinner]} />}
      >
        <HomeGreeting name={authUser?.name ?? ''} />
        <AyahBar />
        {/* The web topbar's «تغيير الابن»; hides itself for a single child. */}
        <ChildSelector />
        {isLoading ? <SkeletonRows count={4} rowHeight={64} /> : <StatsRow stats={STATS} />}

        <Card>
          <CardHeader title="خطة الحفظ الفردية" subtitle={child?.name ? `متابعة ${child.name}` : undefined} />
          {isLoading ? (
            <SkeletonRows count={3} rowHeight={28} />
          ) : (
            <>
              <Text style={s.goalLabel}>التقدم نحو هدف السنة: ٣٠ جزءاً</Text>
              <Text style={s.pctNum}>{`${toAr(Math.round(progressPct))}٪`}</Text>
              <ProgressBar value={progressPct} showPercent={false} />
              <View style={s.juzBadgeWrap}>
                <Badge label={`${toAr(totalJuz)} جزء من ٣٠`} variant="green" />
              </View>
              {track && (
                <View style={s.row}>
                  <Text style={s.key}>الحلقة</Text>
                  <Text style={s.val}>{splitHalqaTitle(track.title, masjid).name}</Text>
                </View>
              )}
              {!!masjid && (
                <View style={s.row}>
                  <Text style={s.key}>المسجد</Text>
                  <Text style={s.val}>{masjid}</Text>
                </View>
              )}
            </>
          )}
        </Card>

        <Card>
          <CardHeader title="آخر الأنشطة" />
          {attendance.isLoading || homework.isLoading ? (
            <SkeletonRows count={3} />
          ) : activity.length === 0 ? (
            <Empty title="لا توجد أنشطة بعد" hint="يظهر هنا حضور ابنك وواجباته أولاً بأول." doodle="calendar" />
          ) : (
            activity.map((a, i) => (
              <View key={a.id} style={[s.actRow, i > 0 && s.borderTop]}>
                <Text style={s.day}>{fmtDateShort(a.at)}</Text>
                <Text style={s.actText}>{a.text}</Text>
              </View>
            ))
          )}
        </Card>
      </ScrollView>
    </SafeAreaView>
  );
}
