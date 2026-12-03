import { useState } from 'react';
import { IconCalendarOff, IconX } from '@tabler/icons-react-native';
import Card from '@/components/ui/Card';
import CardHeader from '@/components/ui/CardHeader';
import Button from '@/components/ui/Button';
import FormGroup from '@/components/forms/FormGroup';
import FormDatePicker from '@/components/forms/FormDatePicker';
import { WEEK_DAYS } from '@/lib/quranRange';
import { fmtDate } from './helpers';
import Text from '@/components/ui/Text';
import Pressable from '@/components/ui/Pressable';
import { View } from 'react-native';
import { useAppTheme } from '@/lib/hooks/useAppTheme';
import { usePlanFormStyles } from './styles';
import type { PlanFormState } from './usePlanForm';

export default function HolidaysCard({ pf }: { pf: PlanFormState }) {
  const theme = useAppTheme();
  const s = usePlanFormStyles();
  const { form, sf, addHolidays, activeWeekdays } = pf;
  // Holidays are only meaningful inside the plan's own window, so both
  // pickers are bounded by it (the end bound only exists for a date-ended plan).
  const holidayMin = form.startDate ? new Date(`${form.startDate}T00:00:00`) : undefined;
  const holidayMax = form.endType === 'date' && form.endDate
    ? new Date(`${form.endDate}T00:00:00`)
    : undefined;
  const [holidayFrom, setHolidayFrom] = useState('');
  const [holidayTo, setHolidayTo] = useState('');
  return (
        <Card>
          <CardHeader title="أيام العطلات" />
          {/* Holidays — active days the plan pauses on (Eid, exams, travel). A
              holiday consumes no occurrence, so its portion moves to the next
              working day rather than being lost. */}
          <View style={{ height: 18 }} />
          <View style={s.holidayHead}>
            <IconCalendarOff size={15} color={theme.gold} />
            <Text style={s.holidayTitle}>أيام العطلات</Text>
            {form.holidays.length > 0 && (
              <View style={s.holidayCount}>
                <Text style={s.holidayCountText}>{form.holidays.length}</Text>
              </View>
            )}
          </View>
          <View style={s.holidayRangeRow}>
            <View style={s.flex1}>
              <FormGroup label="من">
                <FormDatePicker
                  value={holidayFrom}
                  onChange={setHolidayFrom}
                  title="بداية العطلة"
                  minimumDate={holidayMin}
                  maximumDate={holidayMax}
                />
              </FormGroup>
            </View>
            <View style={s.flex1}>
              <FormGroup label="إلى (اختياري)">
                <FormDatePicker
                  value={holidayTo}
                  onChange={setHolidayTo}
                  title="نهاية العطلة"
                  // Never lets the end fall before the start it is paired with.
                  minimumDate={holidayFrom ? new Date(`${holidayFrom}T00:00:00`) : holidayMin}
                  maximumDate={holidayMax}
                />
              </FormGroup>
            </View>
          </View>
          <Button
            label={holidayTo && holidayTo !== holidayFrom ? 'إضافة الفترة' : 'إضافة يوم'}
            variant="secondary"
            fullWidth
            disabled={!holidayFrom}
            style={{ marginTop: 10 }}
            onPress={() => {
              addHolidays(holidayFrom, holidayTo);
              setHolidayFrom('');
              setHolidayTo('');
            }}
          />
          {form.holidays.length > 0 && (
            <View style={[s.chipRow, { marginTop: 12 }]}>
              {form.holidays.map((h) => {
                // WEEK_DAYS runs Sat..Fri while getDay() runs Sun..Sat, hence the +1 shift.
                const weekday = WEEK_DAYS[(new Date(`${h}T00:00:00`).getDay() + 1) % 7];
                // A holiday only has an effect if some type actually runs
                // that weekday — with several types, that means any of them.
                const active = activeWeekdays.has(weekday);
                return (
                  <Pressable
                    key={h}
                    style={[s.holidayChip, active && s.holidayChipActive]}
                    onPress={() => sf('holidays', form.holidays.filter((d) => d !== h))}
                    accessibilityLabel={`حذف عطلة ${h}`}
                  >
                    <IconCalendarOff size={13} color={active ? theme.brown : theme.textMuted} />
                    <Text style={[s.holidayChipText, active && s.holidayChipTextActive]}>{fmtDate(h)}</Text>
                    <View style={s.holidayChipX}>
                      <IconX size={11} color={active ? theme.brown : theme.textMuted} />
                    </View>
                  </Pressable>
                );
              })}
            </View>
          )}
          <Text style={s.holidayHint}>
            اختر "من" وحدها ليوم واحد، أو "من" و"إلى" لإضافة فترة كاملة (إجازة عيد، اختبارات، سفر).{'\n'}
            لا يُحتسب يوم العطلة ضمن أيام الخطة حتى لو وافق يومًا نشطًا — ينتقل نصيبه إلى يوم العمل التالي.{'\n'}
            العطلة التي لا توافق يومًا من أيام الخطة تظهر بلون باهت لأنه لا أثر لها.
          </Text>
        </Card>
  );
}
