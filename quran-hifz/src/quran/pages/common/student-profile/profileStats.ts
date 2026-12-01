import type { EvaluationRecord } from "../../../api/evaluations";
import { MAX_SCORES, legacyScoresOf } from "../../../lib/evaluationRubric";
import { toAr, AR_LOCALE } from "@/lib/format";

/** Attendance / average / points from a student's evaluations — same rules as
 * StudentPointsModal: points = sum of daily totals; excused (مستأذن) days stay
 * in the average but leave the attendance percentage. */
export function summarizeEvaluations(evals: EvaluationRecord[]) {
  const present = evals.filter((e) => e.attendanceStatus === "حاضر").length;
  const absent = evals.filter((e) => e.attendanceStatus === "غائب").length;
  const excused = evals.length - present - absent;
  const attCount = present + absent;
  const points = evals.reduce((n, e) => n + e.total, 0);
  const avg10 = evals.length
    ? evals.reduce((n, e) => n + (e.total / (e.totalMax || 10)) * 10, 0) / evals.length
    : 0;
  return {
    days: evals.length,
    present,
    absent,
    excused,
    attendancePct: attCount ? Math.round((present / attCount) * 100) : null,
    avg10: evals.length ? Math.round(avg10 * 10) / 10 : null,
    points: Math.round(points * 100) / 100,
  };
}

/** Skills radar — copied from StudentReportPanel's inline radarData (not
 * exported there): legacy per-skill averages as % of each skill's max. */
export function radarFrom(evals: EvaluationRecord[]) {
  if (evals.length === 0) return [];
  const sums = { attendance: 0, hifz: 0, tajweed: 0, talawah: 0 };
  for (const e of evals) {
    const s = legacyScoresOf(e);
    sums.attendance += s.attendance;
    sums.hifz += s.hifz;
    sums.tajweed += s.tajweed;
    sums.talawah += s.talawah;
  }
  const n = evals.length;
  const p = (v: number, max: number) => Math.round((v / n / max) * 100);
  return [
    { skill: "حضور", value: p(sums.attendance, MAX_SCORES.attendance) },
    { skill: "حفظ", value: p(sums.hifz, MAX_SCORES.hifz) },
    { skill: "تجويد", value: p(sums.tajweed, MAX_SCORES.tajweed) },
    { skill: "تلاوة", value: p(sums.talawah, MAX_SCORES.talawah) },
  ];
}

export function dayLabel(date: string, weekday = true): string {
  return new Date(date).toLocaleDateString(AR_LOCALE, {
    ...(weekday ? { weekday: "short" as const } : {}),
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  });
}

export function num(n: number): string {
  return toAr(Number.isInteger(n) ? n : Number(n.toFixed(2))).replace(".", "٫");
}

export const ATT_TONE = { حاضر: "success", غائب: "danger", مستأذن: "warning" } as const;
