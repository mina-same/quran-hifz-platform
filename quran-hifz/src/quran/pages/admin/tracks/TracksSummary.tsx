import type { Track } from "../../../api/tracks";
import { NdStatsRow, type NdStat } from "@/redesign/components";

/* ── summary (over all loaded tracks in scope) ── */
export function TracksSummary({ tracks }: { tracks: Track[] }) {
  const fullCount = tracks.filter((t) => (t.studentCount ?? 0) >= t.maxStudents).length;
  const stats: NdStat[] = [
    { num: String(tracks.length), label: "إجمالي المسارات", icon: "ti-calendar-event" },
    {
      num: String(tracks.filter((t) => t.status === "active").length),
      label: "نشط",
      icon: "ti-player-play",
      variant: "success",
    },
    { num: String(fullCount), label: "مكتمل العدد", icon: "ti-users", variant: "danger" },
    {
      num: String(tracks.filter((t) => t.status === "ended").length),
      label: "منتهي",
      icon: "ti-flag",
      variant: "gold",
    },
  ];

  return <NdStatsRow items={stats} />;
}
