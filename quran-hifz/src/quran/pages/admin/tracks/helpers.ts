import { SURAHS } from "../../../data/surahs";
import { AR_LOCALE } from "@/lib/format";
import type { Track, TrackTeacher } from "../../../api/tracks";

export function surahName(n: number) {
  return SURAHS.find((s) => s.number === n)?.name ?? "";
}

/* ─── helpers ─────────────────────────────────────────────── */
export function getTeacherId(v: TrackTeacher | string) {
  return typeof v === "object" ? v._id : v;
}
export function getTeacherName(v: TrackTeacher | string) {
  return typeof v === "object" ? v.name : v;
}
export function fmtDate(d: string) {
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

/* Teacher chips rotate through these tones (was AVATAR_COLORS). */
export const AVATAR_TONES = [
  { chip: "bg-success-soft text-success", dot: "bg-success" },
  { chip: "bg-secondary text-gold-ink", dot: "bg-gold-ink" },
  { chip: "bg-info-soft text-info", dot: "bg-info" },
  { chip: "bg-brand-soft text-brand", dot: "bg-brand" },
];

/* ─── status config ──────────────────────────────────────── */
export const STATUS_CFG = {
  active: { label: "نشط", tone: "green" as const, typeTone: "success" as const, bar: "bg-success" },
  upcoming: {
    label: "قادم",
    tone: "gold" as const,
    typeTone: "warning" as const,
    bar: "bg-warning",
  },
  ended: { label: "منتهي", tone: "gray" as const, typeTone: "neutral" as const, bar: "bg-border" },
};

/* Filter selects use "" for «all»; Radix Select can't hold an empty value, so
 * NdSelect gets this sentinel and maps it back to "" on change. */
export const ALL = "__all";
export const GRID = "grid grid-cols-[repeat(auto-fill,minmax(min(260px,100%),1fr))] gap-3";
/* Compact filter bar: 2-up grid on phones, one wrapping row from sm. */
export const FILTER_CELL = "min-w-0 sm:w-[150px]";
export const ONLINE_GROUP = "__online";

/* ── track card (simple: title, teachers, status, enrolment) ── */
export function enrolmentOf(t: Track) {
  const enrolled = t.studentCount ?? 0;
  const pct = Math.min(100, Math.round((enrolled / t.maxStudents) * 100));
  const barVariant = pct >= 90 ? "danger" : pct >= 70 ? "gold" : "success";
  const barText = pct >= 90 ? "text-danger" : pct >= 70 ? "text-gold-ink" : "text-success";
  return { enrolled, pct, barVariant, barText } as const;
}
