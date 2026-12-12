import { useInfiniteQuery, useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { get, post, put, del } from '@/lib/api';

export type Student = {
  _id: string;
  name: string;
  path: string;
  level?: number;
  /** Populated as `{title, daysPerWeek?, timeSlot?, masjid}` by the server —
   * `daysPerWeek`/`timeSlot` are present only from the single-student fetch,
   * not the list endpoint. No `teachers` field is ever populated here. */
  track:
    | { _id: string; title: string; daysPerWeek?: string; timeSlot?: string; masjid: { _id: string; name: string; location: string; gender: 'male' | 'female' } | string }
    | string;
  attendancePct: number;
  progressPct: number;
  progressPages: number;
  totalPages: number;
  /** Legacy fields — real guardian identity comes from parentName/parentEmail below. */
  guardian: string;
  guardianPhone: string;
  /** The student's own mobile (optional). */
  phone?: string;
  /** Saudi national ID — 10 digits, leading 1 (مواطن) or 2 (مقيم). */
  nationalId?: string;
  lastMemorization: string;
  status: 'active' | 'inactive' | 'new';
  homeworkStatus: 'submitted' | 'pending' | 'late';
  email: string | null;
  parentName: string | null;
  parentEmail: string | null;
};

export type StudentFilters = {
  track?: string;
  masjid?: string;
  status?: string;
  search?: string;
};

type ListResponse = { success: boolean; count: number; data: Student[] };
type SingleResponse = { success: boolean; data: Student };
type CreateResponse = { success: boolean; data: Student; credentials?: { email: string; password: string } };

function buildQuery(filters?: StudentFilters) {
  if (!filters) return '';
  const params = new URLSearchParams();
  if (filters.track) params.set('track', filters.track);
  if (filters.masjid) params.set('masjid', filters.masjid);
  if (filters.status) params.set('status', filters.status);
  if (filters.search) params.set('search', filters.search);
  const q = params.toString();
  return q ? `?${q}` : '';
}

export function useStudents(filters?: StudentFilters, opts?: { enabled?: boolean }) {
  return useQuery({
    queryKey: ['students', filters],
    queryFn: () => get<ListResponse>(`/students${buildQuery(filters)}`).then((r) => r.data),
    enabled: opts?.enabled,
  });
}

/** One page of the server-side student list (GET /students?page=…). */
export type StudentPage = {
  success: boolean;
  count: number;
  /** Rows matching search + filters, across all pages. */
  total: number;
  /** Rows in scope before search and filters. */
  all: number;
  page: number;
  pageSize: number;
  data: Student[];
  options: { masjids: [string, string][]; tracks: [string, string][]; statusCounts: Record<string, number> };
};

/**
 * Admin › الطلاب as an endless list: the server searches, filters and pages
 * (`q`, `scope`, `f.status`, …); the next page loads as you scroll.
 */
export function useStudentsInfinite(params: Record<string, string>, pageSize = 30) {
  return useInfiniteQuery({
    queryKey: ['students', 'infinite', params, pageSize],
    initialPageParam: 1,
    queryFn: ({ pageParam }) =>
      get<StudentPage>(`/students?${new URLSearchParams({ ...params, page: String(pageParam), pageSize: String(pageSize) }).toString()}`),
    getNextPageParam: (last) => (last.page * last.pageSize < last.total ? last.page + 1 : undefined),
    placeholderData: (prev) => prev, // keep the list on screen while a new search loads
  });
}

export function useStudent(id: string | undefined) {
  return useQuery({
    queryKey: ['students', id],
    queryFn: () => get<SingleResponse>(`/students/${id}`).then((r) => r.data),
    enabled: !!id,
  });
}

export function useCreateStudent() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: Record<string, unknown>) => post<CreateResponse>('/students', body),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['students'] }),
  });
}

export function useUpdateStudent() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, ...body }: { id: string } & Record<string, unknown>) =>
      put<SingleResponse>(`/students/${id}`, body),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['students'] }),
  });
}

export function useDeleteStudent() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => del(`/students/${id}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['students'] }),
  });
}

/** Same as useDeleteStudent, plus web's «حذف الطالب وولي أمره معاً» option (?withParent=true). */
export function useDeleteStudentWithParent() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, withParent }: { id: string; withParent?: boolean }) =>
      del(`/students/${id}${withParent ? '?withParent=true' : ''}`),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['students'] });
      qc.invalidateQueries({ queryKey: ['admin-parents'] });
    },
  });
}
