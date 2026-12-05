import { useQuery, useQueries, useMutation, useQueryClient } from '@tanstack/react-query';
import { get, post, put, del } from '@/lib/api';
import { isReversedRange, type RangePoint, type ScheduleEntry } from '@/lib/quranRange';

export type PlanType = 'حفظ' | 'مراجعة' | 'ختمة';

/** One line of a plan's daily grading rubric — what is graded, out of how many. */
export type GradeCriterion = { key: string; label: string; max: number; auto: boolean };
export type PointRule = { label: string; amount: number; kind: 'خصم' | 'زيادة' };
export type PlanTeacher = { _id: string; name: string };
export type PlanStudent = { _id: string; name: string };
export type PlanTrack = { _id: string; title: string };
export type TodayAssignment = { surahStart: number; ayahStart: number; surahEnd: number; ayahEnd: number; pageStart: number; pageEnd: number };
export type PlanProgress = { completed: number; total: number; percent: number };
export type JuzProgress = { completed: number; total: number };
export type PageRange = { pageStart: number; pageEnd: number; pageCount: number };
/** Today's ward on an open-ward plan: due, but with no fixed slice. */
export type OpenAssignment = { type: PlanType; open: true };
export type PlanAssignment = (TodayAssignment & { type: PlanType; open?: undefined }) | OpenAssignment;

/** One type's track inside a plan: its own weekdays, its own stretch of the
 * mushaf, and its own schedule. `occurrenceIndex` inside `schedule` is 1-based
 * WITHIN this segment, so a day is addressed by (type, occurrenceIndex). */
export type PlanSegment = {
  type: PlanType;
  days: string[];
  /** null on an open-ward plan. */
  rangeStart: RangePoint | null;
  rangeEnd: RangePoint | null;
  todayAssignment: PlanAssignment | null;
  progress: PlanProgress | null;
  juzProgress: JuzProgress | null;
  pageRange: PageRange | null;
  schedule: (ScheduleEntry & { type: PlanType })[];
  scheduleIsPersisted: boolean;
};

export type QuranPlan = {
  _id: string;
  name: string;
  description?: string;

  /** One track per type — the real scheduling data. Always present: the server
   * migrates a legacy single-type plan into a one-element array on read. */
  segments: PlanSegment[];
  /** No fixed range: the teacher records what was memorized each day
   * (useOpenWardEntries below). Immutable after creation. */
  openWard: boolean;
  /** Every type in the plan, in segment order. */
  types: PlanType[];
  /** Rollup — the type due today, else the first segment's. Kept so screens
   * that only render a badge need no change. */
  type: PlanType;
  teacher: PlanTeacher | string;

  targetType: 'track' | 'students';
  track?: PlanTrack | string;
  students?: (PlanStudent | string)[];

  /** Rollup — every segment's days merged. Scheduling reads `segments`. */
  days: string[];
  /** Calendar days (YYYY-MM-DD) the plan pauses on — see quranRange. */
  holidays: string[];
  startDate: string;

  pointsEnabled: boolean;
  pointRules: PointRule[];
  /** Per-plan daily grading split; defaults server-side. */
  gradeRubric: GradeCriterion[];

  endType: 'activeDays' | 'date';
  activeDaysCount?: number;
  endDate?: string;

  status: 'نشطة' | 'متوقفة' | 'منتهية';

  /* ── rollups across every segment ──────────────────────────────────────
   * A date can now belong to more than one segment (حفظ + مراجعة sharing a
   * weekday), so use the plural `todayAssignments` — it holds every type due
   * today. `todayAssignment` is a deprecated first-match fallback (the first
   * entry of `todayAssignments`, or null), kept only for callers that still
   * assume a single value. `schedule` is every segment's days merged and
   * date-sorted, each entry carrying its own `type`. */
  todayAssignment: PlanAssignment | null;
  todayAssignments: PlanAssignment[];
  progress: PlanProgress | null;
  juzProgress: JuzProgress | null;
  pageRange: PageRange | null;
  schedule: (ScheduleEntry & { type: PlanType })[];
  scheduleIsPersisted: boolean;
};

/** The segment carrying a given type — or the plan's only segment when the
 * type is omitted and there is just one. Returns undefined when ambiguous. */
export function planSegment(plan: QuranPlan | undefined, type?: PlanType): PlanSegment | undefined {
  if (!plan) return undefined;
  if (type) return plan.segments?.find((s) => s.type === type);
  return plan.segments?.length === 1 ? plan.segments[0] : undefined;
}

/** Whether a segment's range runs backward through the mushaf (from the end
 * toward Al-Fatiha). Direction is per segment: مراجعة may run forward while
 * حفظ runs backward, so this must never be read off the plan as a whole. */
export function segmentReversed(plan: QuranPlan | undefined, type?: PlanType): boolean {
  const seg = planSegment(plan, type);
  return seg?.rangeStart && seg.rangeEnd ? isReversedRange(seg.rangeStart, seg.rangeEnd) : false;
}

export function isOpenPlan(plan?: QuranPlan | null): boolean {
  return Boolean(plan?.openWard);
}

/** Narrows a today-assignment to a real slice (false for an open-ward day). */
export function isSlice(a: PlanAssignment | null | undefined): a is TodayAssignment & { type: PlanType; open?: undefined } {
  return Boolean(a) && !(a as PlanAssignment).open;
}

type ListResponse = { success: boolean; count: number; data: QuranPlan[] };
type SingleResponse = { success: boolean; data: QuranPlan };

export function useQuranPlans(
  filters?: { teacher?: string; track?: string; student?: string },
  opts?: { enabled?: boolean },
) {
  const params = new URLSearchParams();
  if (filters?.teacher) params.set('teacher', filters.teacher);
  if (filters?.track) params.set('track', filters.track);
  if (filters?.student) params.set('student', filters.student);
  const qs = params.toString() ? `?${params.toString()}` : '';
  return useQuery({
    queryKey: ['quran-plans', filters?.teacher ?? '', filters?.track ?? '', filters?.student ?? ''],
    queryFn: () => get<ListResponse>(`/quran-plans${qs}`).then((r) => r.data),
    enabled: opts?.enabled,
  });
}

export function useQuranPlan(id?: string) {
  return useQuery({
    queryKey: ['quran-plans', id],
    queryFn: () => get<SingleResponse>(`/quran-plans/${id}`).then((r) => r.data),
    enabled: Boolean(id),
  });
}

export function useCreateQuranPlan() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: Record<string, unknown>) => post<SingleResponse>('/quran-plans', body),
    // useRubric() (lib/queries/evaluations.ts) is keyed under
    // 'evaluation-rubric', a separate query from 'quran-plans' — a new plan
    // can change which plan resolveRubric() resolves to for its context.
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['quran-plans'] });
      qc.invalidateQueries({ queryKey: ['evaluation-rubric'] });
    },
  });
}

export function useUpdateQuranPlan() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, ...body }: { id: string } & Record<string, unknown>) =>
      put<SingleResponse>(`/quran-plans/${id}`, body),
    // Editing gradeRubric (or the track/status, which changes what
    // resolveRubric() picks) must invalidate 'evaluation-rubric' too, or the
    // grading screen keeps the stale rubric until the app is fully reloaded.
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['quran-plans'] });
      qc.invalidateQueries({ queryKey: ['evaluation-rubric'] });
    },
  });
}

/** Freezes the plan's live-computed schedule into the DB — after this, `schedule`
 * comes from the persisted record instead of being recomputed on every fetch. */
export function useGenerateSchedule() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => post<SingleResponse>(`/quran-plans/${id}/schedule/generate`, {}),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['quran-plans'] }),
  });
}

export function useUpdateScheduleEntry() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, occurrenceIndex, ...body }: {
      id: string; occurrenceIndex: number;
      surahStart: number; ayahStart: number; surahEnd: number; ayahEnd: number;
      pageStart?: number; pageEnd?: number; juz?: number;
    }) => put<SingleResponse>(`/quran-plans/${id}/schedule/${occurrenceIndex}`, body),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['quran-plans'] }),
  });
}

export function useDeleteQuranPlan() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => del(`/quran-plans/${id}`),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['quran-plans'] });
      qc.invalidateQueries({ queryKey: ['evaluation-rubric'] });
    },
  });
}

// ── Per-student individual plan overlay ──

export type StudentOccurrenceStatus = 'pending' | 'done' | 'partial' | 'absent';

export type StudentOccurrence = ScheduleEntry & {
  /** Which segment this day belongs to — `occurrenceIndex` restarts at 1 in
   * each, so a day is addressed by (type, occurrenceIndex). */
  type: PlanType;
  baseSurahStart: number; baseAyahStart: number;
  baseSurahEnd: number; baseAyahEnd: number;
  basePageStart: number; basePageEnd: number; baseJuz: number;
  status: StudentOccurrenceStatus;
  completedThroughSurah?: number;
  completedThroughAyah?: number;
  manualOverride: boolean;
  carryOverNote?: string;
  /** This day has no ward left: the student ran far enough ahead that the
   * plan's content ran out before its days did. */
  noWard?: boolean;
};

export type StudentPlanProgressResponse = {
  effectiveSchedule: StudentOccurrence[];
  progressIsPersisted: boolean;
  overflowPages: number;
};

type ProgressSingleResponse = { success: boolean; data: StudentPlanProgressResponse };

function progressKey(planId?: string, studentId?: string) {
  return ['student-plan-progress', planId ?? '', studentId ?? ''];
}

export function useStudentPlanProgress(planId?: string, studentId?: string) {
  return useQuery({
    queryKey: progressKey(planId, studentId),
    queryFn: () => get<ProgressSingleResponse>(`/quran-plans/${planId}/students/${studentId}/progress`).then((r) => r.data),
    enabled: Boolean(planId && studentId),
  });
}

/** Fetches every listed student's own effective schedule in one call (useQueries,
 * not a loop of useStudentPlanProgress, to respect the rules of hooks for a
 * dynamic-length list) — mirrors the web's per-student expandable roster rows. */
export function useStudentPlanProgressList(planId: string | undefined, studentIds: string[]) {
  const results = useQueries({
    queries: studentIds.map((studentId) => ({
      queryKey: progressKey(planId, studentId),
      queryFn: () => get<ProgressSingleResponse>(`/quran-plans/${planId}/students/${studentId}/progress`).then((r) => r.data),
      enabled: Boolean(planId && studentId),
    })),
  });
  const byStudentId: Record<string, StudentPlanProgressResponse | undefined> = {};
  studentIds.forEach((id, i) => { byStudentId[id] = results[i]?.data; });
  return byStudentId;
}

export function useRecordStudentOccurrence() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ planId, studentId, ...body }: {
      planId: string; studentId: string;
      /** Required when the plan has more than one type — occurrenceIndex alone
       * no longer identifies a day. */
      type?: PlanType;
      occurrenceIndex: number; status: 'done' | 'partial' | 'absent';
      completedThroughSurah?: number; completedThroughAyah?: number;
    }) => post<ProgressSingleResponse>(`/quran-plans/${planId}/students/${studentId}/progress/record`, body),
    onSuccess: (_data, vars) => qc.invalidateQueries({ queryKey: progressKey(vars.planId, vars.studentId) }),
  });
}

export function useUpdateStudentScheduleEntry() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ planId, studentId, occurrenceIndex, ...body }: {
      planId: string; studentId: string; occurrenceIndex: number;
      type?: PlanType;
      surahStart: number; ayahStart: number; surahEnd: number; ayahEnd: number;
      pageStart?: number; pageEnd?: number; juz?: number;
    }) => put<ProgressSingleResponse>(`/quran-plans/${planId}/students/${studentId}/schedule/${occurrenceIndex}`, body),
    onSuccess: (_data, vars) => qc.invalidateQueries({ queryKey: progressKey(vars.planId, vars.studentId) }),
  });
}

/** Deliberately creates a student's individual plan overlay right now — idempotent
 * with no range. Passing rangeStart/rangeEnd gives the student a custom range
 * (may be reverse-direction), (re)computing and overwriting their schedule. */
export function useInitStudentPlanProgress() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ planId, studentId, type, rangeStart, rangeEnd }: {
      planId: string; studentId: string;
      /** Which type the custom range applies to — required when the plan has
       * more than one, since each covers its own stretch of the mushaf. */
      type?: PlanType;
      rangeStart?: RangePoint; rangeEnd?: RangePoint;
    }) =>
      post<ProgressSingleResponse>(
        `/quran-plans/${planId}/students/${studentId}/progress/init`,
        rangeStart && rangeEnd ? { type, rangeStart, rangeEnd } : {},
      ),
    onSuccess: (_data, vars) => qc.invalidateQueries({ queryKey: progressKey(vars.planId, vars.studentId) }),
  });
}

/** On-demand re-run of the redistribution algorithm — for fixing drift after
 * several missed days, or after a manual edit changed totals. */
export function useReflowStudentPlan() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ planId, studentId }: { planId: string; studentId: string }) =>
      post<ProgressSingleResponse>(`/quran-plans/${planId}/students/${studentId}/progress/reflow`, {}),
    onSuccess: (_data, vars) => qc.invalidateQueries({ queryKey: progressKey(vars.planId, vars.studentId) }),
  });
}

/* ── Open-ward plans (QuranPlan.openWard) ──────────────────────────────── */

/** What a student actually memorized on one day of an open-ward plan.
 * `status: 'none'` is the teacher's explicit «لم يُسمِّع اليوم»; no entry at
 * all means the day wasn't recorded. */
export type OpenWardStatus = 'recorded' | 'none';
export type OpenWardType = Exclude<PlanType, 'ختمة'>;
export type OpenWardEntry = {
  _id: string;
  plan: string;
  /** null when the student was deleted after the entry was saved. */
  student: { _id: string; name: string } | string | null;
  type: OpenWardType;
  /** Calendar day YYYY-MM-DD. */
  date: string;
  status: OpenWardStatus;
  from?: RangePoint;
  to?: RangePoint;
  /** The student's direction as of this day, when known. */
  direction?: 'forward' | 'reverse';
  pageStart?: number;
  pageEnd?: number;
  pages?: number;
  ayahs?: number;
  createdAt: string;
  updatedAt: string;
};

type OpenWardListResponse = { success: boolean; count: number; data: OpenWardEntry[] };
type OpenWardUpsertResponse = { success: boolean; data: OpenWardEntry; overlapWarning: boolean };
type OpenWardFilters = { student?: string; from?: string; to?: string };

/** The entry's student id — '' for a deleted student (`student: null`). */
export function entryStudentId(e: OpenWardEntry): string {
  if (!e.student) return '';
  return typeof e.student === 'string' ? e.student : e.student._id;
}

/** Query options for one plan's entries — shared by useOpenWardEntries and
 * callers that fetch several plans at once via useQueries. */
export function openWardQueryOptions(planId?: string, filters?: OpenWardFilters) {
  const params = new URLSearchParams();
  if (filters?.student) params.set('student', filters.student);
  if (filters?.from) params.set('from', filters.from);
  if (filters?.to) params.set('to', filters.to);
  const qs = params.toString() ? `?${params.toString()}` : '';
  return {
    queryKey: ['open-ward', planId ?? '', filters?.student ?? '', filters?.from ?? '', filters?.to ?? ''],
    queryFn: () => get<OpenWardListResponse>(`/quran-plans/${planId}/open-ward${qs}`).then((r) => r.data),
    enabled: Boolean(planId),
  };
}

/** Sorted newest first (server-side). */
export function useOpenWardEntries(planId?: string, filters?: OpenWardFilters) {
  return useQuery(openWardQueryOptions(planId, filters));
}

export function useUpsertOpenWard() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ planId, studentId, ...body }: {
      planId: string; studentId: string; type: OpenWardType; date: string;
      status: OpenWardStatus; from?: RangePoint; to?: RangePoint; direction?: 'forward' | 'reverse';
    }) => put<OpenWardUpsertResponse>(`/quran-plans/${planId}/students/${studentId}/open-ward`, body),
    onSuccess: (_d, v) => qc.invalidateQueries({ queryKey: ['open-ward', v.planId] }),
  });
}

export function useDeleteOpenWard() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ planId, studentId, type, date }: { planId: string; studentId: string; type: OpenWardType; date: string }) =>
      del(`/quran-plans/${planId}/students/${studentId}/open-ward?type=${encodeURIComponent(type)}&date=${date}`),
    onSuccess: (_d, v) => qc.invalidateQueries({ queryKey: ['open-ward', v.planId] }),
  });
}
