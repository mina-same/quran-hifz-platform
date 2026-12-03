import Card from '@/components/ui/Card';
import CardHeader from '@/components/ui/CardHeader';
import FormGroup from '@/components/forms/FormGroup';
import FormInput from '@/components/forms/FormInput';
import FormDatePicker from '@/components/forms/FormDatePicker';
import Text from '@/components/ui/Text';
import Pressable from '@/components/ui/Pressable';
import { View } from 'react-native';
import { usePlanFormStyles } from './styles';
import type { PlanFormState } from './usePlanForm';

export default function DurationCard({ pf }: { pf: PlanFormState }) {
  const s = usePlanFormStyles();
  const { form, sf } = pf;
  return (
        <Card>
          <CardHeader title="مدة الخطة" />
          <FormGroup label="تاريخ البداية" required>
            <FormDatePicker value={form.startDate} onChange={(v) => sf('startDate', v)} />
            <Text style={s.typeHint}>يمكن اختيار تاريخ في الماضي إذا كانت الخطة قد بدأت بالفعل</Text>
          </FormGroup>

          <View style={{ height: 12 }} />
          <Text style={s.segRangeLabel}>نهاية الخطة</Text>
          <View style={s.rowGroup}>
            <Pressable haptic="select" style={[s.toggleBtn, form.endType === 'activeDays' && s.toggleBtnActive]} onPress={() => sf('endType', 'activeDays')}>
              <Text style={[s.toggleBtnText, form.endType === 'activeDays' && s.toggleBtnTextActive]}>عدد الأيام النشطة</Text>
            </Pressable>
            <Pressable haptic="select" style={[s.toggleBtn, form.endType === 'date' && s.toggleBtnActive]} onPress={() => sf('endType', 'date')}>
              <Text style={[s.toggleBtnText, form.endType === 'date' && s.toggleBtnTextActive]}>تاريخ محدد</Text>
            </Pressable>
          </View>

          <View style={{ height: 12 }} />
          {form.endType === 'activeDays' ? (
            <FormGroup label="عدد الأيام النشطة" required>
              <FormInput keyboardType="number-pad" value={form.activeDaysCount} onChangeText={(v) => sf('activeDaysCount', v)} />
            </FormGroup>
          ) : (
            <FormGroup label="تاريخ الانتهاء" required>
              <FormDatePicker value={form.endDate} onChange={(v) => sf('endDate', v)} />
            </FormGroup>
          )}
        </Card>
  );
}
