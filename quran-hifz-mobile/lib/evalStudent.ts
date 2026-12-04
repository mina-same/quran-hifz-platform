import type { EvaluationRecord } from './queries/evaluations';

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
