/** Same helpers as the web's src/lib/format.ts and redesign/components/widgets.tsx. */

const AR_DIGITS = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];

/** Western digits → Arabic-Indic, leaving everything else as is. */
export function toAr(n: number | string): string {
  return String(n).replace(/\d/g, (d) => AR_DIGITS[parseInt(d, 10)]);
}

/** Rounded percentage in Arabic digits: 92.4 → «٩٢٪» (web `pct`). */
export function pct(n: number): string {
  return `${toAr(Math.round(n))}٪`;
}

/** Arabic counted noun: ١ طالب واحد، ٢ طالبان، ٣–١٠ طلاب، ١١+ طالباً. */
export function studentsWord(n: number): string {
  if (n === 1) return 'طالب واحد';
  if (n === 2) return 'طالبان';
  if (n >= 3 && n <= 10) return `${toAr(n)} طلاب`;
  return `${toAr(n)} طالباً`;
}

/** Drops the masjid name from a halqa title that ends with « - <place>». */
export function splitHalqaTitle(title: string, place?: string): { name: string; place?: string } {
  if (!place) return { name: title };
  const i = title.lastIndexOf(' - ');
  if (i > 0 && title.slice(i + 3).trim() === place.trim()) return { name: title.slice(0, i).trim(), place };
  return { name: title, place };
}
