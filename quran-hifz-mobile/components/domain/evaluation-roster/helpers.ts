import type { GradeCriterion } from '@/lib/evaluationRubric';

export function avatarInitials(name: string): string {
  return name.trim().split(/\s+/).slice(0, 2).map((w) => w[0] ?? '').join('');
}

/** Scores are keyed by the active plan's rubric — not known at compile time. */
export type StudentEval = { attendanceStatus: 'حاضر' | 'غائب' | 'مستأذن'; scores: Record<string, number> };
/** Manual scores start at 0 so the teacher consciously awards points. `auto`
 * criteria (حضور) start at full marks — same starting point as the old
 * forced-max behavior — but the teacher can lower it like any other chip;
 * it's just a default now, not enforced. */
export function blankEval(rubric: GradeCriterion[]): StudentEval {
  return {
    attendanceStatus: 'حاضر',
    scores: Object.fromEntries(rubric.filter((c) => c.auto).map((c) => [c.key, c.max])),
  };
}
/** Absent → 0. Present: every criterion (`auto` included) takes whatever the
 * teacher entered, mirroring the server's bulkEvaluate. */
export function totalOf(e: StudentEval, rubric: GradeCriterion[]): number {
  if (e.attendanceStatus !== 'حاضر') return 0;
  // Rounded: fractional grades (2.5 + 1.1) mustn't show float noise.
  return Math.round(rubric.reduce((a, c) => a + Math.min(e.scores[c.key] ?? 0, c.max), 0) * 100) / 100;
}
