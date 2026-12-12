import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { get, post, put, del } from "../../lib/api";

/** sessionStorage key used to hand off "open this student's profile" from a
 * students list to StudentProfile — same no-router-params pattern as
 * TRACK_DETAIL_ID_KEY in api/tracks.ts. */
export const STUDENT_PROFILE_ID_KEY = "qh_student_profile_id";

export type Student = {
  _id: string;
  name: string;
  path: string;
  level?: number;
  track: {
    _id: string;
    title: string;
    daysPerWeek?: string;
    timeSlot?: string;
    masjid?: { _id: string; name: string; location?: string; gender: "male" | "female" } | string;
  } | string;
  attendancePct: number;
  progressPct: number;
  progressPages: number;
  totalPages: number;
  guardian: string;
  guardianPhone: string;
  /** The student's own mobile (optional). */
  phone?: string;
  /** Saudi national ID — 10 digits, leading 1 (مواطن) or 2 (مقيم). */
  nationalId?: string;
  lastMemorization: string;
  status: "active" | "inactive" | "new";
  homeworkStatus: "submitted" | "pending" | "late";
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
  if (!filters) return "";
  const params = new URLSearchParams();
  if (filters.track) params.set("track", filters.track);
  if (filters.masjid) params.set("masjid", filters.masjid);
  if (filters.status) params.set("status", filters.status);
  if (filters.search) params.set("search", filters.search);
  const q = params.toString();
  return q ? `?${q}` : "";
}

export function useStudents(filters?: StudentFilters, opts?: { enabled?: boolean }) {
  return useQuery({
    queryKey: ["students", filters],
    queryFn: () => get<ListResponse>(`/students${buildQuery(filters)}`).then((r) => r.data),
    enabled: opts?.enabled,
  });
}

/** One page of the server-side Admin → Students table (GET /students?page=…). */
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
  /** Filter options built from every row in scope: [id, name] pairs. */
  options: { masjids: [string, string][]; tracks: [string, string][] };
};

/** `params` comes from useServerTableControls().params, plus `scope` (the portal gender scope). */
export function useStudentsPage(params: Record<string, string>) {
  return useQuery({
    queryKey: ["students", "page", params],
    queryFn: () => get<StudentPage>(`/students?${new URLSearchParams(params).toString()}`),
    placeholderData: (prev) => prev, // keep the current page on screen while the next loads
  });
}

export function useStudent(id: string | undefined) {
  return useQuery({
    queryKey: ["students", id],
    queryFn: () => get<SingleResponse>(`/students/${id}`).then((r) => r.data),
    enabled: !!id,
  });
}

/** One move between tracks (مسارات), newest first. */
export type StudentTransfer = {
  _id: string;
  fromTrack: { _id: string; title: string } | null;
  toTrack: { _id: string; title: string } | null;
  /** true = the student's points came along; false = started from zero. */
  carryScores: boolean;
  byName?: string;
  createdAt: string;
};

export function useStudentTransfers(id: string | undefined) {
  return useQuery({
    queryKey: ["students", id, "transfers"],
    queryFn: () => get<{ data: StudentTransfer[] }>(`/students/${id}/transfers`).then((r) => r.data),
    enabled: !!id,
  });
}

export function useCreateStudent() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: Record<string, unknown>) => post<CreateResponse>("/students", body),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["students"] }),
  });
}

export function useUpdateStudent() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, ...body }: { id: string } & Record<string, unknown>) =>
      put<SingleResponse>(`/students/${id}`, body),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["students"] }),
  });
}

export function useDeleteStudent() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, withParent }: { id: string; withParent?: boolean }) =>
      del(`/students/${id}${withParent ? "?withParent=true" : ""}`),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["students"] });
      qc.invalidateQueries({ queryKey: ["admin-parents"] });
    },
  });
}
