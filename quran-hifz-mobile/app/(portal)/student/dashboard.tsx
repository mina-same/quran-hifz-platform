import { useMemo, useState } from 'react';
import { ScrollView, View, RefreshControl, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  IconHome, IconBook, IconCalendarCheck, IconStar, IconMicrophone, IconBuildingMosque, IconRoute,
  IconMapPin, IconCalendar, IconClock, IconLayoutGrid, IconChartAreaLine, IconChartLine, IconHistory, IconCalendarX,
} from '@tabler/icons-react-native';
import Text from '@/components/ui/Text';
import ScreenHeader from '@/components/layout/ScreenHeader';
import AyahBar from '@/components/ui/AyahBar';
import StatsRow from '@/components/ui/StatsRow';
import Card from '@/components/ui/Card';
import CardHeader from '@/components/ui/CardHeader';
import Badge from '@/components/ui/Badge';
import Tile from '@/components/ui/Tile';
import ProgressBar from '@/components/ui/ProgressBar';
import Alert from '@/components/ui/Alert';
import InfoRow from '@/components/ui/InfoRow';
import Empty from '@/components/ui/Empty';
import JuzGrid from '@/components/ui/JuzGrid';
import Timeline, { type TimelineItem } from '@/components/ui/Timeline';
import Pressable from '@/components/ui/Pressable';
import ReportChartLine from '@/components/domain/ReportChartLine';
import { SkeletonRows } from '@/components/ui/Skeleton';
import { usePortalStore } from '@/lib/store/portalStore';
import { useStudent } from '@/lib/queries/students';
import { useHomework } from '@/lib/queries/homework';
import { useEvaluations } from '@/lib/queries/evaluations';
import { useStudentJuz } from '@/lib/hooks/useStudentJuz';
import { totalPctOf } from '@/lib/studentReport';
import { nextSessionDate, relativeDay, activeDays } from '@/lib/sessions';
import { toAr, pct, splitHalqaTitle } from '@/lib/format';
import { AR_LOCALE } from '@/lib/date';
import { useAppTheme } from '@/lib/hooks/useAppTheme';

type AppTheme = ReturnType<typeof useAppTheme>;

/** Juz target of each memorisation path (web PATH_GOAL). */
const PATH_GOAL: Record<string, number> = {
  'حفظ كامل': 30,
  'عشرون جزءاً': 20,
  'عشرة أجزاء': 10,
  'خمسة أجزاء': 5,
};

function shortDate(iso: string): string {
  return new Date(iso).toLocaleDateString(AR_LOCALE, { day: 'numeric', month: 'short' });
}

/** Web StudentDashboard: ayah, stats, journey tile, halqa card, juz map, grade trend, activity. */
export default function StudentDashboard() {
  const theme = useAppTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);
  const authUser = usePortalStore((s) => s.authUser);
  const studentId = authUser?.profileId;

  const { data: student, isLoading: studentLoading, isError: studentError, isRefetching: studentRefetching, refetch: refetchStudent } = useStudent(studentId);
  const { data: homework = [], isLoading: hwLoading, isRefetching: hwRefetching, refetch: refetchHw } = useHomework({ student: studentId });
  const trackObj = student && typeof student.track === 'object' ? student.track : null;
  const trackId = trackObj?._id ?? (student && typeof student.track === 'string' ? student.track : undefined);
  const juz = useStudentJuz(studentId, trackId);
  const { data: evaluations = [], isRefetching: evalRefetching, refetch: refetchEvals } = useEvaluations(studentId ? { student: studentId } : undefined);
  const [showAllGrades, setShowAllGrades] = useState(false);

  const sortedEvals = useMemo(() => [...evaluations].sort((a, b) => a.date.localeCompare(b.date)), [evaluations]);

  // Real activity: submitted homework + recorded evaluations, newest first.
  const activity = useMemo<TimelineItem[]>(() => {
    const hw = homework
      .filter((h) => h.submittedAt)
      .map((h) => ({
        id: `hw-${h._id}`,
        at: h.submittedAt!,
        icon: (c: string) => <IconMicrophone size={14} color={c} />,
        tone: (h.status === 'مراجع' ? 'success' : 'info') as TimelineItem['tone'],
        title: `أرسلت واجب ${h.type}${h.segment ? ` — ${h.segment}` : ''}`,
        meta: shortDate(h.submittedAt!),
        body: h.rating ? `تقدير الأستاذ: ${h.rating}` : undefined,
      }));
    const ev = evaluations.map((e) => {
      const present = e.attendanceStatus === 'حاضر';
      return {
        id: `ev-${e._id}`,
        at: e.date,
        icon: (c: string) => (present ? <IconStar size={14} color={c} /> : <IconCalendarX size={14} color={c} />),
        tone: (present ? 'gold' : e.attendanceStatus === 'غائب' ? 'danger' : 'neutral') as TimelineItem['tone'],
        title: present
          ? `حضرت الحلقة — التقييم ${pct(totalPctOf(e))}`
          : e.attendanceStatus === 'غائب' ? 'غياب عن الحلقة' : 'غياب بعذر',
        meta: shortDate(e.date),
        body: e.note,
      };
    });
    return [...hw, ...ev].sort((a, b) => b.at.localeCompare(a.at)).slice(0, 6);
  }, [homework, evaluations]);

  const isLoading = studentLoading || hwLoading;
  const isRefetching = studentRefetching || hwRefetching || evalRefetching;
  const onRefresh = () => {
    refetchStudent();
    refetchHw();
    refetchEvals();
  };

  const header = <ScreenHeader title="لوحتي" icon={(c) => <IconHome size={20} color={c} />} />;

  if (isLoading) {
    return (
      <SafeAreaView style={styles.safe} edges={['top']}>
        {header}
        <View style={styles.page}><SkeletonRows count={6} /></View>
      </SafeAreaView>
    );
  }

  if (studentError || !student) {
    return (
      <SafeAreaView style={styles.safe} edges={['top']}>
        {header}
        <View style={styles.page}><Alert variant="error">تعذر تحميل بيانات الطالب</Alert></View>
      </SafeAreaView>
    );
  }

  const goal = PATH_GOAL[student.path ?? ''] ?? 30;
  const doneJuz = juz.summary.done;
  const goalPct = Math.min(100, (doneJuz / goal) * 100);
  const submittedCount = homework.filter((h) => h.submittedAt).length;

  const masjidName = trackObj && typeof trackObj.masjid === 'object' ? trackObj.masjid.name : undefined;
  const trackTime = trackObj?.timeSlot;
  const trackDays = activeDays(juz.plans);
  const next = nextSessionDate(juz.plans);

  // Absent and excused (مستأذن) sessions both count as 0 in the average.
  const gradedMax = evaluations.reduce((a, e) => a + (e.totalMax ?? 10), 0);
  const gradeAvg = gradedMax > 0 ? (evaluations.reduce((a, e) => a + e.total, 0) / gradedMax) * 100 : null;
  const trend = sortedEvals
    .filter((e) => e.attendanceStatus === 'حاضر')
    .slice(-12)
    .map((e) => ({ label: shortDate(e.date), value: Math.round(totalPctOf(e)) }));
  const excelling = (student.attendancePct ?? 0) >= 90 && (gradeAvg ?? 0) >= 85;

  const newestFirst = [...sortedEvals].reverse();
  const visibleGrades = showAllGrades ? newestFirst : newestFirst.slice(0, 5);
  const g = theme.goldScale;

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      {header}
      <ScrollView
        contentContainerStyle={styles.page}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={isRefetching} onRefresh={onRefresh} colors={[theme.spinner]} tintColor={theme.spinner} />
        }
      >
        <AyahBar />

        <StatsRow
          stats={[
            { label: 'جزءاً أتممت حفظه', value: toAr(doneJuz), icon: <IconBook size={18} color={theme.brand} /> },
            { label: 'نسبة حضوري', value: pct(student.attendancePct ?? 0), tone: 'gold', icon: <IconCalendarCheck size={18} color={theme.goldInk} /> },
            { label: 'معدل تقييمي', value: gradeAvg === null ? '—' : pct(gradeAvg), tone: 'blue', icon: <IconStar size={18} color={theme.info} /> },
            { label: 'واجبات أرسلتها', value: toAr(submittedCount), icon: <IconMicrophone size={18} color={theme.brand} /> },
          ]}
        />

        {/* Progress hero: juz done against the path's goal */}
        <Tile
          feature
          span={2}
          label="رحلة حفظي"
          icon={<IconBook size={18} color={g[300]} />}
          badge={<Badge label={student.path || 'حفظ كامل'} variant="gold" />}
        >
          <View style={styles.heroRow}>
            <View>
              <Text style={styles.heroCaption}>أتممت حفظه</Text>
              <View style={styles.heroNumRow}>
                <Text style={styles.heroNum}>{toAr(doneJuz)}</Text>
                <Text style={styles.heroGoal}>{`/ ${toAr(goal)} جزءاً`}</Text>
              </View>
            </View>
            <Text style={styles.heroPct}>{pct(goalPct)}</Text>
          </View>
          <ProgressBar value={goalPct} showPercent={false} color={g[400]} trackColor="rgba(255,255,255,0.15)" />
          <View style={styles.heroFacts}>
            <View style={styles.heroFact}>
              <Text style={styles.heroFactLabel}>آخر حفظ</Text>
              <Text style={styles.heroFactValue}>{student.lastMemorization || '—'}</Text>
            </View>
            <View style={styles.heroFact}>
              <Text style={styles.heroFactLabel}>الحلقة القادمة</Text>
              <Text style={styles.heroFactValue}>
                {next ? `${relativeDay(next)}${trackTime ? ` · ${trackTime}` : ''}` : 'لا يوجد موعد مجدول'}
              </Text>
            </View>
          </View>
        </Tile>

        {/* حلقتي */}
        <Card>
          <CardHeader title="حلقتي" icon={(c) => <IconBuildingMosque size={18} color={c} />} />
          {trackObj?.title ? (
            <View>
              <InfoRow
                icon={(c) => <IconRoute size={16} color={c} />}
                label="الحلقة"
                value={<Text style={styles.brandValue}>{splitHalqaTitle(trackObj.title, masjidName).name}</Text>}
              />
              {!!masjidName && <InfoRow icon={(c) => <IconMapPin size={16} color={c} />} label="المسجد" value={masjidName} />}
              {trackDays.length > 0 && <InfoRow icon={(c) => <IconCalendar size={16} color={c} />} label="الأيام" value={trackDays.join('، ')} />}
              {!!trackTime && <InfoRow icon={(c) => <IconClock size={16} color={c} />} label="الوقت" value={trackTime} last />}
            </View>
          ) : (
            <Empty title="لم تُسجَّل في حلقة بعد." icon={(c) => <IconBuildingMosque size={22} color={c} />} />
          )}
          {excelling && (
            <View style={styles.mt}>
              <Alert variant="success" icon={<IconStar size={16} color={theme.success} />}>أداء ممتاز — حضورك وتقييمك فوق المعدل، واصل!</Alert>
            </View>
          )}
        </Card>

        {/* خريطة الأجزاء */}
        <Card>
          <CardHeader
            title="خريطة الأجزاء"
            icon={(c) => <IconLayoutGrid size={18} color={c} />}
            right={juz.summary.inProgress > 0 ? <Badge label={`قيد الحفظ: ${toAr(juz.summary.inProgress)}`} variant="gold" /> : undefined}
          />
          {doneJuz + juz.summary.inProgress === 0 ? (
            <Empty title="لا توجد أجزاء في خطتك بعد. تظهر هنا حين يضيف أستاذك خطة حفظ." icon={(c) => <IconBook size={22} color={c} />} />
          ) : (
            <JuzGrid done={juz.done} current={juz.current} />
          )}
        </Card>

        {/* تطور تقييمي */}
        <Card>
          <CardHeader
            title="تطور تقييمي"
            icon={(c) => <IconChartAreaLine size={18} color={c} />}
            right={gradeAvg !== null ? <Badge label={`المعدل: ${pct(gradeAvg)}`} variant="gold" /> : undefined}
          />
          {trend.length < 2 ? (
            <Empty title="يظهر هنا منحنى تقييمك بعد حضور حلقتين على الأقل." icon={(c) => <IconChartLine size={22} color={c} />} />
          ) : (
            <ReportChartLine data={trend} color={theme.brand} yMax={100} area valueLabel="التقييم" />
          )}
          {/* Every session's grade, newest first */}
          {evaluations.length > 0 && (
            <View style={styles.gradeList}>
              {visibleGrades.map((e, i) => (
                <View key={e._id} style={[styles.gradeRow, i < visibleGrades.length - 1 && styles.dashed]}>
                  <Text style={styles.gradeDate}>{shortDate(e.date)}</Text>
                  <Badge
                    label={e.attendanceStatus === 'مستأذن' ? 'بعذر' : e.attendanceStatus}
                    variant={e.attendanceStatus === 'حاضر' ? 'success' : e.attendanceStatus === 'غائب' ? 'danger' : 'gray'}
                  />
                  <Text style={styles.gradeNote} numberOfLines={1}>{e.note ?? ''}</Text>
                  <Text style={styles.gradeScore}>
                    {e.attendanceStatus === 'مستأذن' ? '—' : `${toAr(e.total)} / ${toAr(e.totalMax ?? 10)}`}
                  </Text>
                </View>
              ))}
              {evaluations.length > 5 && (
                <Pressable haptic="select" onPress={() => setShowAllGrades((v) => !v)} style={styles.showAll}>
                  <Text style={styles.showAllText}>{showAllGrades ? 'عرض أقل' : `عرض الكل (${toAr(evaluations.length)})`}</Text>
                </Pressable>
              )}
            </View>
          )}
        </Card>

        {/* آخر الأنشطة */}
        <Card>
          <CardHeader title="آخر الأنشطة" icon={(c) => <IconHistory size={18} color={c} />} />
          {activity.length === 0 ? (
            <Empty title="لا توجد أنشطة بعد. تظهر هنا واجباتك وتقييماتك أولاً بأول." icon={(c) => <IconHistory size={22} color={c} />} />
          ) : (
            <Timeline items={activity} />
          )}
        </Card>
      </ScrollView>
    </SafeAreaView>
  );
}

function createStyles(theme: AppTheme) {
  const g = theme.goldScale;
  return StyleSheet.create({
    safe: { flex: 1, backgroundColor: theme.bg },
    page: { padding: theme.pagePadding, gap: 14, paddingBottom: 32 },
    mt: { marginTop: 14 },
    heroRow: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', gap: 12 },
    heroCaption: { fontSize: 13, fontFamily: theme.fontRegular, color: 'rgba(251,248,242,0.7)' },
    heroNumRow: { flexDirection: 'row', alignItems: 'baseline', gap: 8, marginTop: 2 },
    heroNum: { fontSize: 44, lineHeight: 54, fontFamily: theme.fontExtraBold, color: g[50], fontVariant: ['tabular-nums'] },
    heroGoal: { fontSize: 18, fontFamily: theme.fontBold, color: g[300] },
    heroPct: { fontSize: 22, fontFamily: theme.fontExtraBold, color: g[300], fontVariant: ['tabular-nums'] },
    heroFacts: { flexDirection: 'row', gap: 8, borderRadius: 12, backgroundColor: 'rgba(255,255,255,0.06)', padding: 12, marginTop: 4 },
    heroFact: { flex: 1, minWidth: 0 },
    heroFactLabel: { fontSize: 11, fontFamily: theme.fontRegular, color: 'rgba(251,248,242,0.6)' },
    heroFactValue: { fontSize: 13, fontFamily: theme.fontBold, color: g[50], marginTop: 2 },
    brandValue: { fontSize: 13, fontFamily: theme.fontBold, color: theme.brand },
    gradeList: { marginTop: 14, borderTopWidth: 1, borderTopColor: theme.input },
    gradeRow: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 10 },
    dashed: { borderBottomWidth: 1, borderBottomColor: theme.input, borderStyle: 'dashed' },
    gradeDate: { minWidth: 56, fontSize: 12, fontFamily: theme.fontRegular, color: theme.textMuted },
    gradeNote: { flex: 1, minWidth: 0, fontSize: 12, fontFamily: theme.fontRegular, color: theme.textMuted },
    gradeScore: { fontSize: 14, fontFamily: theme.fontExtraBold, color: theme.brand, fontVariant: ['tabular-nums'] },
    showAll: { paddingTop: 10, alignItems: 'center' },
    showAllText: { fontSize: 13, fontFamily: theme.fontBold, color: theme.brand },
  });
}
