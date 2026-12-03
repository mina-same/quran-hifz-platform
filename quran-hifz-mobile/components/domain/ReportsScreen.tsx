import Card from '@/components/ui/Card';
import StatsRow from '@/components/ui/StatsRow';
import Alert from '@/components/ui/Alert';
import { SkeletonRows } from '@/components/ui/Skeleton';
import { useAppTheme } from '@/lib/hooks/useAppTheme';
import { type StudentFilters } from '@/lib/queries/students';
import type { Track } from '@/lib/queries/tracks';
import { type KPI } from '@/lib/queries/kpis';
import type { Teacher } from '@/lib/queries/teachers';
import { TOTAL_MAX } from '@/lib/evaluationRubric';
import { type GenderScope } from '@/lib/constants/genderScope';
import { useReportsData } from './reports/useReportsData';
import ExportCard from './reports/ExportCard';
import ScopePicker from './reports/ScopePicker';
import ReportInsights from './reports/ReportInsights';
import EvalSections from './reports/EvalSections';

interface Props {
  /** Scopes every widget to this cohort by default (admin: {} for school-wide; teacher: {track: '<id1>,<id2>,...'}). */
  baseFilter: StudentFilters;
  tracks: Track[];
  /** Label for the "no scope selected" tab, e.g. "كل المدرسة" / "كل مساراتي". */
  scopeAllLabel: string;
  showAdmin?: boolean;
  kpis?: KPI[];
  teachers?: Teacher[];
  genderScope?: GenderScope;
}

/** Shared reports engine driving both admin/reports.tsx and teacher/reports.tsx — mobile
 * adaptation of the web's bento-grid ReportsDashboard.tsx into a vertical stat-card stack. */
export default function ReportsScreen({ baseFilter, tracks, scopeAllLabel, showAdmin = false, kpis = [], teachers = [], genderScope = 'all' }: Props) {
  const theme = useAppTheme();
  const r = useReportsData({ baseFilter, tracks, showAdmin, teachers, genderScope });
  const { m, evalStats, students, scopeGroups, loading, noStudentsMsg } = r;

  return (
    <>
      <StatsRow
        stats={[
          { label: 'متوسط التقييم العام', value: evalStats ? `${evalStats.avgTotal}/${TOTAL_MAX}` : '—', color: theme.gold },
          { label: 'متوسط الحضور', value: `${m.avgAtt}٪`, color: theme.blue },
          { label: 'متوسط إنجاز الحفظ', value: `${m.avgProg}٪`, color: theme.green },
          { label: 'ذوو المتابعة', value: m.atRisk.length, color: m.atRisk.length > 0 ? theme.red : theme.green },
        ]}
      />
      {students.length > 0 && <ExportCard r={r} showAdmin={showAdmin} />}

      {scopeGroups.length > 0 && <ScopePicker r={r} scopeAllLabel={scopeAllLabel} />}

      <ReportInsights r={r} />

      {loading ? (
        <Card>
          <SkeletonRows count={5} />
        </Card>
      ) : students.length === 0 ? (
        <Card>
          <Alert variant="info">{noStudentsMsg}</Alert>
        </Card>
      ) : (
        <>
          {!evalStats ? (
            <Card>
              <Alert variant="info">لا توجد تقييمات مسجّلة بعد لهذا النطاق</Alert>
            </Card>
          ) : (
            <EvalSections r={r} showAdmin={showAdmin} kpis={kpis} />
          )}
        </>
      )}
    </>
  );
}
