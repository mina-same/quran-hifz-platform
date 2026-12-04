import { SkeletonRows } from '@/components/ui/Skeleton';
import { View } from 'react-native';
import Text from '@/components/ui/Text';
import Card from '@/components/ui/Card';
import CardHeader from '@/components/ui/CardHeader';
import Button from '@/components/ui/Button';
import Alert from '@/components/ui/Alert';
import TeacherStudentPlanToggle from '@/components/domain/TeacherStudentPlanToggle';
import EvaluationRoster from '@/components/domain/EvaluationRoster';
import TrackStudentsPanel from '@/components/domain/TrackStudentsPanel';
import DailyReportPrompt from '@/components/domain/DailyReportPrompt';
import DaySlider from '@/components/domain/DaySlider';
import { type Track } from '@/lib/queries/tracks';
import { useAppTheme } from '@/lib/hooks/useAppTheme';

import { IconCalendarOff, IconClock, IconMessage2, IconPlus } from '@tabler/icons-react-native';
import { fmtDayLabel } from '@/lib/date';
import { planCoversStudent } from './helpers';
import { useTrackDetailStyles } from './styles';
import type { TrackDetailState } from './useTrackDetailState';

/** «الطلاب» tab: capacity, roster panel, day slider, daily report prompt, evaluation roster. */
export default function StudentsTab({ d, track }: { d: TrackDetailState; track: Track }) {
  const theme = useAppTheme();
  const s = useTrackDetailStyles();
  const { studentsLoading, readOnly, roster, role, daySchedule, setDayNotice, setSelectedDate, dayNotice, scheduledSorted, isFutureDay, trackId, effectiveDate, evaluatingTeacherId, linkedPlan, createNewPlan, setShowMessageParents } = d;
  const enrolledCount = roster.length;
  const capacityPct = Math.min(100, Math.round((enrolledCount / track.maxStudents) * 100));
  const barClr = capacityPct >= 90 ? theme.tone.red.text : capacityPct >= 70 ? theme.tone.gold.text : theme.green;
  return (
        <>
          <Card>
            <CardHeader
              title="عدد الطلاب"
              right={<Text style={[s.capacityValue, { color: barClr }]}>{enrolledCount} / {track.maxStudents}</Text>}
            />
            {!readOnly && roster.length > 0 && (
              <Button
                label="مراسلة أولياء الأمور"
                variant="outline"
                size="sm"
                icon={<IconMessage2 size={15} color={theme.greenAccent} />}
                onPress={() => setShowMessageParents(true)}
                style={{ marginBottom: 10 }}
              />
            )}
            <TrackStudentsPanel track={track} canTransfer={role === 'admin'} />
          </Card>

          <DaySlider
            schedule={daySchedule}
            onSelect={(iso) => { setDayNotice(null); setSelectedDate(iso); }}
            onBlocked={(iso) => setDayNotice(`${fmtDayLabel(iso)} — هذا اليوم غير مشمول بخطة الحفظ الحالية`)}
          />

          {!!dayNotice && (
            <Alert variant="warning" icon={<IconCalendarOff size={16} color={theme.tone.gold.text} />}>
              {dayNotice}
            </Alert>
          )}

          {scheduledSorted.length === 0 && (
            <Alert variant="warning">
              لا يوجد خطة حفظ نشطة لهذا المسار — لا يمكن تسجيل الحضور والتقييم قبل إضافة خطة. أضف خطة من تبويب "الخطة" أولاً لتفعيل التسجيل والتقويم.
            </Alert>
          )}

          {isFutureDay && (
            <Alert variant="warning" icon={<IconClock size={16} color={theme.tone.gold.text} />}>
              هذا اليوم لم يحن بعد — لا يمكن تسجيل الحضور والتقييم مسبقًا لجلسة لم تُعقد.
            </Alert>
          )}

          {!readOnly && (
            <DailyReportPrompt
              trackId={trackId}
              date={effectiveDate}
              studentIds={roster.map((st) => st._id)}
              disabled={isFutureDay}
              inline={role === 'admin'}
            />
          )}

          <Card noPadding>
            <CardHeader
              title="طلاب المسار"
              subtitle={fmtDayLabel(effectiveDate)}
              style={{ padding: 16, paddingBottom: 8 }}
            />
            <View style={{ paddingHorizontal: 16, paddingBottom: 16, gap: 10 }}>
{studentsLoading ? (
                <View testID="roster-loading"><SkeletonRows count={5} /></View>
              ) : (
              <EvaluationRoster
                students={roster}
                context={{ id: trackId }}
                teacherId={evaluatingTeacherId}
                readOnly={readOnly}
                linkedPlan={linkedPlan}
                daySchedule={daySchedule}
                emptyLabel="لا يوجد طلاب مسجّلون بعد"
                noActivePlan={scheduledSorted.length === 0}
                renderExtra={(student) => (
                  linkedPlan && planCoversStudent(linkedPlan, student._id)
                    ? <TeacherStudentPlanToggle plan={linkedPlan} studentId={student._id} studentName={student.name} readOnly={readOnly} />
                    : !readOnly && (
                      <Button
                        label="أضف خطة للمسار"
                        variant="ghost"
                        size="sm"
                        icon={<IconPlus size={15} color={theme.green} />}
                        onPress={createNewPlan}
                      />
                    )
                )}
              />
              )}
            </View>
          </Card>
        </>
  );
}
