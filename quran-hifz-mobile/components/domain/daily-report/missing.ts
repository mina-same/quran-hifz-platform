import { splitHalqaTitle } from '@/lib/format';

/** Halqas that haven't sent today's report, one group per masjid (short names, biggest group first). */
export function groupMissingByMasjid(items: { title: string; masjid: string }[]): { masjid: string; halqas: string[] }[] {
  const groups = new Map<string, string[]>();
  for (const { title, masjid } of items) {
    const key = masjid || '—';
    groups.set(key, [...(groups.get(key) ?? []), splitHalqaTitle(title, masjid).name]);
  }
  return [...groups].map(([masjid, halqas]) => ({ masjid, halqas })).sort((a, b) => b.halqas.length - a.halqas.length);
}
