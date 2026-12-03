import { SURAHS } from '@/lib/data/surahs';
import type { Track, TrackTeacher } from '@/lib/queries/tracks';
import type { useAppTheme } from '@/lib/hooks/useAppTheme';

type AppTheme = ReturnType<typeof useAppTheme>;

export function getTeacherId(v: TrackTeacher | string) {
  return typeof v === 'object' ? v._id : v;
}
export function getTeacherName(v: TrackTeacher | string) {
  return typeof v === 'object' ? v.name : v;
}
export function masjidNameOf(t: Track) {
  return typeof t.masjid === 'object' && t.masjid ? t.masjid.name : '';
}
export function surahName(n: number) {
  return SURAHS.find((s) => s.number === n)?.name ?? '';
}
/** First letter of the first two words — the same initials the web cards show. */
export function avatarInitials(name: string) {
  return name.trim().split(/\s+/).slice(0, 2).map((w) => w[0] ?? '').join('');
}

export const STATUS_LABEL: Record<Track['status'], string> = { active: 'نشط', upcoming: 'قادم', ended: 'منتهي' };
export const STATUS_VARIANT: Record<Track['status'], 'green' | 'gold' | 'gray'> = { active: 'green', upcoming: 'gold', ended: 'gray' };
export const STATUS_ORDER: Track['status'][] = ['active', 'upcoming', 'ended'];
export const PAGE_SIZE = 12;
export const ARCHIVE_NEEDED_MSG = 'لا يمكن حذف مسار به سجلات تاريخية مرتبطة به';

/** Rotating chip tones for teacher avatars — theme.tone so dark mode holds. */
export function avatarTone(theme: AppTheme, i: number) {
  const order = ['green', 'gold', 'blue', 'red'] as const;
  return theme.tone[order[i % order.length]];
}

/** Capacity ink: red once nearly full, amber when filling, green otherwise. */
export function capacityColor(theme: AppTheme, pct: number) {
  if (pct >= 90) return theme.red;
  if (pct >= 70) return theme.amber;
  return theme.mode === 'dark' ? theme.greenLight : theme.green;
}
