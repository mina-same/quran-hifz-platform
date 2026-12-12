import { useQuery } from "@tanstack/react-query";
import { get } from "../../lib/api";
import type { GenderScope } from "../lib/genderScope";
import { todayKey } from "../lib/dailyReport";

export type DashboardStats = {
  totalStudents: number;
  activeStudents: number;
  totalTeachers: number;
  totalTracks: number;
  totalMasajid: number;
  pendingHomework: number;
  lateHomework: number;
  avgAttendancePct: number;
  avgProgressPct: number;
};

type StatsResponse = { success: boolean; data: DashboardStats };

export function useStats(gender?: GenderScope) {
  const q = gender && gender !== "all" ? `?gender=${gender}` : "";
  return useQuery({
    queryKey: ["stats", gender ?? "all"],
    queryFn: () => get<StatsResponse>(`/stats/dashboard${q}`).then((r) => r.data),
  });
}

export type DashboardAlerts = {
  absent: {
    name: string;
    pct: number;
    /** Added with the dashboard redesign; optional so an older server still works. */
    id?: string;
    absent?: number;
    total?: number;
    trackId?: string;
    trackTitle?: string;
  }[];
  nearCapacity: { title: string; pct: number }[];
  excellent: string[];
  reportMissing: string[];
  /** Grades/attendance changed after being saved, today. */
  gradeEdits: number;
};

/** «آخر التنبيهات» — computed server-side from real records. */
export function useDashboardAlerts(gender?: GenderScope) {
  const params = new URLSearchParams({ today: todayKey() });
  if (gender && gender !== "all") params.set("gender", gender);
  return useQuery({
    queryKey: ["stats-alerts", gender ?? "all", params.get("today")],
    queryFn: () =>
      get<{ success: boolean; data: DashboardAlerts }>(`/stats/alerts?${params}`).then(
        (r) => r.data,
      ),
  });
}

export type AttendanceDay = { date: string; pct: number; total: number };

/** Daily attendance % for the last `days` days, oldest first (days with no records omitted). */
export function useAttendanceTrend(gender?: GenderScope, days = 30, end = todayKey()) {
  const params = new URLSearchParams({ today: end, days: String(days) });
  if (gender && gender !== "all") params.set("gender", gender);
  return useQuery({
    queryKey: ["stats-attendance-trend", gender ?? "all", params.get("today"), days],
    queryFn: () =>
      get<{ success: boolean; data: AttendanceDay[] }>(`/stats/attendance-trend?${params}`).then(
        (r) => r.data,
      ),
  });
}

export type MasjidAttendance = {
  masjidId: string;
  name: string;
  present: number;
  absent: number;
  excused: number;
  late: number;
};

/** Attendance counts per masjid over the last `days` days, sorted by masjid name. */
export function useAttendanceByMasjid(gender?: GenderScope, days = 30, end = todayKey()) {
  const params = new URLSearchParams({ today: end, days: String(days) });
  if (gender && gender !== "all") params.set("gender", gender);
  return useQuery({
    queryKey: ["stats-attendance-by-masjid", gender ?? "all", params.get("today"), days],
    queryFn: () =>
      get<{ success: boolean; data: MasjidAttendance[] }>(
        `/stats/attendance-by-masjid?${params}`,
      ).then((r) => r.data),
  });
}
