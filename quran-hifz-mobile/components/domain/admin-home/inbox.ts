import type { DashboardAlerts } from '@/lib/queries/stats';
import type { KPI } from '@/lib/queries/kpis';
import { toAr } from '@/lib/format';

export type InboxTone = 'red' | 'gold' | 'blue';
export type InboxIcon = 'report' | 'absent' | 'kpi' | 'edit' | 'message' | 'capacity';

/** One "needs your attention" row on the admin home: tap → the page that resolves it. */
export type InboxItem = {
  id: 'reports' | 'absent' | 'kpis' | 'edits' | 'messages' | 'capacity';
  icon: InboxIcon;
  tone: InboxTone;
  title: string;
  sub?: string;
  route: string;
};

/** Arabic counted noun with Arabic digits: ١ → one form, ٢ → dual, ٣–١٠ → few, ١١+ → many. */
function counted(n: number, [one, two, few, many]: [string, string, string, string]): string {
  if (n === 1) return one;
  if (n === 2) return two;
  return `${toAr(n)} ${n <= 10 ? few : many}`;
}

/** Up to three names, then «و N أخرى». */
function preview(names: string[]): string {
  const shown = names.slice(0, 3).join('، ');
  return names.length > 3 ? `${shown} و${toAr(names.length - 3)} أخرى` : shown;
}

const R = (page: string) => `/(portal)/admin/${page}`;

/** The admin's to-do list for today, most urgent first. Empty when all is well. */
export function buildInbox({ alerts, kpis, unread }: { alerts: DashboardAlerts; kpis: Pick<KPI, '_id' | 'indicator' | 'status'>[]; unread: number }): InboxItem[] {
  const items: InboxItem[] = [];
  const below = kpis.filter((k) => k.status === 'below');

  if (alerts.reportMissing.length) {
    items.push({
      id: 'reports', icon: 'report', tone: 'red', route: R('dailyreports'),
      title: `${counted(alerts.reportMissing.length, ['حلقة واحدة', 'حلقتان', 'حلقات', 'حلقة'])} لم ترسل تقرير اليوم`,
      sub: preview(alerts.reportMissing),
    });
  }
  if (alerts.absent.length) {
    const n = alerts.absent.length;
    items.push({
      id: 'absent', icon: 'absent', tone: 'red', route: R('students'),
      title: n === 1 ? 'طالب واحد تجاوز غيابه ٢٥٪' : `${counted(n, ['', 'طالبان', 'طلاب', 'طالباً'])} تجاوز غيابهم ٢٥٪`,
      sub: preview(alerts.absent.map((a) => a.name)),
    });
  }
  if (below.length) {
    items.push({
      id: 'kpis', icon: 'kpi', tone: 'gold', route: R('kpis'),
      title: `${counted(below.length, ['مؤشر واحد', 'مؤشران', 'مؤشرات', 'مؤشراً'])} دون الهدف`,
      sub: preview(below.map((k) => k.indicator)),
    });
  }
  if (alerts.gradeEdits > 0) {
    items.push({
      id: 'edits', icon: 'edit', tone: 'gold', route: R('gradechanges'),
      title: `${counted(alerts.gradeEdits, ['تعديل واحد', 'تعديلان', 'تعديلات', 'تعديلاً'])} بعد إرسال التقرير`,
    });
  }
  if (unread > 0) {
    items.push({
      id: 'messages', icon: 'message', tone: 'blue', route: R('messages'),
      title: `${counted(unread, ['رسالة واحدة', 'رسالتان', 'رسائل', 'رسالة'])} غير مقروءة`,
    });
  }
  if (alerts.nearCapacity.length) {
    items.push({
      id: 'capacity', icon: 'capacity', tone: 'blue', route: R('tracks'),
      title: `${counted(alerts.nearCapacity.length, ['حلقة واحدة', 'حلقتان', 'حلقات', 'حلقة'])} قاربت طاقتها الاستيعابية`,
      sub: preview(alerts.nearCapacity.map((t) => t.title)),
    });
  }
  return items;
}

export function greeting(now = new Date()): string {
  return now.getHours() < 12 ? 'صباح الخير' : 'مساء الخير';
}
