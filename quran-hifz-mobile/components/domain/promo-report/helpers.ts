import { AR_LOCALE } from '@/lib/date';

/** 3 → «3», 2.456 → «2.5». */
export function num(n: number): string {
  return String(Number.isInteger(n) ? n : Number(n.toFixed(1)));
}
/** Average out of 10 → «85٪». */
export function pct10(avg10: number): string {
  return `${Math.round(avg10 * 10)}٪`;
}
/** ISO → «٤ ديسمبر ٢٠٢٦» (UTC date). */
export function dateAr(iso: string): string {
  return new Date(iso).toLocaleDateString(AR_LOCALE, { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
}

export type SectionKey = 'all' | 'male' | 'female';
/** Report sections (web parity labels). */
export const SECTION_TABS: { value: SectionKey; label: string }[] = [
  { value: 'all', label: 'الكل' },
  { value: 'male', label: 'قسم البنين' },
  { value: 'female', label: 'قسم البنات' },
];
