import { View } from 'react-native';
import {
  IconBuildingArch,
  IconClock,
  IconMapPin,
  IconUser,
  IconVideo,
  IconWifi } from '@tabler/icons-react-native';
import Text from '@/components/ui/Text';
import Pressable from '@/components/ui/Pressable';
import { splitHalqaTitle } from '@/lib/format';
import { showRowMenu } from '@/components/ui/list/rowMenu';
import Card from '@/components/ui/Card';
import Badge from '@/components/ui/Badge';
import { type Track } from '@/lib/queries/tracks';
import { useQuranPlans, segmentReversed, isSlice } from '@/lib/queries/quranPlan';
import {
  resolveLinkedPlan } from '@/lib/trackSchedule';
import { orientSlice } from '@/lib/quranRange';
import { useAppTheme } from '@/lib/hooks/useAppTheme';
import {
  getTeacherName,
  masjidNameOf,
  surahName,
  STATUS_LABEL,
  STATUS_VARIANT,
  capacityColor } from './helpers';
import { type Styles } from './styles';

type AppTheme = ReturnType<typeof useAppTheme>;

/* ── Track card ──────────────────────────────────────────────
 * Its own component so each card can run the `useQuranPlans` lookup for the
 * plan linked to that track — the same per-card query the web page makes.
 * Compact card: tap opens the track detail; long-press for الطلاب / تعديل / حذف. */
export default function TrackCard({
  t, theme, s, readOnly, onOpen, onManageStudents, onEdit, onDelete, children,
}: {
  t: Track;
  theme: AppTheme;
  s: Styles;
  readOnly: boolean;
  onOpen: () => void;
  onManageStudents: () => void;
  onEdit: () => void;
  onDelete: () => void;
  children?: React.ReactNode;
}) {
  const { data: linkedPlans = [] } = useQuranPlans({ track: t._id });
  // A plan keeps its `track` ref after its targetType is switched to
  // "students", so this filter can return several plans for one track. Prefer
  // the one actually targeting the whole track, or this card's "مقرَّر اليوم"
  // disagrees with the track-detail screen for the same track.
  const linkedPlan = resolveLinkedPlan(linkedPlans);

  const enrolled = t.studentCount ?? 0;
  const pct = Math.min(100, Math.round((enrolled / t.maxStudents) * 100));
  const barClr = capacityColor(theme, pct);
  const statusTone = theme.tone[STATUS_VARIANT[t.status]];
  const stripColor = t.status === 'active'
    ? (theme.mode === 'dark' ? theme.greenLight : theme.green)
    : t.status === 'upcoming' ? theme.amber : theme.border;
  const placeLabel = t.isOnline ? 'أونلاين' : masjidNameOf(t);

  const todayText = (() => {
    const list = linkedPlan?.todayAssignments ?? [];
    if (list.length === 0) return 'لا يوجد جزء مخصص لليوم';
    const multi = list.length > 1;
    // Direction is per segment — read it from the type that is actually due.
    return list.map((entry) => {
      if (!isSlice(entry)) {
        return `${multi ? `مقرَّر اليوم (${entry.type})` : 'مقرَّر اليوم'}: ورد حر — يُسجَّل في الحلقة`;
      }
      const a = orientSlice(entry, segmentReversed(linkedPlan!, entry.type));
      const pages = a.pageEnd !== a.pageStart ? `${a.pageStart} - ${a.pageEnd}` : `${a.pageStart}`;
      const label = multi ? `مقرَّر اليوم (${entry.type})` : 'مقرَّر اليوم';
      return `${label}: ${surahName(a.surahStart)} : ${a.ayahStart} — ${surahName(a.surahEnd)} : ${a.ayahEnd} (صفحة ${pages})`;
    }).join('\n');
  })();

  return (
    <Card noPadding>
      <View style={[s.strip, { backgroundColor: stripColor }]} />
      <View style={s.cardBody}>
      {/* Tapping the card opens the track detail — the students panel sits
          OUTSIDE this Pressable so a stray tap in it doesn't navigate away. */}
      <Pressable
        haptic="none"
        style={s.cardMain}
        onPress={onOpen}
        accessibilityRole="button"
        accessibilityLabel={t.title}
        accessibilityHint={readOnly ? undefined : 'اضغط مطولاً لمزيد من الخيارات'}
        onLongPress={readOnly ? undefined : () => showRowMenu(t.title, [
          { label: 'الطلاب', onPress: onManageStudents },
          { label: 'تعديل', onPress: onEdit },
          { label: 'حذف', destructive: true, onPress: onDelete },
        ])}
      >
        <View style={s.chipsRow}>
          <Badge label={STATUS_LABEL[t.status]} variant={STATUS_VARIANT[t.status]} />
          <View style={[s.chip, { backgroundColor: statusTone.bg }]}>
            <Text style={[s.chipText, { color: statusTone.text }]} numberOfLines={1}>{t.type}</Text>
          </View>
          <View style={[s.chip, s.chipIcon, { backgroundColor: t.isOnline ? theme.tone.blue.bg : theme.cardAlt }]}>
            {t.isOnline
              ? <IconWifi size={12} color={theme.tone.blue.text} />
              : <IconBuildingArch size={12} color={theme.textMuted} />}
            <Text style={[s.chipText, { color: t.isOnline ? theme.tone.blue.text : theme.textMuted }]}>
              {t.isOnline ? 'أونلاين' : 'حضوري'}
            </Text>
          </View>
        </View>

        <Text style={s.trackTitle}>{splitHalqaTitle(t.title, placeLabel).name}</Text>

        {/* compact summary */}
        <View style={s.summaryRow}>
          <View style={s.iconLabel}>
            {t.isOnline ? <IconVideo size={13} color={theme.textMuted} /> : <IconMapPin size={13} color={theme.textMuted} />}
            <Text style={s.summaryText}>{placeLabel || '—'}</Text>
          </View>
          {!!t.timeSlot && (
            <View style={s.iconLabel}>
              <IconClock size={13} color={theme.textMuted} />
              <Text style={s.summaryText}>{t.timeSlot}</Text>
            </View>
          )}
          <View style={s.iconLabel}>
            <IconUser size={13} color={theme.textMuted} />
            <Text style={s.summaryText}>{t.teachers.length ? t.teachers.map(getTeacherName).join('، ') : 'لا يوجد معلم'}</Text>
          </View>
        </View>

        {/* capacity */}
        <View style={s.capacityRow}>
          <View style={[s.capacityTrack, s.flex1]}>
            <View style={[s.capacityFill, { width: `${pct}%`, backgroundColor: barClr }]} />
          </View>
          <Text style={[s.capacityValue, { color: barClr }]}>{enrolled} / {t.maxStudents} طالب</Text>
          {linkedPlan?.progress && (
            <View style={s.planPct}><Text style={s.planPctText}>{linkedPlan.progress.percent}%</Text></View>
          )}
        </View>

        {/* today's portion — the one daily-useful line of the old «التفاصيل» block;
            everything else lives on the detail page this card opens. */}
        {(linkedPlan?.todayAssignments?.length ?? 0) > 0 && <Text style={s.summaryText} numberOfLines={2}>{todayText}</Text>}
      </Pressable>
      {children}
      </View>
    </Card>
  );
}
