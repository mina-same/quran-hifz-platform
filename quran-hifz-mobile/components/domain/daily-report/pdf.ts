import * as Clipboard from 'expo-clipboard';
import { sharePdf, esc } from '@/lib/pdf';
import type { DailyReport, ReportLine } from '@/lib/queries/dailyReports';
import { REPORT_CLOSING, gregorianAr, hijriAr, toAr, weekdayAr } from './text';
import { SECTIONS } from './sheets';

/* ─── PDF (mirrors web's .dr-sheet markup + quran.css) ───────────────────── */

export const REPORT_PDF_CSS = `
  .dr-sheet { background: #fffdf8; color: #1a2e1e; border: 1px solid rgba(26,92,42,.18); border-radius: 14px; padding: 22px 22px 18px; line-height: 1.8; page-break-inside: avoid; }
  .dr-sheet + .dr-sheet { margin-top: 16px; }
  .dr-head { text-align: center; padding-bottom: 12px; margin-bottom: 12px; border-bottom: 2px solid rgba(201,149,42,.45); }
  .dr-title { font-size: 21px; font-weight: 700; color: #1a5c2a; line-height: 1.7; }
  .dr-masjid { font-size: 18px; color: #1a5c2a; }
  .dr-date, .dr-stats { display: flex; justify-content: center; flex-wrap: wrap; gap: 4px 16px; }
  .dr-date { margin-top: 8px; font-size: 14px; }
  .dr-greg { color: #8a7a5a; font-size: 12.5px; }
  .dr-stats { font-size: 13px; color: #4a6b52; margin-top: 2px; }
  .dr-tracks { display: flex; justify-content: center; flex-wrap: wrap; gap: 4px 8px; margin-top: 8px; }
  .dr-tracks span { padding: 1px 10px; border-radius: 999px; background: rgba(26,92,42,.07); color: #1a5c2a; font-size: 12.5px; font-weight: 600; }
  .dr-pending { margin-top: 6px; font-size: 12.5px; color: #a0522d; font-weight: 700; }
  .dr-label { text-align: center; font-weight: 800; font-size: 15px; margin-bottom: 6px; color: #6b3a1f; }
  .dr-section { margin: 10px 0; padding: 10px 14px; border-radius: 10px; border-right: 4px solid; page-break-inside: avoid; }
  .dr-section.warn { background: #fdf6e3; border-color: #c9952a; }
  .dr-section.absent { background: #fdeeec; border-color: #c0392b; }
  .dr-section.excused { background: #eef4fb; border-color: #2563eb; }
  .dr-section h4 { font-size: 15px; font-weight: 800; margin: 0 0 4px; }
  .dr-count { display: inline-block; min-width: 22px; padding: 0 6px; text-align: center; border-radius: 999px; background: rgba(0,0,0,.07); font-size: 12px; font-weight: 800; }
  .dr-section ol { margin: 0; padding-right: 20px; }
  .dr-section li { font-size: 14.5px; margin: 2px 0; }
  .dr-area { margin-right: 8px; padding: 0 8px; border-radius: 6px; background: rgba(201,149,42,.18); color: #6b3a1f; font-size: 12.5px; font-weight: 700; }
  .dr-note { margin-right: 8px; color: #555; font-size: 13px; }
  .dr-note::before { content: "— "; }
  .dr-empty { margin: 0; font-size: 13px; color: #8a8a8a; }
  .dr-group + .dr-group { margin-top: 6px; }
  .dr-group-title { font-size: 13px; font-weight: 800; color: #1a5c2a; }
  .dr-notes { margin: 10px 0 0; font-size: 13.5px; color: #333; }
  .dr-closing { text-align: center; margin: 14px 0 0; font-size: 16px; color: #1a5c2a; }
`;

const TONE_CLASS = { struggling: 'warn', absent: 'absent', excused: 'excused' } as const;

const linesHtml = (rows: ReportLine[]) => `<ol>${rows.map((r) =>
  `<li><b>${esc(r.name)}</b>${r.area ? `<span class="dr-area">${esc(r.area)}</span>` : ''}${r.note ? `<span class="dr-note">${esc(r.note)}</span>` : ''}</li>`).join('')}</ol>`;

const sectionHtml = (sec: (typeof SECTIONS)[number], count: number, body: string) =>
  `<section class="dr-section ${TONE_CLASS[sec.key]}"><h4>${sec.icon} ${sec.title} <span class="dr-count">${toAr(count)}</span></h4>${
    count === 0 ? `<p class="dr-empty">${sec.empty}</p>` : body}</section>`;

const dateHtml = (date: string) => `<div class="dr-date"><span>التاريخ: <b>${hijriAr(date)} هـ</b></span><span>اليوم: <b>${weekdayAr(date)}</b></span><span class="dr-greg">${gregorianAr(date)}</span></div>`;

/** Web's DailyReportSheet as print HTML — one report. */
export function reportSheetHtml(r: DailyReport): string {
  return `<div class="dr-sheet"><header class="dr-head">
<div class="dr-title">📖 التَّقْرِيرُ الْيَوْمِيُّ لِحَلْقَةِ ${esc(r.trackTitle)}</div>
${r.masjidName ? `<div class="dr-masjid">في ${esc(r.masjidName)}</div>` : ''}
${dateHtml(r.date)}
<div class="dr-stats"><span>الحضور <b>${toAr(r.presentCount)}</b> من <b>${toAr(r.totalCount)}</b></span>${r.teacherName ? `<span>المعلم: <b>${esc(r.teacherName)}</b></span>` : ''}</div>
</header><div class="dr-label">البيان</div>
${SECTIONS.map((sec) => sectionHtml(sec, r[sec.key].length, linesHtml(r[sec.key]))).join('')}
${r.notes ? `<p class="dr-notes">📝 ${esc(r.notes)}</p>` : ''}
<p class="dr-closing">${REPORT_CLOSING}</p></div>`;
}

/** Web's DailyReportCombinedSheet as print HTML — one teacher's day merged. */
export function combinedSheetHtml(teacher: string, date: string, reports: DailyReport[], pending: string[] = []): string {
  const present = reports.reduce((n, r) => n + r.presentCount, 0);
  const total = reports.reduce((n, r) => n + r.totalCount, 0);
  return `<div class="dr-sheet"><header class="dr-head">
<div class="dr-title">📖 التَّقْرِيرُ الْيَوْمِيُّ الْمُجَمَّعُ لِحَلَقَاتِ الْمُعَلِّمِ</div>
<div class="dr-masjid">${esc(teacher)}</div>
${dateHtml(date)}
<div class="dr-stats"><span>عدد الحلقات <b>${toAr(reports.length)}</b></span><span>الحضور <b>${toAr(present)}</b> من <b>${toAr(total)}</b></span></div>
<div class="dr-tracks">${reports.map((r) => `<span>${esc(r.trackTitle)}${r.masjidName && !r.trackTitle.includes(r.masjidName) ? ` — ${esc(r.masjidName)}` : ''} · ${toAr(r.presentCount)}/${toAr(r.totalCount)}</span>`).join('')}</div>
${pending.length ? `<div class="dr-pending">لم تُرسل بعد: ${esc(pending.join('، '))}</div>` : ''}
</header><div class="dr-label">البيان</div>
${SECTIONS.map((sec) => {
    const count = reports.reduce((n, r) => n + r[sec.key].length, 0);
    const body = reports.filter((r) => r[sec.key].length).map((r) =>
      `<div class="dr-group"><div class="dr-group-title">حلقة ${esc(r.trackTitle)} <span class="dr-count">${toAr(r[sec.key].length)}</span></div>${linesHtml(r[sec.key])}</div>`).join('');
    return sectionHtml(sec, count, body);
  }).join('')}
${reports.filter((r) => r.notes).map((r) => `<p class="dr-notes">📝 <b>${esc(r.trackTitle)}:</b> ${esc(r.notes)}</p>`).join('')}
<p class="dr-closing">${REPORT_CLOSING}</p></div>`;
}

/** Render sheets to an A4 PDF and open the share sheet; throws on failure. */
export const shareReportPdf = (title: string, sheetsHtml: string) => sharePdf(title, sheetsHtml, REPORT_PDF_CSS);
