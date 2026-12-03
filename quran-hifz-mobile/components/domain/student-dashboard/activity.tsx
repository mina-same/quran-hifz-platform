import { IconStar, IconMicrophone, IconCalendarX } from '@tabler/icons-react-native';
import { type TimelineItem } from '@/components/ui/Timeline';
import { totalPctOf } from '@/lib/studentReport';
import { pct } from '@/lib/format';
import { AR_LOCALE } from '@/lib/date';

import type { Homework } from '@/lib/queries/homework';
import type { EvaluationRecord } from '@/lib/queries/evaluations';

export function shortDate(iso: string): string {
  return new Date(iso).toLocaleDateString(AR_LOCALE, { day: 'numeric', month: 'short' });
}

/** Real activity: submitted homework + recorded evaluations, newest first. */
export function buildActivity(homework: Homework[], evaluations: EvaluationRecord[]): TimelineItem[] {
  const hw = homework
    .filter((h) => h.submittedAt)
    .map((h) => ({
      id: `hw-${h._id}`,
      at: h.submittedAt!,
      icon: (c: string) => <IconMicrophone size={14} color={c} />,
      tone: (h.status === 'مراجع' ? 'success' : 'info') as TimelineItem['tone'],
      title: `أرسلت واجب ${h.type}${h.segment ? ` — ${h.segment}` : ''}`,
      meta: shortDate(h.submittedAt!),
      body: h.rating ? `تقدير الأستاذ: ${h.rating}` : undefined,
    }));
  const ev = evaluations.map((e) => {
    const present = e.attendanceStatus === 'حاضر';
    return {
      id: `ev-${e._id}`,
      at: e.date,
      icon: (c: string) => (present ? <IconStar size={14} color={c} /> : <IconCalendarX size={14} color={c} />),
      tone: (present ? 'gold' : e.attendanceStatus === 'غائب' ? 'danger' : 'neutral') as TimelineItem['tone'],
      title: present
        ? `حضرت الحلقة — التقييم ${pct(totalPctOf(e))}`
        : e.attendanceStatus === 'غائب' ? 'غياب عن الحلقة' : 'غياب بعذر',
      meta: shortDate(e.date),
      body: e.note,
    };
  });
  return [...hw, ...ev].sort((a, b) => b.at.localeCompare(a.at)).slice(0, 6);
}
