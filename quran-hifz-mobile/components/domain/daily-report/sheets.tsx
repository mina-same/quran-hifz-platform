import { useMemo } from 'react';
import { View } from 'react-native';
import * as Clipboard from 'expo-clipboard';
import { IconChevronLeft, IconChevronRight } from '@tabler/icons-react-native';
import Text from '@/components/ui/Text';
import Pressable from '@/components/ui/Pressable';
import { addDays, todayIso } from '@/lib/date';
import { useAppTheme } from '@/lib/hooks/useAppTheme';
import type { DailyReport, ReportLine } from '@/lib/queries/dailyReports';
import { REPORT_CLOSING, gregorianAr, hijriAr, toAr, weekdayAr } from './text';
import { createS } from './styles';

/* ─── date bar ─────────────────────────────────────────────────────────── */

/** ‹ day › stepper, capped at today (same as web's date input `max={today}`). */
export function DailyReportDateBar({ date, onChange }: { date: string; onChange: (d: string) => void }) {
  const theme = useAppTheme();
  const s = useMemo(() => createS(theme), [theme]);
  const today = todayIso();
  const atToday = date >= today;
  return (
    <View style={s.dateBar}>
      <Pressable style={s.dateBtn} onPress={() => onChange(addDays(date, -1))} accessibilityLabel="اليوم السابق">
        <IconChevronRight size={20} color={theme.text} />
      </Pressable>
      <View style={s.dateMid}>
        <Text style={s.dateDay}>{weekdayAr(date)} {hijriAr(date)} هـ</Text>
        <Text style={s.muted}>{gregorianAr(date)}</Text>
      </View>
      <Pressable
        style={[s.dateBtn, atToday && s.disabled]}
        disabled={atToday}
        onPress={() => onChange(addDays(date, 1))}
        accessibilityLabel="اليوم التالي"
      >
        <IconChevronLeft size={20} color={theme.text} />
      </Pressable>
    </View>
  );
}

/* ─── sheets ───────────────────────────────────────────────────────────── */

type Tone = 'gold' | 'red' | 'blue';

function Rows({ rows, s }: { rows: ReportLine[]; s: ReturnType<typeof createS> }) {
  return (
    <>
      {rows.map((r, i) => (
        <View key={r.student} style={s.row}>
          <Text style={s.rowName}>{toAr(i + 1)}. {r.name}</Text>
          {!!r.area && <Text style={s.rowArea}>{r.area}</Text>}
          {!!r.note && <Text style={s.muted}>{r.note}</Text>}
        </View>
      ))}
    </>
  );
}

function SectionHead({ icon, title, count, tone, s }: { icon: string; title: string; count: number; tone: Tone; s: ReturnType<typeof createS> }) {
  const theme = useAppTheme();
  return (
    <View style={[s.secHead, { backgroundColor: theme.tone[tone].bg }]}>
      <Text style={[s.secTitle, { color: theme.tone[tone].text }]}>{icon} {title} ({toAr(count)})</Text>
    </View>
  );
}

export const SECTIONS: { key: 'struggling' | 'absent' | 'excused'; icon: string; title: string; tone: Tone; empty: string }[] = [
  { key: 'struggling', icon: '⚠️', title: 'المتعثرون', tone: 'gold', empty: 'لا يوجد متعثرون اليوم' },
  { key: 'absent', icon: '❌', title: 'الغائبون', tone: 'red', empty: 'لا يوجد غائبون' },
  { key: 'excused', icon: '🙋', title: 'المعتذرون', tone: 'blue', empty: 'لا يوجد معتذرون' },
];

/** The report itself — same layout as the WhatsApp text. */
export function DailyReportSheet({ report: r }: { report: DailyReport }) {
  const theme = useAppTheme();
  const s = useMemo(() => createS(theme), [theme]);
  return (
    <View style={s.sheet}>
      <View style={s.head}>
        <Text style={s.title}>📖 التَّقْرِيرُ الْيَوْمِيُّ لِحَلْقَةِ {r.trackTitle}</Text>
        {!!r.masjidName && <Text style={s.center}>في {r.masjidName}</Text>}
        <Text style={s.center}>التاريخ: {hijriAr(r.date)} هـ · اليوم: {weekdayAr(r.date)}</Text>
        <Text style={[s.center, s.muted]}>{gregorianAr(r.date)}</Text>
        <Text style={s.center}>الحضور {toAr(r.presentCount)} من {toAr(r.totalCount)}{r.teacherName ? ` · المعلم: ${r.teacherName}` : ''}</Text>
      </View>
      <Text style={s.label}>البيان</Text>
      {SECTIONS.map((sec) => (
        <View key={sec.key} style={s.section}>
          <SectionHead icon={sec.icon} title={sec.title} count={r[sec.key].length} tone={sec.tone} s={s} />
          {r[sec.key].length === 0 ? <Text style={s.muted}>{sec.empty}</Text> : <Rows rows={r[sec.key]} s={s} />}
        </View>
      ))}
      {!!r.notes && <Text style={s.notes}>📝 {r.notes}</Text>}
      <Text style={s.closing}>{REPORT_CLOSING}</Text>
    </View>
  );
}

/** All of one teacher's reports for a day merged into one sheet. */
export function DailyReportCombinedSheet({ teacher, date, reports, pending = [] }: {
  teacher: string; date: string; reports: DailyReport[]; pending?: string[];
}) {
  const theme = useAppTheme();
  const s = useMemo(() => createS(theme), [theme]);
  const present = reports.reduce((n, r) => n + r.presentCount, 0);
  const total = reports.reduce((n, r) => n + r.totalCount, 0);
  const notes = reports.filter((r) => r.notes);
  return (
    <View style={s.sheet}>
      <View style={s.head}>
        <Text style={s.title}>📖 التَّقْرِيرُ الْيَوْمِيُّ الْمُجَمَّعُ لِحَلَقَاتِ الْمُعَلِّمِ</Text>
        <Text style={s.center}>{teacher}</Text>
        <Text style={s.center}>التاريخ: {hijriAr(date)} هـ · اليوم: {weekdayAr(date)}</Text>
        <Text style={[s.center, s.muted]}>{gregorianAr(date)}</Text>
        <Text style={s.center}>عدد الحلقات {toAr(reports.length)} · الحضور {toAr(present)} من {toAr(total)}</Text>
        {reports.map((r) => (
          <Text key={r._id ?? r.track} style={[s.center, s.muted]}>
            {r.trackTitle}{r.masjidName && !r.trackTitle.includes(r.masjidName) ? ` — ${r.masjidName}` : ''} · {toAr(r.presentCount)}/{toAr(r.totalCount)}
          </Text>
        ))}
        {pending.length > 0 && <Text style={[s.center, { color: theme.tone.red.text }]}>لم تُرسل بعد: {pending.join('، ')}</Text>}
      </View>
      <Text style={s.label}>البيان</Text>
      {SECTIONS.map((sec) => {
        const count = reports.reduce((n, r) => n + r[sec.key].length, 0);
        return (
          <View key={sec.key} style={s.section}>
            <SectionHead icon={sec.icon} title={sec.title} count={count} tone={sec.tone} s={s} />
            {count === 0 ? (
              <Text style={s.muted}>{sec.empty}</Text>
            ) : (
              reports.filter((r) => r[sec.key].length).map((r) => (
                <View key={r._id ?? r.track} style={s.group}>
                  <Text style={s.groupTitle}>حلقة {r.trackTitle} ({toAr(r[sec.key].length)})</Text>
                  <Rows rows={r[sec.key]} s={s} />
                </View>
              ))
            )}
          </View>
        );
      })}
      {notes.map((r) => <Text key={r._id ?? r.track} style={s.notes}>📝 {r.trackTitle}: {r.notes}</Text>)}
      <Text style={s.closing}>{REPORT_CLOSING}</Text>
    </View>
  );
}
