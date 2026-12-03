import { View } from 'react-native';
import Text from '@/components/ui/Text';
import Card from '@/components/ui/Card';
import CardHeader from '@/components/ui/CardHeader';
import Badge from '@/components/ui/Badge';
import ProgressBar from '@/components/ui/ProgressBar';
import Donut from '@/components/ui/Donut';
import Leaderboard from '@/components/ui/Leaderboard';
import Tile, { tileGridStyle } from '@/components/ui/Tile';
import { useAppTheme } from '@/lib/hooks/useAppTheme';
import StudentReportPanel from '@/components/domain/StudentReportPanel';
import ReportChartLine from '@/components/domain/ReportChartLine';
import { type EvaluationScores } from '@/lib/queries/evaluations';
import type {  } from '@/lib/queries/tracks';
import { KPI_STATUS, type KPI } from '@/lib/queries/kpis';
import { textStart } from '@/lib/theme';
import type {  } from '@/lib/queries/teachers';
import { TOTAL_MAX } from '@/lib/evaluationRubric';
import { tierOf, TIER_TONE, Sparkline } from './helpers';
import { useReportsStyles } from './styles';
import type { ReportsData } from './useReportsData';

/** Evaluation sections: hero, rubric tiles, trend, leaderboards, halqa comparison, progress donut, admin workload + KPIs, per-student panel. */
export default function EvalSections({ r, showAdmin, kpis }: { r: ReportsData; showAdmin: boolean; kpis: KPI[] }) {
  const theme = useAppTheme();
  const styles = useReportsStyles();
  const { evalStats, totalDelta, trendData, halfSplit, evalTop, evalWatch, trackEvalStats, progBuckets, m, teacherRows, maxTeacherCount, students, scopedFilter, aggregateTitle } = r;
  const dimColor: Record<keyof EvaluationScores, string> = {
    attendance: theme.brown,
    hifz: theme.green,
    tajweed: theme.blue,
    talawah: theme.gold,
  };
  if (!evalStats) return null;
  return (
    <>
              {/* Hero: big headline number + sparkline + guarded trend delta */}
              <Card>
                <Text style={styles.heroEyebrow}>الأداء العام</Text>
                <View style={styles.heroNumberRow}>
                  <Text style={styles.heroNumber}>{evalStats.avgTotal}</Text>
                  <Text style={styles.heroMax}>/ {TOTAL_MAX}</Text>
                  <Badge label={tierOf(evalStats.avgTotalPct)} variant={TIER_TONE[tierOf(evalStats.avgTotalPct)]} />
                </View>
                {totalDelta !== null && Math.abs(totalDelta) >= 0.1 && (
                  <View style={[styles.deltaChip, totalDelta > 0 ? styles.deltaUp : styles.deltaDown]}>
                    <Text style={[styles.deltaText, { color: totalDelta > 0 ? theme.green : theme.red }]}>
                      {totalDelta > 0 ? '▲' : '▼'} {Math.abs(totalDelta)} عن الفترة السابقة
                    </Text>
                  </View>
                )}
                <View style={{ height: 44, marginTop: 12 }}>
                  <Sparkline values={trendData.map((d) => d.avg)} height={44} color={theme.gold} />
                </View>
                <Text style={styles.heroMeta}>{evalStats.sessions} جلسة تقييم مسجّلة</Text>
              </Card>

              {/* 4 rubric-dimension tiles */}
              <View style={tileGridStyle}>
                {evalStats.dims.map((d) => (
                  <Tile
                    key={d.key}
                    label={d.label}
                    value={`${d.pctVal}٪`}
                    sub={halfSplit && Math.abs(halfSplit[d.key]) >= 0.1 ? (halfSplit[d.key] > 0 ? '▲' : '▼') : undefined}
                    color={dimColor[d.key]}
                    span={1}
                  />
                ))}
              </View>

              {/* Cohort-wide trend */}
              <Card>
                <CardHeader title="تطور متوسط التقييم عبر الزمن" />
                {trendData.length < 2 ? (
                  <Text style={styles.muted}>يلزم أكثر من جلسة تقييم واحدة لعرض الاتجاه</Text>
                ) : (
                  <ReportChartLine data={trendData.map((d) => ({ label: d.label, value: d.avg }))} color={theme.greenAccent} area valueLabel="متوسط التقييم" />
                )}
              </Card>

              {/* Top achievers / needs-attention */}
              <Card>
                <CardHeader title="الأعلى تقييماً" />
                {evalTop.length > 0 ? <Leaderboard rows={evalTop} variant="leader" /> : <Text style={styles.muted}>لا توجد تقييمات كافية بعد</Text>}
              </Card>
              <Card>
                <CardHeader title="بحاجة لمتابعة" right={<Badge label={`${evalWatch.length}`} variant="red" />} />
                {evalWatch.length > 0 ? (
                  <Leaderboard rows={evalWatch} variant="watch" />
                ) : (
                  <Text style={styles.muted}>لا يوجد طلاب بتقييم منخفض — الحمد لله</Text>
                )}
              </Card>
              {/* Track comparison — only when more than one track has eval data in scope */}
              {trackEvalStats.length > 1 && (
                <Card>
                  <CardHeader title="مقارنة المسارات في التقييم" subtitle={`${trackEvalStats.length} مسار`} />
                  <View style={styles.section}>
                    {trackEvalStats.map((t) => (
                      <View key={t.name} style={styles.halqaRow}>
                        <View style={styles.rowBetween}>
                          <Text style={styles.bold} numberOfLines={1}>{t.name}</Text>
                          <Text style={[styles.bold, { color: theme.green }]}>{t.avgTotal}/{TOTAL_MAX}</Text>
                        </View>
                        <ProgressBar value={t.avgTotal} max={TOTAL_MAX} color={theme.green} showPercent={false} />
                        <Text style={styles.mutedSmall}>
                          حضور {t.avgAttendance}٪ · حفظ {t.avgHifz}٪ · تجويد {t.avgTajweed}٪ · تلاوة {t.avgTalawah}٪ · {t.count} جلسة
                        </Text>
                      </View>
                    ))}
                  </View>
                </Card>
              )}

              {/* Hifz-progress distribution — independent of evaluations */}
              <Card>
                <CardHeader title="توزيع إنجاز الحفظ" />
                <Donut
                  data={[
                    { label: 'ممتاز (٩٠٪+)', value: progBuckets.high, color: theme.green },
                    { label: 'جيد (٧٥–٩٠٪)', value: progBuckets.mid, color: theme.greenLight },
                    { label: 'متوسط (٥٠–٧٥٪)', value: progBuckets.low, color: theme.gold },
                    { label: 'دون ٥٠٪', value: progBuckets.risk, color: theme.red },
                  ]}
                  centerValue={`${m.avgProg}٪`}
                  centerLabel="متوسط الإنجاز"
                />
              </Card>

              {/* Admin-only: org-wide teacher workload */}
              {showAdmin && teacherRows.length > 0 && (
                <Card>
                  <CardHeader title="توزيع عبء المعلمين" subtitle={`${teacherRows.length} معلم`} />
                  <View style={styles.section}>
                    {teacherRows.map((t) => (
                      <View key={t.id} style={styles.halqaRow}>
                        <View style={styles.rowBetween}>
                          <Text style={[styles.bold, { flex: 1 }]} numberOfLines={1}>{t.name}</Text>
                          <Text style={styles.bold}>{t.count}</Text>
                        </View>
                        <ProgressBar value={t.count} max={maxTeacherCount} color={theme.greenLight} showPercent={false} />
                      </View>
                    ))}
                  </View>
                </Card>
              )}

              {/* Admin-only: org-wide KPI scorecard */}
              {showAdmin && kpis.length > 0 && (
                <Card>
                  <CardHeader title="مؤشرات الأداء" subtitle="تقييم المؤسسة" />
                  <View style={styles.section}>
                    {kpis.map((k) => (
                      <View key={k._id} style={styles.kpiItem}>
                        <View style={styles.rowBetween}>
                          <Text style={[styles.bold, { flex: 1 }]}>{k.indicator}</Text>
                          <Text style={styles.bold}>{k.actual} / {k.target}</Text>
                        </View>
                        <ProgressBar value={k.progress} showPercent={false} />
                        <View style={styles.kpiMeta}>
                          <Badge label={KPI_STATUS[k.status].label} variant={KPI_STATUS[k.status].variant} />
                          <Text style={[styles.mutedSmall, { flex: 1, textAlign: textStart }]}>{k.hint}</Text>
                        </View>
                      </View>
                    ))}
                  </View>
                </Card>
              )}

              {/* Detailed per-student report — mirrors the web's StudentReportPanel */}
              <StudentReportPanel
                students={students.map((st) => ({ _id: st._id, name: st.name }))}
                aggregateFilter={scopedFilter}
                aggregateTitle={aggregateTitle}
              />
    </>
  );
}
