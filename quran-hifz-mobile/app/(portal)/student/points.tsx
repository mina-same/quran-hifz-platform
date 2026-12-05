import { useMemo } from 'react';
import { ScrollView, View, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { IconStar } from '@tabler/icons-react-native';
import Text from '@/components/ui/Text';
import StatsRow from '@/components/ui/StatsRow';
import Card from '@/components/ui/Card';
import CardHeader from '@/components/ui/CardHeader';
import ProgressBar from '@/components/ui/ProgressBar';
import Empty from '@/components/ui/Empty';
import { SkeletonRows } from '@/components/ui/Skeleton';
import { levelsFor } from '@/components/domain/student-points/levels';
import { useMyRanking } from '@/lib/queries/rankings';
import { useEvaluations } from '@/lib/queries/evaluations';
import { usePortalStore } from '@/lib/store/portalStore';
import { useAppTheme } from '@/lib/hooks/useAppTheme';
import { fmtDayLabel } from '@/lib/date';
import { toAr } from '@/lib/format';
import { textStart } from '@/lib/theme';

type AppTheme = ReturnType<typeof useAppTheme>;

/** «نقاطي» on the student's real data: /rankings/me totals + their own evaluations as the history. */
export default function StudentPoints() {
  const theme = useAppTheme();
  const s = useMemo(() => createS(theme), [theme]);
  const studentId = usePortalStore((st) => st.authUser?.profileId);
  const ranking = useMyRanking('all');
  const evals = useEvaluations(studentId ? { student: studentId } : undefined);

  const me = ranking.data?.me;
  const points = Math.round(me?.points ?? 0);
  const { levels, current } = levelsFor(points);
  const history = useMemo(
    () => [...(evals.data ?? [])].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 15),
    [evals.data],
  );

  const STATS = [
    { label: 'إجمالي النقاط', value: toAr(points), color: theme.gold },
    { label: 'ترتيبي في الحلقة', value: me ? `${toAr(me.rankInTrack)} من ${toAr(me.trackSize)}` : '—', color: theme.green },
    { label: 'أيام نشطة', value: toAr(me?.days ?? 0), color: theme.blue },
    { label: 'المستوى الحالي', value: current.label, color: theme.green },
  ];

  return (
    <SafeAreaView style={s.safe} edges={['bottom']}>
      <ScrollView contentContainerStyle={s.page} showsVerticalScrollIndicator={false}>
        {ranking.isLoading ? <SkeletonRows count={2} rowHeight={70} /> : <StatsRow stats={STATS} />}

        <Card>
          <CardHeader title="المستويات" />
          {levels.map((lv) => (
            <View key={lv.label} style={[s.level, lv.active && s.levelActive]}>
              <Text style={[s.levelLabel, lv.active && s.levelLabelActive]}>{lv.label}</Text>
              <View style={s.levelBar}>
                <ProgressBar value={lv.pct} showPercent={false} color={lv.active ? theme.gold : undefined} />
              </View>
              <Text style={s.range}>{lv.range}</Text>
            </View>
          ))}
        </Card>

        <Card>
          <CardHeader title="تاريخ النقاط" subtitle="من تقييمات الحلقة" />
          {evals.isLoading && <SkeletonRows count={4} />}
          {!evals.isLoading && history.length === 0 && (
            <Empty title="لا توجد نقاط بعد" hint="تُحتسب النقاط من تقييمك في الحلقة" icon={(c) => <IconStar size={26} color={c} />} />
          )}
          {history.map((e, i) => {
            const present = e.attendanceStatus === 'حاضر';
            return (
              <View key={e._id} style={[s.hist, i > 0 && s.histBorder]}>
                <Text style={s.histDate}>{fmtDayLabel(e.date.slice(0, 10))}</Text>
                <Text style={s.histText} numberOfLines={1}>
                  {present ? 'تقييم الحلقة' : e.attendanceStatus === 'غائب' ? 'غياب' : 'غياب بعذر'}
                </Text>
                <Text style={[s.histPts, { color: present ? theme.tone.green.text : theme.textMuted }]}>
                  {present ? `+${toAr(Math.round(e.total * 10) / 10)}` : '—'}
                </Text>
              </View>
            );
          })}
        </Card>
      </ScrollView>
    </SafeAreaView>
  );
}

function createS(theme: AppTheme) {
  return StyleSheet.create({
    safe: { flex: 1, backgroundColor: theme.bg },
    page: { padding: theme.pagePadding, gap: 14, paddingBottom: 32 },
    level: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 8, paddingHorizontal: 8, borderRadius: 10 },
    levelActive: { backgroundColor: theme.tone.gold.bg },
    levelLabel: { width: 56, fontSize: 13, fontFamily: theme.fontRegular, color: theme.textMuted, textAlign: textStart },
    levelLabelActive: { fontFamily: theme.fontBold, color: theme.text },
    levelBar: { flex: 1 },
    range: { width: 72, fontSize: 11, fontFamily: theme.fontRegular, color: theme.textMuted, textAlign: 'center' },
    hist: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 10 },
    histBorder: { borderTopWidth: 1, borderTopColor: theme.border },
    histDate: { width: 72, fontSize: 12, fontFamily: theme.fontRegular, color: theme.textMuted, textAlign: textStart },
    histText: { flex: 1, fontSize: 13, fontFamily: theme.fontBold, color: theme.text, textAlign: textStart },
    histPts: { fontSize: 14, fontFamily: theme.fontExtraBold, fontVariant: ['tabular-nums'] },
  });
}
