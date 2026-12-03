import { View } from 'react-native';
import Text from '@/components/ui/Text';
import Pressable from '@/components/ui/Pressable';
import { IconDownload } from '@tabler/icons-react-native';
import Card from '@/components/ui/Card';
import CardHeader from '@/components/ui/CardHeader';
import { useAppTheme } from '@/lib/hooks/useAppTheme';
import type {  } from '@/lib/queries/tracks';
import ReportPromoPdfExport from '@/components/domain/ReportPromoPdfExport';
import type {  } from '@/lib/queries/teachers';
import { useReportsStyles } from './styles';
import { studentNameOf } from './helpers';
import { shareCsv } from '@/lib/csv';
import { legacyScoresOf } from '@/lib/evaluationRubric';
import type { ReportsData } from './useReportsData';

/** «تصدير التقارير»: CSV exports through the share sheet, plus the admin PDF. */
export default function ExportCard({ r, showAdmin }: { r: ReportsData; showAdmin: boolean }) {
  const theme = useAppTheme();
  const styles = useReportsStyles();
  const { evaluations, trackEvalStats, m } = r;

  /* ── exports: the phone has no download, so each report goes out through the
   *  OS share sheet (Mail / Files / Drive) with the same columns as the web. ── */
  const exportItems = [
    {
      label: 'تقرير التقييمات',
      disabled: evaluations.length === 0,
      run: () => shareCsv(
        'تقرير التقييمات',
        ['الطالب', 'التاريخ', 'حضور', 'حفظ', 'تجويد', 'تلاوة', 'المجموع'],
        evaluations.map((e) => [
          studentNameOf(e), e.date.slice(0, 10),
          legacyScoresOf(e).attendance, legacyScoresOf(e).hifz, legacyScoresOf(e).tajweed, legacyScoresOf(e).talawah, e.total,
        ]),
      ),
    },
    {
      label: 'مقارنة المسارات (تقييم)',
      disabled: trackEvalStats.length === 0,
      run: () => shareCsv(
        'تقرير المسارات - تقييم',
        ['المسار', 'متوسط الحضور', 'متوسط الحفظ', 'متوسط التجويد', 'متوسط التلاوة', 'المتوسط الكلي', 'عدد الجلسات'],
        trackEvalStats.map((t) => [
          t.name, `${t.avgAttendance}%`, `${t.avgHifz}%`, `${t.avgTajweed}%`, `${t.avgTalawah}%`, t.avgTotal, t.count,
        ]),
      ),
    },
    {
      label: 'تقرير ذوي المتابعة',
      disabled: m.atRisk.length === 0,
      run: () => shareCsv(
        'تقرير الطلاب ذوي المتابعة',
        ['الطالب', 'المسار', 'نسبة الحضور', 'نسبة الإنجاز'],
        m.atRisk.map((st) => [
          st.name,
          typeof st.track === 'object' && st.track ? st.track.title : '—',
          `${st.attendancePct}%`,
          `${st.progressPct}%`,
        ]),
      ),
    },
  ];

  return (
        <Card>
          <CardHeader title="تصدير التقارير" />
          <View style={styles.exportList}>
            {exportItems.map((it) => (
              <Pressable
                key={it.label}
                style={[styles.exportBtn, it.disabled && styles.exportBtnDisabled]}
                disabled={it.disabled}
                onPress={it.run}
              >
                <IconDownload size={15} color={it.disabled ? theme.textMuted : theme.green} />
                <Text style={[styles.exportText, it.disabled && { color: theme.textMuted }]}>{it.label}</Text>
              </Pressable>
            ))}
          </View>
          {showAdmin && <ReportPromoPdfExport />}
        </Card>
  );
}
