import Card from '@/components/ui/Card';
import FormGroup from '@/components/forms/FormGroup';
import FormInput from '@/components/forms/FormInput';
import FormTextarea from '@/components/forms/FormTextarea';
import FormSelect from '@/components/forms/FormSelect';
import PlanStudentPicker from '@/components/domain/PlanStudentPicker';
import { PLAN_TYPES } from './helpers';
import Text from '@/components/ui/Text';
import Pressable from '@/components/ui/Pressable';
import { View } from 'react-native';
import { usePlanFormStyles } from './styles';
import type { PlanFormState } from './usePlanForm';

export default function BasicsCard({ pf }: { pf: PlanFormState }) {
  const s = usePlanFormStyles();
  const { form, sf, planRecord, setOpenWard, toggleType, tracks, profileId, setTeacherSel, allStudents, teacherSel, teacherOptions } = pf;
  return (
        <Card>
          <FormGroup label="اسم الخطة" required>
            <FormInput placeholder="مثال: حفظ جزء عم" value={form.name} onChangeText={(v) => sf('name', v)} />
          </FormGroup>

          <View style={{ height: 12 }} />
          <Pressable
            haptic="select"
            disabled={!!planRecord}
            onPress={() => setOpenWard(!form.openWard)}
            style={[s.openToggle, form.openWard && s.openToggleOn, !!planRecord && { opacity: 0.75 }]}
            accessibilityRole="checkbox"
            accessibilityState={{ checked: form.openWard, disabled: !!planRecord }}
          >
            <View style={[s.openBox, form.openWard && s.openBoxOn]}>
              {form.openWard && <Text style={s.openTick}>✓</Text>}
            </View>
            <View style={{ flex: 1 }}>
              <Text style={s.openTitle}>بدون مقطع محدد</Text>
              <Text style={s.typeHint}>
                لا يُحدَّد ورد مسبقاً؛ يُسجِّل المعلم في كل حلقة ما حفظه الطالب من أين إلى أين، ثم يقيّمه.
                {planRecord ? ' (لا يمكن تغيير هذا الخيار بعد إنشاء الخطة)' : ''}
              </Text>
            </View>
          </Pressable>

          <View style={{ height: 12 }} />
          {/* A plan can carry several types at once. Each gets its own card
              below with its own days and range; the plan's duration is shared. */}
          <FormGroup label="أنواع الخطة" required>
            <View style={s.chipRow}>
              {PLAN_TYPES.map((t) => {
                const on = form.segments.some((sg) => sg.type === t);
                return (
                  <Pressable haptic="select" key={t} style={[s.chip, on && s.chipActive]} onPress={() => toggleType(t)}>
                    <Text style={[s.chipText, on && s.chipTextActive]}>{t}</Text>
                  </Pressable>
                );
              })}
            </View>
            <Text style={s.typeHint}>
              {form.openWard
                ? 'اختر نوعاً أو أكثر — لكل نوع أيامه، والمدة واحدة للجميع.'
                : 'اختر نوعاً أو أكثر — لكل نوع أيامه ونطاقه، والمدة واحدة للجميع.'}
            </Text>
          </FormGroup>

          <View style={{ height: 12 }} />
          <FormGroup label="الوصف">
            <FormTextarea placeholder="اختياري" value={form.description} onChangeText={(v) => sf('description', v)} rows={3} />
          </FormGroup>

          <View style={{ height: 12 }} />
          <FormGroup label="الهدف">
            <View style={s.chipRow}>
              <Pressable haptic="select" style={[s.chip, form.targetType === 'track' && s.chipActive]} onPress={() => sf('targetType', 'track')}>
                <Text style={[s.chipText, form.targetType === 'track' && s.chipTextActive]}>مسار كامل</Text>
              </Pressable>
            </View>
          </FormGroup>
          <View style={{ height: 12 }} />
          {form.targetType === 'track' && (
            <FormGroup label="المسار" required>
              <FormSelect
                value={form.track}
                onChange={(v) => {
                  sf('track', v);
                  // A sole track teacher seeds the admin's teacher picker.
                  const picked = tracks.find((t) => t._id === v);
                  const sole = picked?.teachers.length === 1 ? picked.teachers[0] : undefined;
                  if (!profileId && sole) setTeacherSel(typeof sole === 'object' ? sole._id : sole);
                }}
                options={tracks.map((t) => ({ value: t._id, label: t.title }))}
                placeholder="— اختر مساراً —"
              />
            </FormGroup>
          )}
          {form.targetType === 'students' && (
            <PlanStudentPicker
              students={allStudents}
              selected={form.students}
              onChange={(ids) => sf('students', ids)}
            />
          )}
          {!profileId && (
            <>
              <View style={{ height: 12 }} />
              <FormGroup label="المعلم" required>
                <FormSelect
                  value={teacherSel}
                  onChange={setTeacherSel}
                  title="المعلم"
                  options={teacherOptions}
                  placeholder="— اختر معلماً —"
                />
              </FormGroup>
            </>
          )}
        </Card>
  );
}
