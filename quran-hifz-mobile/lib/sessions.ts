import type { QuranPlan } from '@/lib/queries/quranPlan';
import { dateOnly, dateKey, dayLabel } from '@/lib/quranRange';

/* Port of the web's src/quran/lib/sessions.ts — same rules on both clients. */

type SessionPlan = Pick<QuranPlan, 'status' | 'days' | 'holidays' | 'startDate'>;

/** The next `count` days (from today, inclusive) on which an active plan meets,
 *  skipping each plan's holidays and days before its start. */
export function upcomingSessions(plans: SessionPlan[], count: number, horizonDays = 60): Date[] {
  const active = plans.filter((p) => p.status === 'نشطة' && p.days?.length);
  if (!active.length) return [];
  const today = dateOnly(new Date());
  const out: Date[] = [];
  for (let i = 0; i < horizonDays && out.length < count; i++) {
    const d = new Date(today);
    d.setDate(today.getDate() + i);
    const meets = active.some((p) => {
      if (p.startDate && d < dateOnly(new Date(p.startDate))) return false;
      return p.days.includes(dayLabel(d)) && !(p.holidays ?? []).includes(dateKey(d));
    });
    if (meets) out.push(d);
  }
  return out;
}

export function nextSessionDate(plans: SessionPlan[]): Date | null {
  return upcomingSessions(plans, 1, 21)[0] ?? null;
}

const diffDays = (d: Date) => Math.round((dateOnly(d).getTime() - dateOnly(new Date()).getTime()) / 86_400_000);

/** «اليوم» / «غداً» / «بعد غد» / weekday name. */
export function relativeDay(d: Date): string {
  const diff = diffDays(d);
  if (diff === 0) return 'اليوم';
  if (diff === 1) return 'غداً';
  if (diff === 2) return 'بعد غد';
  return dayLabel(d);
}

/** Active plans' meeting weekdays, merged. */
export function activeDays(plans: SessionPlan[]): string[] {
  return [...new Set(plans.filter((p) => p.status === 'نشطة').flatMap((p) => p.days ?? []))];
}

/** «اليوم» / «غداً» / «بعد غد» / «بعد ٥ أيام» / «بعد ١٢ يوماً». */
export function inDays(d: Date): string {
  const diff = diffDays(d);
  if (diff <= 2) return relativeDay(d);
  const n = diff.toLocaleString('ar-EG');
  return diff <= 10 ? `بعد ${n} أيام` : `بعد ${n} يوماً`;
}
