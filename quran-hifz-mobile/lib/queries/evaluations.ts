import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { get, post } from '@/lib/api';
import type { GradeCriterion } from '../evaluationRubric';

/** Legacy fixed shape — mirrored by the server only when a plan's rubric
 *  keeps the four original keys, so existing reports keep working. */
export type EvaluationScores = { attendance: number; hifz: number; tajweed: number; talawah: number };

/** Rubric snapshot taken at save time — the source of truth for grading. */
export type EvaluationCriterion = { key: string; label: string; max: number; value: number };

export type EvaluationRecord = {
  _id: string;
  /** null when the student was deleted after the record was saved (populate finds nothing). */
  student: { _id: string; name: string } | string | null;
  teacher?: { _id: string; name: string } | string;
  track?: { _id: string; title: string } | string;
  date: string;
  attendanceStatus: 'حاضر' | 'غائب' | 'مستأذن';
  criteria?: EvaluationCriterion[];
  scores?: EvaluationScores;
  totalMax?: number;
  total: number;
  note?: string;
};

/** The record's student id — undefined for a deleted student (`student: null`). */
export function evalStudentId(r: Pick<EvaluationRecord, 'student'>): string | undefined {
  if (!r.student) return undefined;
  return typeof r.student === 'string' ? r.student : r.student._id;
}

/** The record's student name — «طالب محذوف» for a deleted student. */
export function evalStudentName(r: Pick<EvaluationRecord, 'student'>): string {
  if (!r.student) return 'طالب محذوف';
  return typeof r.student === 'string' ? r.student : r.student.name;
}

export type EvaluationFilters = {
  student?: string;
  track?: string;
  from?: string;
  to?: string;
};

type ListResponse = { success: boolean; count: number; data: EvaluationRecord[] };

function buildQuery(f?: EvaluationFilters) {
  if (!f) return '';
  const p = new URLSearchParams();
  if (f.student) p.set('student', f.student);
  if (f.track) p.set('track', f.track);
  if (f.from) p.set('from', f.from);
  if (f.to) p.set('to', f.to);
  const q = p.toString();
  return q ? `?${q}` : '';
}

/** Pass `undefined` to skip fetching (e.g. before a context is selected); pass an
 * empty object `{}` to deliberately fetch every evaluation with no filter. */
export function useEvaluations(filters?: EvaluationFilters) {
  return useQuery({
    queryKey: ['evaluations', filters],
    queryFn: () => get<ListResponse>(`/evaluations${buildQuery(filters)}`).then((r) => r.data),
    enabled: filters !== undefined,
  });
}

export type BulkEvaluateResponse = {
  success: boolean;
  message: string;
  notified: number;
  unnotified: { id: string; name: string }[];
};

export type BulkEvaluateRecord = {
  student: string;
  attendanceStatus: 'حاضر' | 'غائب' | 'مستأذن';
  /** Keyed by rubric criterion key; bounds enforced server-side per plan. */
  scores: Record<string, number>;
  note?: string;
};

export type RubricResponse = {
  success: boolean;
  data: {
    rubric: GradeCriterion[];
    planId?: string;
    ambiguous: boolean;
    totalMax: number;
    plans: { _id: string; name: string; gradeRubric: GradeCriterion[] }[];
  };
};

/** The rubric the evaluation screen should render for a track session. */
export function useRubric(ctx: { track?: string; plan?: string } | undefined) {
  const p = new URLSearchParams();
  if (ctx?.track) p.set('track', ctx.track);
  if (ctx?.plan) p.set('plan', ctx.plan);
  const q = p.toString();
  return useQuery({
    queryKey: ['evaluation-rubric', ctx],
    queryFn: () => get<RubricResponse>(`/evaluations/rubric${q ? `?${q}` : ''}`).then((r) => r.data),
    enabled: ctx !== undefined,
  });
}

export function useBulkEvaluate() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: { teacher: string; track?: string; plan?: string; date: string; records: BulkEvaluateRecord[] }) =>
      post<BulkEvaluateResponse>('/evaluations/bulk', body),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['evaluations'] });
      qc.invalidateQueries({ queryKey: ['attendance'] });
      qc.invalidateQueries({ queryKey: ['students'] });
    },
  });
}

/** «سجل تعديل الدرجات» — a saved day re-saved with different values AFTER the
 *  halqa's daily report for that day was sent (web parity). */
export type GradeChange = {
  _id: string;
  track: string;
  trackTitle: string;
  student: string;
  studentName: string;
  date: string;
  editedByName: string;
  editedByRole: string;
  changes: { label: string; from: string; to: string }[];
  createdAt: string;
  reportSentAt: string;
};

export function useGradeChanges(filters: { from?: string; to?: string; track?: string }) {
  const params = new URLSearchParams();
  for (const [k, v] of Object.entries(filters)) if (v) params.set(k, v);
  const qs = params.toString();
  return useQuery({
    queryKey: ['grade-changes', qs],
    queryFn: () =>
      get<{ success: boolean; data: GradeChange[] }>(`/evaluations/changes${qs ? `?${qs}` : ''}`).then((r) => r.data),
  });
}
