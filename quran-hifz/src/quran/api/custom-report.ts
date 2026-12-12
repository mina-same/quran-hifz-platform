import { useQuery } from "@tanstack/react-query";
import { get } from "../../lib/api";

export type ReportStudent = {
  id: string;
  name: string;
  nationalId: string;
  trackId: string;
  track: string;
  masjid: string;
  gender: "male" | "female" | null;
  presentDays: number;
  absentDays: number;
  attendancePct: number | null;
  avg10: number | null;
  strugglingMarks: number;
};

export type ReportTeacher = {
  id: string;
  name: string;
  phone: string;
  tracks: string[];
  masajid: string[];
  students: number;
};

export type CustomReport = { from: string; to: string; students: ReportStudent[]; teachers: ReportTeacher[] };

export type CustomReportFilters = { gender: string; masjids: string[]; tracks: string[]; from: string; to: string };

/** Rows for the «تقرير مخصّص» builder (admin / supervisor). */
export function useCustomReport(f: CustomReportFilters) {
  const params = new URLSearchParams({ from: f.from, to: f.to });
  if (f.gender) params.set("gender", f.gender);
  if (f.masjids.length) params.set("masjid", f.masjids.join(","));
  if (f.tracks.length) params.set("track", f.tracks.join(","));
  return useQuery({
    queryKey: ["custom-report", params.toString()],
    queryFn: () => get<{ success: boolean; data: CustomReport }>(`/admin/custom-report?${params}`).then((r) => r.data),
  });
}
