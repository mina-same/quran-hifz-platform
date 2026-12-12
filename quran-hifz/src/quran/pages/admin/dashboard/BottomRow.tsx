import type { GenderScope } from "../../../lib/genderScope";
import { useRankings } from "../../../api/rankings";
import { useAttendanceByMasjid } from "../../../api/stats";
import { pct, toAr } from "../../../../lib/format";
import { NdCard, NdEmpty, NdLeaderboard, NdSkeleton, NdStackedStatus } from "@/redesign/components";

/** The dashboard's chosen period: `days` ending on `end`, shown as `label`. */
export type DashPeriod = { days: number; end: string; label: string };

/** This week's top halqas · attendance per masjid over the chosen period. */
export function BottomRow({ genderScope, period }: { genderScope: GenderScope; period: DashPeriod }) {
  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
      <TopHalqas genderScope={genderScope} />
      <MasjidAttendance genderScope={genderScope} period={period} />
    </div>
  );
}

function TopHalqas({ genderScope }: { genderScope: GenderScope }) {
  const { data: rankings } = useRankings("week", true, { withAll: true });
  const section =
    rankings?.sections[genderScope === "all" ? "all" : genderScope] ??
    Object.values(rankings?.sections ?? {})[0];
  const top = (section?.tracks ?? [])
    .filter((t) => t.ranked)
    .sort((a, b) => b.points - a.points)
    .slice(0, 5);
  const max = top[0]?.points || 1;

  return (
    <NdCard title="أفضل الحلقات هذا الأسبوع" icon="ti-trophy">
      {!rankings ? (
        <NdSkeleton className="h-56 w-full" />
      ) : (
        <NdLeaderboard
          emptyIcon="ti-trophy"
          emptyText="لا توجد بيانات هذا الأسبوع"
          rows={top.map((t) => ({
            id: t.id,
            name: t.title,
            subtitle: `${toAr(t.avg10)}/١٠ · حضور ${pct(t.attendancePct)}`,
            meter: Math.round((t.points / max) * 100),
            display: toAr(t.points),
          }))}
        />
      )}
    </NdCard>
  );
}

function MasjidAttendance({ genderScope, period }: { genderScope: GenderScope; period: DashPeriod }) {
  const { data, isLoading } = useAttendanceByMasjid(genderScope, period.days, period.end);
  const excused = (data ?? []).reduce((s, m) => s + m.excused, 0);

  return (
    <NdCard title={`الحضور حسب المسجد — ${period.label}`} icon="ti-building-mosque">
      {isLoading ? (
        <NdSkeleton className="h-64 w-full" />
      ) : !data?.length ? (
        <NdEmpty icon="ti-building-mosque">لا توجد سجلات حضور خلال الفترة</NdEmpty>
      ) : (
        <div className="flex flex-col gap-2">
          <NdStackedStatus
            xKey="name"
            data={data.map((m) => ({
              name: m.name,
              present: m.present,
              late: m.late,
              absent: m.absent,
            }))}
          />
          {excused > 0 && (
            <p className="text-center text-xs text-muted-foreground">
              مستأذن خلال الفترة (غير مشمول في الرسم): {toAr(excused)}
            </p>
          )}
        </div>
      )}
    </NdCard>
  );
}
