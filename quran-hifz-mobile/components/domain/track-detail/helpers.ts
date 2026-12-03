import type { Track, TrackTeacher } from '@/lib/queries/tracks';
import type { QuranPlan } from '@/lib/queries/quranPlan';
import type { useAppTheme } from '@/lib/hooks/useAppTheme';
import { AR_LOCALE } from '@/lib/date';

type AppTheme = ReturnType<typeof useAppTheme>;
export type ScheduleEntry = QuranPlan['schedule'][number];

export function getTeacherName(v: TrackTeacher | string) { return typeof v === 'object' ? v.name : v; }
export function getTeacherId(v: TrackTeacher | string) { return typeof v === 'object' ? v._id : v; }
export function fmtDate(d: string) { return new Date(d).toLocaleDateString(AR_LOCALE, { year: 'numeric', month: 'short', day: 'numeric' }); }

/** First letter of the first two words — the same initials the web chips show. */
export function avatarInitials(name: string) {
  return name.trim().split(/\s+/).slice(0, 2).map((w) => w[0] ?? '').join('');
}
/** Rotating chip tones for teacher avatars — theme.tone so dark mode holds. */
export function avatarTone(theme: AppTheme, i: number) {
  const order = ['green', 'gold', 'blue', 'red'] as const;
  return theme.tone[order[i % order.length]];
}

export const STATUS_LABEL: Record<Track['status'], string> = { active: 'نشط', upcoming: 'قادم', ended: 'منتهي' };
export const STATUS_VARIANT: Record<Track['status'], 'green' | 'gold' | 'gray'> = { active: 'green', upcoming: 'gold', ended: 'gray' };

export function planTargetsTrack(plan: QuranPlan, trackId: string): boolean {
  const ref = plan.track;
  const id = typeof ref === 'object' ? ref?._id : ref;
  return id === trackId;
}

/** Same rule as web's `planCoversStudent`: a students-targeted plan covers
 * only its listed students; a track plan covers the whole roster. */
export function planCoversStudent(plan: QuranPlan, studentId: string): boolean {
  if (plan.targetType === 'students') {
    return (plan.students ?? []).some((s) => (typeof s === 'string' ? s : s._id) === studentId);
  }
  return true;
}

export const DIRTY_DAY_EDIT_MSG =
  'لديك تعديل غير محفوظ على توزيع أحد الأيام — سيتم فقده إذا واصلت. هل تريد تجاهل التعديل والمتابعة؟';

export type TabKey = 'teachers' | 'students' | 'plan';
export const TABS = [
  { value: 'teachers', label: 'المعلمون' },
  { value: 'students', label: 'الطلاب' },
  { value: 'plan', label: 'الخطة' },
];
