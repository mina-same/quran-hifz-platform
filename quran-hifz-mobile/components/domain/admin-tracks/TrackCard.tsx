import { useState } from 'react';
import { View, Linking } from 'react-native';
import {
  IconBuildingArch,
  IconCalendar,
  IconCalendarRepeat,
  IconChevronDown,
  IconChevronUp,
  IconClock,
  IconMapPin,
  IconTarget,
  IconUser,
  IconUsers,
  IconVideo,
  IconWifi } from '@tabler/icons-react-native';
import Text from '@/components/ui/Text';
import Pressable from '@/components/ui/Pressable';
import { showRowMenu } from '@/components/ui/list/rowMenu';
import Card from '@/components/ui/Card';
import Badge from '@/components/ui/Badge';
import { type Track } from '@/lib/queries/tracks';
import { useQuranPlans, segmentReversed, isSlice } from '@/lib/queries/quranPlan';
import {
  planScheduleDays,
  planScheduleRange,
  resolveLinkedPlan,
  NO_PLAN_SCHEDULE_TEXT,
} from '@/lib/trackSchedule';
import { orientSlice } from '@/lib/quranRange';
import { fmtDateShort } from '@/lib/date';
import { useAppTheme } from '@/lib/hooks/useAppTheme';
import {
  getTeacherId,
  getTeacherName,
  masjidNameOf,
  surahName,
  avatarInitials,
  STATUS_LABEL,
  STATUS_VARIANT,
  avatarTone,
  capacityColor,
} from './helpers';
import { type Styles } from './styles';

type AppTheme = ReturnType<typeof useAppTheme>;

/* ── Track card ──────────────────────────────────────────────
 * Its own component so each card can run the `useQuranPlans` lookup for the
 * plan linked to that track — the same per-card query the web page makes.
 * Compact summary by default; «التفاصيل» expands the full block (web parity). */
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
  const [planOpen, setPlanOpen] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const { data: linkedPlans = [] } = useQuranPlans({ track: t._id });
  // A plan keeps its `track` ref after its targetType is switched to
  // "students", so this filter can return several plans for one track. Prefer
  // the one actually targeting the whole track, or this card's "مقرَّر اليوم"
  // disagrees with the track-detail screen for the same track.
  const linkedPlan = resolveLinkedPlan(linkedPlans);
  const scheduleDays = planScheduleDays(linkedPlan);
  const scheduleRange = planScheduleRange(linkedPlan);
  const scheduleRangeLabel = scheduleRange
    ? scheduleRange.endType === 'date'
      ? `${fmtDateShort(scheduleRange.startDate)} – ${fmtDateShort(scheduleRange.endDate)}`
      : `من ${fmtDateShort(scheduleRange.startDate)} · ${scheduleRange.activeDaysCount} يوم نشط`
    : NO_PLAN_SCHEDULE_TEXT;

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

        <Text style={s.trackTitle}>{t.title}</Text>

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

        <Pressable haptic="select" style={s.expandBtn} onPress={() => setExpanded((o) => !o)}>
          <Text style={s.expandText}>{expanded ? 'إخفاء التفاصيل' : 'التفاصيل'}</Text>
          {expanded ? <IconChevronUp size={14} color={theme.textMuted} /> : <IconChevronDown size={14} color={theme.textMuted} />}
        </Pressable>

        {expanded && (
          <View style={s.cardMain}>
            <View style={s.infoGrid}>
              <InfoItem s={s} icon={<IconClock size={15} color={theme.green} />} label="الوقت" val={t.timeSlot} />
              <InfoItem s={s} icon={<IconCalendarRepeat size={15} color={theme.green} />} label="الأيام" val={linkedPlan ? scheduleDays.join('، ') : NO_PLAN_SCHEDULE_TEXT} />
              <InfoItem s={s} icon={<IconCalendar size={15} color={theme.green} />} label="مدة الخطة" val={scheduleRangeLabel} span />
              <InfoItem
                s={s}
                icon={t.isOnline ? <IconVideo size={15} color={theme.green} /> : <IconMapPin size={15} color={theme.green} />}
                label="المسجد"
                val={placeLabel}
                span
              />
            </View>

            <Text style={s.blockLabel}>المعلمون</Text>
            <View style={s.teacherAvatars}>
              {t.teachers.length === 0 && <Text style={s.mutedInline}>— لا يوجد معلم —</Text>}
              {t.teachers.map((tc, i) => {
                const tone = avatarTone(theme, i);
                const name = getTeacherName(tc);
                return (
                  <View key={getTeacherId(tc)} style={[s.teacherAvatarChip, { backgroundColor: tone.bg }]}>
                    <View style={[s.avatarSm, { backgroundColor: tone.text }]}>
                      <Text style={[s.avatarSmText, { color: tone.bg }]}>{avatarInitials(name)}</Text>
                    </View>
                    <Text style={[s.teacherAvatarText, { color: tone.text }]} numberOfLines={1}>{name}</Text>
                  </View>
                );
              })}
            </View>

            <View style={[s.planBox, !!linkedPlan?.todayAssignments.length && { backgroundColor: theme.greenPale }]}>
              <Pressable haptic="select" disabled={!linkedPlan} onPress={() => setPlanOpen((o) => !o)} style={s.planHead}>
                <View style={s.iconLabel}>
                  <IconTarget size={14} color={linkedPlan?.todayAssignments.length ? theme.green : theme.textMuted} />
                  <Text style={[s.planTitle, !!linkedPlan?.todayAssignments.length && { color: theme.green }]}>الخطة القرآنية</Text>
                  {linkedPlan?.progress && (
                    <View style={s.planPct}>
                      <Text style={s.planPctText}>{linkedPlan.progress.percent}%</Text>
                    </View>
                  )}
                </View>
                {linkedPlan && (planOpen
                  ? <IconChevronUp size={14} color={theme.textMuted} />
                  : <IconChevronDown size={14} color={theme.textMuted} />)}
              </Pressable>

              {!linkedPlan && <Text style={s.planEmpty}>لا توجد خطة حفظ مرتبطة بهذا المسار</Text>}

              {linkedPlan && planOpen && (
                <View style={s.planDetail}>
                  <Text style={s.planName}>{linkedPlan.name}</Text>
                  {linkedPlan.progress && (
                    <>
                      <View style={s.capacityTrack}>
                        <View style={[s.planFill, { width: `${linkedPlan.progress.percent}%` }]} />
                      </View>
                      <Text style={s.planMeta}>
                        {linkedPlan.juzProgress ? `${linkedPlan.juzProgress.completed} / ${linkedPlan.juzProgress.total} جزء` : ''}
                        {' · '}{linkedPlan.progress.completed} / {linkedPlan.progress.total} يوم
                      </Text>
                    </>
                  )}
                  <Text style={s.planToday}>{todayText}</Text>
                </View>
              )}
            </View>

            {t.isOnline && !!t.meetLink && (
              <Pressable style={s.joinBtn} onPress={() => Linking.openURL(t.meetLink!)}>
                <IconVideo size={14} color={theme.tone.blue.text} />
                <Text style={s.joinText}>انضم للجلسة</Text>
              </Pressable>
            )}
          </View>
        )}

        {/* «الطلاب» stays one tap away; edit/delete are in the long-press menu. Hidden for read-only. */}
        {!readOnly && (
          <View style={s.actionsRow}>
            <Pressable style={s.actionBtn} onPress={onManageStudents}>
              <IconUsers size={15} color={theme.green} />
              <Text style={s.actionText}>الطلاب</Text>
              {enrolled > 0 && (
                <View style={s.countPill}><Text style={s.countPillText}>{enrolled}</Text></View>
              )}
            </Pressable>
          </View>
        )}
      </Pressable>
      {children}
      </View>
    </Card>
  );
}

function InfoItem({ s, icon, label, val, span }: { s: Styles; icon: React.ReactNode; label: string; val: string; span?: boolean }) {
  return (
    <View style={[s.infoItem, span && s.infoItemSpan]}>
      {icon}
      <View style={s.flex1}>
        <Text style={s.infoLabel}>{label}</Text>
        <Text style={s.infoValue} numberOfLines={2}>{val || '—'}</Text>
      </View>
    </View>
  );
}
