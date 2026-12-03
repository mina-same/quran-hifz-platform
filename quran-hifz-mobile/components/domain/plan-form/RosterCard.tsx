import Card from '@/components/ui/Card';
import CardHeader from '@/components/ui/CardHeader';
import Button from '@/components/ui/Button';
import IndividualPlanPanel from '@/components/domain/IndividualPlanPanel';
import Text from '@/components/ui/Text';
import { View } from 'react-native';
import { usePlanFormStyles } from './styles';
import type { PlanFormState } from './usePlanForm';

export default function RosterCard({ pf }: { pf: PlanFormState }) {
  const s = usePlanFormStyles();
  const { rosterStudents, planRecord, panelStudentId, setPanelStudentId, progressByStudentId } = pf;
  if (rosterStudents.length === 0) return null;
  return (
          <Card>
            <CardHeader title="طلاب الخطة" />
            {!planRecord && (
              <Text style={s.rosterNote}>احفظ الخطة أولاً لتتمكن من إدارة خطط الطلاب الفردية</Text>
            )}
            <View style={{ gap: 8 }}>
              {rosterStudents.map((st) => (
                <View key={st._id} style={s.rosterRow}>
                  <View style={s.rosterHead}>
                    <Text style={s.rosterName}>{st.name}</Text>
                    {st.level != null && <Text style={s.rosterLevel}>المستوى {st.level}</Text>}
                  </View>
                  {planRecord && (
                    <Button
                      size="sm"
                      variant="ghost"
                      label={panelStudentId === st._id
                        ? 'إخفاء الخطة الفردية'
                        : progressByStudentId[st._id]?.progressIsPersisted ? 'عرض الخطة الفردية' : 'أنشئ خطة فردية'}
                      onPress={() => setPanelStudentId((cur) => (cur === st._id ? null : st._id))}
                    />
                  )}
                  {planRecord && panelStudentId === st._id && (
                    planRecord.segments.length > 1
                      ? planRecord.segments.map((seg) => (
                        <IndividualPlanPanel key={seg.type} planId={planRecord._id} studentId={st._id} studentName={st.name} basePlan={planRecord} type={seg.type} />
                      ))
                      : <IndividualPlanPanel planId={planRecord._id} studentId={st._id} studentName={st.name} basePlan={planRecord} />
                  )}
                </View>
              ))}
            </View>
          </Card>
  );
}
