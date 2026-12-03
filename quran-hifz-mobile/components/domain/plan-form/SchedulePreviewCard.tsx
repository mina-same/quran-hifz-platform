import { IconCalendarEvent } from '@tabler/icons-react-native';
import Card from '@/components/ui/Card';
import CardHeader from '@/components/ui/CardHeader';
import Alert from '@/components/ui/Alert';
import SheetTriggerRow from '@/components/ui/SheetTriggerRow';
import ScheduleSheet, { scheduleItems, fmtShortDate } from '@/components/domain/ScheduleSheet';
import { isReversedRange } from '@/lib/quranRange';
import Text from '@/components/ui/Text';
import { View } from 'react-native';
import { useAppTheme } from '@/lib/hooks/useAppTheme';
import { usePlanFormStyles } from './styles';
import type { PlanFormState } from './usePlanForm';

export default function SchedulePreviewCard({ pf }: { pf: PlanFormState }) {
  const theme = useAppTheme();
  const s = usePlanFormStyles();
  const { form, previewCount, previewDayCount, previewShortfall, setShowSchedule, showSchedule, openPreview, schedulePreview } = pf;
  return (
    <>
        <Card>
          <CardHeader title="التقسيمة اليومية (معاينة)" />
          {previewCount === 0 ? (
            <Text style={s.previewEmpty}>
              {form.openWard
                ? 'اختر الأيام وتاريخ البداية والانتهاء لعرض أيام الخطة'
                : 'اختر النطاق والأيام وتاريخ البداية والانتهاء لعرض تقسيمة الوِرد على الأيام'}
            </Text>
          ) : (<>
            <View style={s.previewInfo}>
              <Text style={s.previewInfoText}>
                عدد الأيام: <Text style={{ fontFamily: theme.fontCairoBold }}>{previewDayCount}</Text>
                {form.openWard
                  ? ' · يُسجَّل ما يحفظه الطالب في كل حلقة'
                  : form.segments.length > 1 ? ` · ${form.segments.map((sg) => sg.type).join('، ')}` : ''}
              </Text>
            </View>
            {previewShortfall && (
              <View style={{ paddingBottom: 8 }}>
                <Alert variant="warning">عدد الأيام المطلوب أكبر من عدد صفحات النطاق — بعض الأيام لن يكون لها نصيب. قلّل عدد الأيام أو وسّع النطاق.</Alert>
              </View>
            )}
            <SheetTriggerRow
              label="عرض التقسيمة اليومية"
              value={`${previewDayCount} يوم`}
              icon={<IconCalendarEvent size={17} color={theme.green} />}
              onPress={() => setShowSchedule(true)}
            />
          </>)}
        </Card>

        <ScheduleSheet
          visible={showSchedule}
          onClose={() => setShowSchedule(false)}
          title="التقسيمة اليومية (معاينة)"
          // Direction is a property of the segment, so resolve it per row.
          items={form.openWard
            ? openPreview.map((e) => ({
                key: `${e.type}-${e.occurrenceIndex}`,
                index: e.occurrenceIndex,
                type: e.type,
                // Local-calendar parse — the entry's UTC suffix is only a carrier.
                date: fmtShortDate(`${e.date.slice(0, 10)}T00:00:00`),
                range: 'يُسجَّل في الحلقة',
                pages: '',
              }))
            : scheduleItems(schedulePreview, (e) => {
                const seg = form.segments.find((sg) => sg.type === e.type);
                return seg ? isReversedRange(seg.rangeStart, seg.rangeEnd) : false;
              })}
        />
    </>
  );
}
