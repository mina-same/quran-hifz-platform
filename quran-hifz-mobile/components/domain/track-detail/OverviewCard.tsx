import { View, Linking } from 'react-native';
import Text from '@/components/ui/Text';
import Pressable from '@/components/ui/Pressable';
import Card from '@/components/ui/Card';
import Badge from '@/components/ui/Badge';
import Button from '@/components/ui/Button';
import { type Track } from '@/lib/queries/tracks';
import { planScheduleDays, planScheduleRange, NO_PLAN_SCHEDULE_TEXT } from '@/lib/trackSchedule';
import { useAppTheme } from '@/lib/hooks/useAppTheme';

import { IconCalendarCheck, IconVideo } from '@tabler/icons-react-native';
import { fmtDate, STATUS_LABEL, STATUS_VARIANT } from './helpers';
import { useTrackDetailStyles } from './styles';
import type { TrackDetailState } from './useTrackDetailState';

/** Track header: status, type, time/days/duration, masjid, join link, «تسجيل الحضور». */
export default function OverviewCard({ d, track }: { d: TrackDetailState; track: Track }) {
  const theme = useAppTheme();
  const s = useTrackDetailStyles();
  const { linkedPlan, takeAttendance } = d;
  return (
      <Card>
        <View style={s.headRow}>
          <Badge label={STATUS_LABEL[track.status]} variant={STATUS_VARIANT[track.status]} />
          <Text style={s.typeTag}>{track.type}</Text>
          {track.isOnline && <Text style={s.onlineTag}>أونلاين</Text>}
        </View>

        <Text style={s.title}>{track.title}</Text>

        <View style={s.infoGrid}>
          <View style={s.infoItem}><Text style={s.infoLabel}>الوقت</Text><Text style={s.infoValue}>{track.timeSlot}</Text></View>
          <View style={s.infoItem}>
            <Text style={s.infoLabel}>الأيام</Text>
            <Text style={s.infoValue}>{linkedPlan ? (planScheduleDays(linkedPlan).join('، ') || '—') : NO_PLAN_SCHEDULE_TEXT}</Text>
          </View>
          <View style={[s.infoItem, { width: '100%' }]}>
            <Text style={s.infoLabel}>مدة الخطة</Text>
            <Text style={s.infoValue}>{(() => {
              const range = planScheduleRange(linkedPlan);
              if (!range) return NO_PLAN_SCHEDULE_TEXT;
              return range.endType === 'date'
                ? `${fmtDate(range.startDate)} — ${fmtDate(range.endDate)}`
                : `من ${fmtDate(range.startDate)} · ${range.activeDaysCount} يوم نشط`;
            })()}</Text>
          </View>
        </View>

        <Text style={s.infoLabel}>المسجد</Text>
        <Text style={[s.infoValue, { marginBottom: 10 }]}>{track.isOnline ? 'أونلاين' : (typeof track.masjid === 'object' ? track.masjid.name : track.masjid)}</Text>

        {track.isOnline && !!track.meetLink && (
          <Pressable
            haptic="medium"
            style={s.joinBtn}
            onPress={() => Linking.openURL(track.meetLink!)}
          >
            <IconVideo size={16} color={theme.tone.blue.text} />
            <Text style={s.joinBtnText}>انضم للجلسة</Text>
          </Pressable>
        )}

        <Button
          label="تسجيل الحضور"
          fullWidth
          icon={<IconCalendarCheck size={16} color={theme.white} />}
          onPress={takeAttendance}
          style={{ marginTop: 10 }}
        />
      </Card>
  );
}
