import { toAr } from "../../../../lib/format";
import type { Student } from "../../../api/students";
import type { EvaluationRecord } from "../../../api/evaluations";
import type { BadgeTone } from "../Badge";
import type { DonutSlice } from "../Donut";

/* ── helpers ──────────────────────────────────────────────────────────── */

export function trackIdOf(s: Student): string {
  return typeof s.track === "object" ? s.track._id : (s.track ?? "");
}
export function trackNameOf(s: Student): string {
  return typeof s.track === "object" ? s.track.title : (s.track ?? "");
}
/** «طالب واحد / طالبان / ٣ طلاب / ١١ طالباً» — Arabic counted-noun agreement. */
export function studentsCount(n: number): string {
  if (n === 1) return "طالب واحد";
  if (n === 2) return "طالبان";
  return `${toAr(n)} ${n >= 3 && n <= 10 ? "طلاب" : "طالباً"}`;
}

export function studentIdOf(e: EvaluationRecord): string {
  return typeof e.student === "string" ? e.student : (e.student?._id ?? "");
}
export function studentNameOf(e: EvaluationRecord): string {
  return typeof e.student === "string" ? e.student : (e.student?.name ?? "طالب محذوف");
}
export function evalTrackId(e: EvaluationRecord): string {
  return typeof e.track === "object" ? (e.track?._id ?? "") : (e.track ?? "");
}
export function evalTrackName(e: EvaluationRecord): string {
  return typeof e.track === "object" ? (e.track?.title ?? "") : "";
}
export function round1(n: number): number {
  return Math.round(n * 10) / 10;
}
export function avg(nums: number[]): number {
  return nums.length ? nums.reduce((s, n) => s + n, 0) / nums.length : 0;
}

/** Buckets a 0–100 metric into 4 ranges for the hifz-progress distribution donut. */
export function bucket(vals: number[]) {
  return {
    high: vals.filter((v) => v >= 90).length,
    mid: vals.filter((v) => v >= 75 && v < 90).length,
    low: vals.filter((v) => v >= 50 && v < 75).length,
    risk: vals.filter((v) => v < 50).length,
  };
}
export const BUCKET_SLICES = (b: ReturnType<typeof bucket>): DonutSlice[] => [
  { name: "ممتاز (٩٠٪+)", value: b.high, color: "var(--green)" },
  { name: "جيد (٧٥–٩٠٪)", value: b.mid, color: "var(--green3)" },
  { name: "متوسط (٥٠–٧٥٪)", value: b.low, color: "var(--gold)" },
  { name: "دون ٥٠٪", value: b.risk, color: "var(--nd-danger)" },
];

export const DIM_META = [
  { key: "attendance", label: "حضور", icon: "ti-calendar-check", color: "var(--brown)" },
  { key: "hifz", label: "حفظ", icon: "ti-book-2", color: "var(--green)" },
  { key: "tajweed", label: "تجويد", icon: "ti-microphone-2", color: "var(--nd-info)" },
  { key: "talawah", label: "تلاوة", icon: "ti-writing", color: "var(--gold)" },
] as const;

export function pctOfMax(avgScore: number, max: number): number {
  return Math.max(0, Math.min(100, Math.round((avgScore / max) * 100)));
}

export function tierOf(v: number): "ممتاز" | "جيد" | "متوسط" | "ضعيف" {
  if (v >= 90) return "ممتاز";
  if (v >= 75) return "جيد";
  if (v >= 50) return "متوسط";
  return "ضعيف";
}
export const TIER_TONE: Record<string, BadgeTone> = {
  ممتاز: "green",
  جيد: "blue",
  متوسط: "gold",
  ضعيف: "red",
};
