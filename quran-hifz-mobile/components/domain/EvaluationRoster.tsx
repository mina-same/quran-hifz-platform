import Text from '@/components/ui/Text';
import Alert from '@/components/ui/Alert';
import type { DaySchedule } from '@/components/domain/DaySlider';
import type { QuranPlan } from '@/lib/queries/quranPlan';
import { useRosterState } from './evaluation-roster/useRosterState';
import { makeSaveStudent } from './evaluation-roster/saveStudent';
import { useRosterStyles } from './evaluation-roster/styles';
import StudentRow from './evaluation-roster/StudentRow';

export type { StudentEval } from './evaluation-roster/helpers';

export interface RosterContext {
  id: string;
}

interface Props {
  students: { _id: string; name: string }[];
  /** The track the evaluation is filed under. */
  context: RosterContext;
  /** Teacher the evaluation is recorded against. The bulk-evaluate payload
   * requires one, so a screen with no teacher in hand (the admin drill-down)
   * must pass the context's own teacher rather than the signed-in user. */
  teacherId?: string;
  /** Supervisor viewing this track — locks the roster exactly like "no teacher
   * assigned" does (score chips, save/edit buttons), just with an accurate
   * message instead of the no-teacher warning. */
  readOnly?: boolean;
  /** The plan the day's ward comes from, if the context has one linked. */
  linkedPlan?: QuranPlan;
  /** The day being recorded, from `useDaySchedule`. */
  daySchedule: DaySchedule;
  /** Rendered inside the empty state instead of the default copy. */
  emptyLabel?: string;
  /** Extra content for an expanded student row, above the save button — the
   * track drill-down uses it to hang the individual-plan panel off each row.
   * No longer carries a per-day type: a day can now cover more than one type
   * at once, and the one current caller (the individual-plan panel) shows
   * every type's occurrences together rather than one panel per type. */
  renderExtra?: (student: { _id: string; name: string }) => React.ReactNode;
  /** Track drill-down only (web TeacherTrackDetail's `noActivePlan`): the
   * context has no scheduled days, so saving stays disabled until a plan is
   * added. */
  noActivePlan?: boolean;
}

/**
 * The per-student attendance + evaluation roster: today's assigned ward
 * (الورد المقرر), the actual point the student reached (الورد الفعلي) with the
 * reflow preview, the three rubric score rows, and a per-student save that
 * feeds the outcome back into their individual plan overlay.
 *
 * Owns all of its own state and mutations so both the teacher's attendance
 * screen and the track drill-down can drop it in unchanged.
 */
export default function EvaluationRoster({
  students, context, teacherId, linkedPlan, daySchedule, emptyLabel, renderExtra, readOnly, noActivePlan,
}: Props) {
  const styles = useRosterStyles();
  const r = useRosterState({ students, context, linkedPlan, daySchedule });
  const saveStudent = makeSaveStudent(r, { teacherId, readOnly, linkedPlan });

  if (students.length === 0) {
    return <Text style={styles.muted}>{emptyLabel ?? 'لا يوجد طلاب'}</Text>;
  }

  return (
    <>
      {readOnly ? (
        <Alert variant="warning">
          العرض للاطلاع فقط — لا يمكن للمشرف تسجيل الحضور أو التقييم.
        </Alert>
      ) : !teacherId && (
        <Alert variant="warning">
          لا يمكن تسجيل الحضور والتقييم — لا يوجد معلم مُسنَد لهذا السياق.
        </Alert>
      )}

      {students.map((st, i) => (
        <StudentRow
          key={st._id}
          st={st}
          last={i === students.length - 1}
          r={r}
          teacherId={teacherId}
          readOnly={readOnly}
          noActivePlan={noActivePlan}
          renderExtra={renderExtra}
          saveStudent={saveStudent}
        />
      ))}
    </>
  );
}
