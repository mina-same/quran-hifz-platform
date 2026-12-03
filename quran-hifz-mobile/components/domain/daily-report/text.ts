import * as Clipboard from 'expo-clipboard';
import { AR_LOCALE } from '@/lib/date';
import type { DailyReport, ReportLine } from '@/lib/queries/dailyReports';

/* ─── helpers (mirror quran-hifz/src/quran/lib/dailyReport.ts) ─────────── */

export const toAr = (n: number) => n.toLocaleString(AR_LOCALE);

/** Noon local time, so a YYYY-MM-DD key never slips a day across time zones. */
const atNoon = (date: string) => new Date(`${date}T12:00:00`);

/** «16/4/1448» — Umm al-Qura Hijri date, as written in the reports. */
export function hijriDate(date: string): string {
  try {
    const parts = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura', { day: 'numeric', month: 'numeric', year: 'numeric' })
      .formatToParts(atNoon(date));
    const get = (t: string) => parts.find((p) => p.type === t)?.value ?? '';
    return `${get('day')}/${get('month')}/${get('year').replace(/\D/g, '')}`;
  } catch {
    return '';
  }
}

/** «الأحد» — same weekday names on every engine. */
export function weekdayAr(date: string): string {
  return ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'][atNoon(date).getDay()];
}

/** «٥ أكتوبر ٢٠٢٦» */
export function gregorianAr(date: string): string {
  return atNoon(date).toLocaleDateString(AR_LOCALE, { day: 'numeric', month: 'long', year: 'numeric' });
}

export const hijriAr = (date: string) => hijriDate(date).replace(/\d+/g, (d) => toAr(Number(d)).replace(/[٬,]/g, ''));

export const REPORT_CLOSING = 'وفقنا الله وإياكم لخيري الدنيا والآخرة.';

/** The WhatsApp-ready plain text of a report (same layout as the paper one). */
export function reportText(r: DailyReport): string {
  const lines: string[] = [];
  lines.push(`📖 التَّقْرِيرُ الْيَوْمِيُّ لِحَلْقَةِ ${r.trackTitle}${r.masjidName ? ` في ${r.masjidName}` : ''}.`);
  lines.push('');
  lines.push(`التاريخ: ${hijriDate(r.date)} اليوم: ${weekdayAr(r.date)}`);
  lines.push(`الحضور: ${r.presentCount} من ${r.totalCount}`);
  lines.push('');
  lines.push('البيان');
  const section = (title: string, rows: ReportLine[]) => {
    lines.push('');
    lines.push(title);
    if (!rows.length) lines.push('لا يوجد');
    for (const row of rows) lines.push([row.name, row.area, row.note].filter(Boolean).join(' — '));
  };
  section('⚠️ المتعثرون', r.struggling);
  section('❌ الغائبون', r.absent);
  section('🙋 المعتذرون', r.excused);
  if (r.notes) {
    lines.push('');
    lines.push(`📝 ملاحظات: ${r.notes}`);
  }
  lines.push('');
  lines.push('');
  lines.push(REPORT_CLOSING);
  return lines.join('\n');
}

/** All of one teacher's reports for a day as a single WhatsApp-ready text. */
export function combinedReportText(teacher: string, date: string, reports: DailyReport[], pending: string[] = []): string {
  const present = reports.reduce((n, r) => n + r.presentCount, 0);
  const total = reports.reduce((n, r) => n + r.totalCount, 0);
  const lines: string[] = [];
  lines.push(`📖 التَّقْرِيرُ الْيَوْمِيُّ الْمُجَمَّعُ لِحَلَقَاتِ الْمُعَلِّمِ ${teacher}.`);
  lines.push('');
  lines.push(`التاريخ: ${hijriDate(date)} اليوم: ${weekdayAr(date)}`);
  lines.push(`عدد الحلقات: ${reports.length} — الحضور: ${present} من ${total}`);
  if (pending.length) lines.push(`لم تُرسل بعد: ${pending.join('، ')}`);
  const section = (title: string, key: 'struggling' | 'absent' | 'excused') => {
    lines.push('');
    lines.push(title);
    const withRows = reports.filter((r) => r[key].length);
    if (!withRows.length) lines.push('لا يوجد');
    for (const r of withRows) {
      lines.push(`— حلقة ${r.trackTitle}:`);
      for (const row of r[key]) lines.push([row.name, row.area, row.note].filter(Boolean).join(' — '));
    }
  };
  section('⚠️ المتعثرون', 'struggling');
  section('❌ الغائبون', 'absent');
  section('🙋 المعتذرون', 'excused');
  const notes = reports.filter((r) => r.notes);
  if (notes.length) {
    lines.push('');
    lines.push('📝 ملاحظات:');
    for (const r of notes) lines.push(`${r.trackTitle}: ${r.notes}`);
  }
  lines.push('');
  lines.push('');
  lines.push(REPORT_CLOSING);
  return lines.join('\n');
}
