import { type ReactNode } from 'react';
import { View } from 'react-native';
import Text from '@/components/ui/Text';
import { useAppTheme } from '@/lib/hooks/useAppTheme';
import type {  } from '@/lib/queries/tracks';
import type {  } from '@/lib/queries/teachers';
import { TOTAL_MAX } from '@/lib/evaluationRubric';
import { studentsCount } from './helpers';
import { useReportsStyles } from './styles';
import type { ReportsData } from './useReportsData';

/** Auto insights (web ReportsDashboard): weakest criterion, trend, top halqa, follow-up count. */
export default function ReportInsights({ r }: { r: ReportsData }) {
  const theme = useAppTheme();
  const styles = useReportsStyles();
  const { loading, evalStats, halfSplit, scope, trackEvalStats, m } = r;
  const B = ({ children }: { children: ReactNode }) => <Text style={styles.insightBold}>{children}</Text>;
  type Insight = { key: string; tone: 'warning' | 'success' | 'danger' | 'info'; text: ReactNode };
  const insights: Insight[] = [];
  if (!loading) {
    if (evalStats && evalStats.weakest.pctVal < 70) {
      insights.push({ key: 'weak', tone: 'warning', text: <>«<B>{evalStats.weakest.label}</B>» أضعف معايير التقييم — متوسطه <B>{evalStats.weakest.pctVal}٪</B>، يُنصح بالتركيز عليه في الحلقات القادمة</> });
    }
    if (halfSplit && halfSplit.total >= 0.3) {
      insights.push({ key: 'trend-up', tone: 'success', text: 'متوسط التقييم في تحسّن مستمر خلال آخر الجلسات' });
    } else if (halfSplit && halfSplit.total <= -0.3) {
      insights.push({ key: 'trend-down', tone: 'danger', text: 'متوسط التقييم في تراجع خلال آخر الجلسات — يستحق المتابعة' });
    }
    if (scope === '' && trackEvalStats.length > 1) {
      insights.push({ key: 'top-track', tone: 'info', text: <>حلقة «<B>{trackEvalStats[0].name}</B>» تتصدّر التقييم بمتوسط <B>{trackEvalStats[0].avgTotal}/{TOTAL_MAX}</B></> });
    }
    if (m.atRisk.length > 0) {
      insights.push({ key: 'risk', tone: 'danger', text: <><B>{studentsCount(m.atRisk.length)}</B> {m.atRisk.length === 1 ? 'يحتاج' : 'يحتاجون'} متابعة — غياب أكثر من ٢٥٪ أو متوسط دون ٥ من ١٠</> });
    }
  }
  const insightTone = { warning: theme.tone.gold, success: theme.tone.green, danger: theme.tone.red, info: theme.tone.blue };
  return (
    <>
      {insights.map((it) => (
        <View key={it.key} style={[styles.insight, { backgroundColor: insightTone[it.tone].bg, borderColor: insightTone[it.tone].border }]}>
          <Text style={[styles.insightText, { color: insightTone[it.tone].text }]}>{it.text}</Text>
        </View>
      ))}
    </>
  );
}
