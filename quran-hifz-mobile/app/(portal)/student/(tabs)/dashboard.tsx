import { useMemo, useState } from 'react';
import { ScrollView, View, RefreshControl } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  IconBook,
  IconCalendarCheck,
  IconStar,
  IconMicrophone,
  IconBuildingMosque,
  IconRoute,
  IconMapPin,
  IconCalendar,
  IconClock,
  IconLayoutGrid,
  IconChartAreaLine,
  IconChartLine,
  IconHistory } from '@tabler/icons-react-native';
import Text from '@/components/ui/Text';
import HomeGreeting from '@/components/layout/HomeGreeting';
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
import Timeline from '@/components/ui/Timeline';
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
import { useAppTheme } from '@/lib/hooks/useAppTheme';

import { buildActivity, shortDate } from '@/components/domain/student-dashboard/activity';
import { createStyles } from '@/components/domain/student-dashboard/styles';
import type { ApiError } from '@/lib/api';
import Button from '@/components/ui/Button';

/** Juz target of each memorisation path (web PATH_GOAL). */
const PATH_GOAL: Record<string, number> = {
  'حفظ كامل': 30,
  'عشرون جزءاً': 20,
  'عشرة أجزاء': 10,
  'خمسة أجزاء': 5,
};

/** Web StudentDashboard: ayah, stats, journey tile, halqa card, juz map, grade trend, activity. */
export default function StudentDashboard() {
  const theme = useAppTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);
  const authUser = usePortalStore((s) => s.authUser);
  const studentId = authUser?.profileId;

  const { data: student, isLoading: studentLoading, isError: studentError, error: studentErr, isRefetching: studentRefetching, refetch: refetchStudent } = useStudent(studentId);
  const logout = usePortalStore((s) => s.logout);
  const { data: homework = [], isLoading: hwLoading, isRefetching: hwRefetching, refetch: refetchHw } = useHomework({ student: studentId });
  const trackObj = student && typeof student.track === 'object' ? student.track : null;
  const trackId = trackObj?._id ?? (student && typeof student.track === 'string' ? student.track : undefined);
  const juz = useStudentJuz(studentId, trackId);
  const { data: evaluations = [], isRefetching: evalRefetching, refetch: refetchEvals } = useEvaluations(studentId ? { student: studentId } : undefined);
  const [showAllGrades, setShowAllGrades] = useState(false);

  const sortedEvals = useMemo(() => [...evaluations].sort((a, b) => a.date.localeCompare(b.date)), [evaluations]);

  const activity = useMemo(() => buildActivity(homework, evaluations), [homework, evaluations]);

  const isLoading = studentLoading || hwLoading;
  const isRefetching = studentRefetching || hwRefetching || evalRefetching;
  const onRefresh = () => {
    refetchStudent();
    refetchHw();
    refetchEvals();
  };

  const header = (
    <View style={{ paddingHorizontal: theme.pagePadding, paddingTop: 12, paddingBottom: 4 }}>
      <HomeGreeting name={student?.name ?? authUser?.name ?? ''} />
    </View>
  );

  if (isLoading) {
    return (
      <SafeAreaView style={styles.safe} edges={['top']}>
        {header}
        <View style={styles.page}><SkeletonRows count={6} /></View>
      </SafeAreaView>
    );
  }

  // The login works but its student profile is gone (deleted/unlinked): say so
  // and give a way out, instead of a dead-end "couldn't load".
  if ((studentErr as ApiError | null)?.status === 404) {
    return (
      <SafeAreaView style={styles.safe} edges={['top']}>
        {header}
        <View style={styles.page}>
          <Empty
            title="حسابك غير مرتبط بملف طالب"
            hint="تواصل مع إدارة الجمعية لربط حسابك بملفك في الحلقة."
            action={<Button label="تسجيل الخروج" variant="ghost" onPress={() => { logout(); }} />}
          />
        </View>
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
