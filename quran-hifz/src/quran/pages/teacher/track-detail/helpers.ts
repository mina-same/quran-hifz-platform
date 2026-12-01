import { SURAHS } from "../../../data/surahs";
import { type TrackTeacher } from "../../../api/tracks";
import { type GradeCriterion } from "../../../lib/evaluationRubric";
import { fractionalPage } from "../../../lib/quranRange";
import { toAr, AR_LOCALE } from "../../../../lib/format";

/** Formats a schedule day's page position: a clean page boundary shows as a
 * plain integer, a partial (mid-page) position shows one decimal, e.g. `٢.٧`
 * for a day that only covers 70% of page 2. */
export function pageLabel(
  point: { surahNumber: number; ayah: number },
  edge: "start" | "end",
): string {
  const { value, isPartial } = fractionalPage(point, edge);
  return isPartial ? toAr(value.toFixed(1)) : toAr(value);
}

export const compactInputStyle = { fontSize: 12, padding: "6px 8px" };

export function surahName(n: number) {
  return SURAHS.find((s) => s.number === n)?.name ?? "";
}
export function getTeacherName(v: TrackTeacher | string) {
  return typeof v === "object" ? v.name : v;
}
export function getTeacherId(v: TrackTeacher | string) {
  return typeof v === "object" ? v._id : v;
}
export function fmtTrackDate(d: string) {
  return new Date(d).toLocaleDateString(AR_LOCALE, {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}
export function avatarInitials(name: string) {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0] ?? "")
    .join("");
}
export const AV = [
  { bg: "var(--green-pale)", fg: "var(--green)" },
  { bg: "var(--gold-pale)", fg: "#92400e" },
  { bg: "#eff6ff", fg: "#1d4ed8" },
  { bg: "#fde8f0", fg: "#9d174d" },
];
export const STATUS_CFG = {
  active: { label: "نشط", tone: "green" as const, color: "var(--nd-success)" },
  upcoming: { label: "قادم", tone: "gold" as const, color: "var(--nd-warning)" },
  ended: { label: "منتهي", tone: "gray" as const, color: "var(--muted-foreground)" },
};

/* ─── day-slider helpers, mirrored from TeacherAttendance.tsx ─── */
export const ARABIC_WEEKDAYS = [
  "الأحد",
  "الاثنين",
  "الثلاثاء",
  "الأربعاء",
  "الخميس",
  "الجمعة",
  "السبت",
];
export function weekdayOf(iso: string): string {
  return ARABIC_WEEKDAYS[new Date(iso + "T00:00:00").getDay()];
}
export function addDays(iso: string, n: number): string {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d + n)).toISOString().split("T")[0];
}
export function toDateOnly(s: string): string {
  return String(s).slice(0, 10);
}
export function fmtDayLabel(iso: string): string {
  return toAr(
    new Date(iso + "T00:00:00").toLocaleDateString(AR_LOCALE, {
      weekday: "long",
      day: "numeric",
      month: "long",
    }),
  );
}
export type DayChip = { iso: string; weekday: string; dayNum: number; isToday: boolean };
export function buildDayChips(minIso: string, maxIso: string, today: string): DayChip[] {
  const out: DayChip[] = [];
  let cur = minIso;
  let guard = 0;
  while (cur <= maxIso && guard < 1095) {
    const d = new Date(cur + "T00:00:00");
    out.push({ iso: cur, weekday: weekdayOf(cur), dayNum: d.getDate(), isToday: cur === today });
    cur = addDays(cur, 1);
    guard++;
  }
  return out;
}

/** Scores are keyed by the active plan's rubric — categories are not known at
 *  compile time any more. */
export type StudentEval = {
  attendanceStatus: "حاضر" | "غائب" | "مستأذن";
  scores: Record<string, number>;
};
/** A never-touched row starts at full marks for `auto` criteria (حضور) — same
 * default as the old forced-max behavior — but the teacher can still lower it
 * like any other chip; it's just a starting point now, not enforced. */
export function blankEval(rubric: GradeCriterion[]): StudentEval {
  return {
    attendanceStatus: "حاضر",
    scores: Object.fromEntries(rubric.filter((c) => c.auto).map((c) => [c.key, c.max])),
  };
}
/** Absent → 0. Every criterion (`auto` included) takes whatever the teacher
 * entered, bounded by its max — mirrors the server's bulkEvaluate. */
export function totalOf(e: StudentEval, rubric: GradeCriterion[]): number {
  if (e.attendanceStatus !== "حاضر") return 0;
  // Rounded: fractional grades (2.5 + 1.1) mustn't show float noise.
  return (
    Math.round(rubric.reduce((a, c) => a + Math.min(e.scores[c.key] ?? 0, c.max), 0) * 100) / 100
  );
}

export type TabKey = "teachers" | "students" | "plan";
export const TABS: { value: TabKey; label: string; icon: string }[] = [
  { value: "students", label: "الطلاب", icon: "ti-users" },
  { value: "teachers", label: "المعلمون", icon: "ti-users-group" },
  { value: "plan", label: "الخطة", icon: "ti-target" },
];
