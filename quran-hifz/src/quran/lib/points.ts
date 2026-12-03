import { toAr } from "../../lib/format";
import type { EvaluationRecord } from "../api/evaluations";

/** Points = the sum of a student's daily evaluation totals (same as the
 *  server's /rankings). A session scores about 10, so a regular student
 *  earns ~40 a month; the top all-time student is around 300. */

/** 2.5 → «٢٫٥». */
export function num(n: number): string {
  return toAr(Number.isInteger(n) ? n : Number(n.toFixed(2))).replace(".", "٫");
}

/** «نقطة / نقطتان / نقاط / نقطة» — Arabic counted-noun agreement. */
export function pointsWord(n: number): string {
  if (!Number.isInteger(n)) return "نقطة";
  if (n === 2) return "نقطتان";
  return n >= 3 && n <= 10 ? "نقاط" : "نقطة";
}

export type Level = { key: string; label: string; min: number; icon: string };

export const LEVELS: Level[] = [
  { key: "seed", label: "مبتدئ", min: 0, icon: "ti-seeding" },
  { key: "active", label: "ناشط", min: 50, icon: "ti-flame" },
  { key: "distinct", label: "متميز", min: 150, icon: "ti-star" },
  { key: "star", label: "نجم", min: 300, icon: "ti-sparkles" },
  { key: "hafiz", label: "حافظ متقن", min: 500, icon: "ti-crown" },
];

export function levelOf(points: number) {
  let i = 0;
  while (i + 1 < LEVELS.length && points >= LEVELS[i + 1].min) i++;
  const current = LEVELS[i];
  const next = LEVELS[i + 1];
  const pct = next ? ((points - current.min) / (next.min - current.min)) * 100 : 100;
  return { index: i, current, next, pct, left: next ? next.min - points : 0 };
}

/** Attended sessions in a row, counting back from the latest one, and the best run. */
export function attendanceStreaks(evals: EvaluationRecord[]) {
  const sorted = [...evals].sort((a, b) => a.date.localeCompare(b.date));
  let best = 0;
  let run = 0;
  for (const e of sorted) {
    run = e.attendanceStatus === "حاضر" ? run + 1 : 0;
    best = Math.max(best, run);
  }
  return { current: run, best };
}

export type Achievement = {
  key: string;
  label: string;
  hint: string;
  icon: string;
  progress: number;
  goal: number;
};

/** Badges earned from real evaluations. */
export function achievements(evals: EvaluationRecord[], totalPoints: number): Achievement[] {
  const attended = evals.filter((e) => e.attendanceStatus === "حاضر").length;
  const { best } = attendanceStreaks(evals);
  const perfect = evals.filter(
    (e) => e.attendanceStatus === "حاضر" && e.total >= (e.totalMax ?? 10),
  ).length;
  return [
    {
      key: "first",
      label: "البداية المباركة",
      hint: "أول حلقة تحضرها",
      icon: "ti-door-enter",
      progress: attended,
      goal: 1,
    },
    {
      key: "streak5",
      label: "مواظب",
      hint: "٥ حلقات متتالية دون غياب",
      icon: "ti-flame",
      progress: best,
      goal: 5,
    },
    {
      key: "perfect",
      label: "العلامة الكاملة",
      hint: "درجة كاملة في حلقة",
      icon: "ti-target-arrow",
      progress: perfect,
      goal: 1,
    },
    {
      key: "streak10",
      label: "لا يغيب",
      hint: "١٠ حلقات متتالية دون غياب",
      icon: "ti-calendar-star",
      progress: best,
      goal: 10,
    },
    {
      key: "p100",
      label: "المئة الأولى",
      hint: "١٠٠ نقطة",
      icon: "ti-medal",
      progress: totalPoints,
      goal: 100,
    },
    {
      key: "perfect5",
      label: "المتقن",
      hint: "٥ حلقات بدرجة كاملة",
      icon: "ti-diamond",
      progress: perfect,
      goal: 5,
    },
    {
      key: "p250",
      label: "ربع الألف",
      hint: "٢٥٠ نقطة",
      icon: "ti-trophy",
      progress: totalPoints,
      goal: 250,
    },
    {
      key: "streak20",
      label: "الثابت",
      hint: "٢٠ حلقة متتالية دون غياب",
      icon: "ti-mountain",
      progress: best,
      goal: 20,
    },
  ];
}
