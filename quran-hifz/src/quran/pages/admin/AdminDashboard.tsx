import { usePortal } from "../../context/PortalContext";
import { useTopbar } from "../../context/useTopbar";
import { useAttendanceTrend, useDashboardAlerts, useStats } from "../../api/stats";
import { useKpis } from "../../api/kpis";
import { gregorianAr, hijriDate, todayKey, weekdayAr } from "../../lib/dailyReport";
import { toAr, pct } from "../../../lib/format";
import { NdSkeleton, NdSparkStat } from "@/redesign/components";
import { OverviewBento } from "./dashboard/OverviewBento";
import { FollowUpStudents } from "./dashboard/FollowUpStudents";
import { BottomRow } from "./dashboard/BottomRow";

function PageLoading() {
  return (
    <>
      <NdSkeleton className="h-14 w-full max-w-md" />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <NdSkeleton key={i} className="h-32 w-full rounded-2xl" />
        ))}
      </div>
      <NdSkeleton className="h-80 w-full rounded-2xl" />
    </>
  );
}

/**
 * Admin home — greeting, today's four numbers, the 30-day trend with today's
 * tasks and KPIs, students to follow up, then top halqas and per-masjid attendance.
 */
export function AdminDashboard() {
  const { showPage, genderScope, readOnly, user } = usePortal();
  const { data: stats, isLoading: statsLoading } = useStats(genderScope);
  const { data: kpis } = useKpis(genderScope);
  const { data: alerts } = useDashboardAlerts(genderScope);
  const { data: trend = [], isLoading: trendLoading } = useAttendanceTrend(genderScope, 30);

  useTopbar(
    "ti-layout-dashboard",
    "لوحة التحكم الرئيسية",
    <>
      {!readOnly && (
        <button className="topbar-btn btn-primary" onClick={() => showPage("register")}>
          <i className="ti ti-user-plus" /> طالب جديد
        </button>
      )}
    </>,
  );

  if (statsLoading) return <PageLoading />;

  // Today's attendance vs the previous day that had records.
  const today = todayKey();
  const last = trend.at(-1);
  const todayAtt = last?.date === today ? last : undefined;
  const prevAtt = todayAtt ? trend.at(-2) : last;
  const diff = todayAtt && prevAtt ? todayAtt.pct - prevAtt.pct : null;

  const missing = alerts?.reportMissing.length ?? 0;
  const edits = alerts?.gradeEdits ?? 0;
  const late = stats?.lateHomework ?? 0;
  const greeting = new Date().getHours() < 12 ? "صباح الخير" : "مساء الخير";

  return (
    <>
      <header className="flex flex-wrap items-end justify-between gap-x-6 gap-y-2">
        <div className="min-w-0">
          <h2 className="text-xl font-extrabold text-foreground sm:text-2xl">
            {greeting}
            {user?.name ? `، ${user.name}` : ""}
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            {weekdayAr(today)}، {gregorianAr(today)} · {toAr(hijriDate(today))} هـ
          </p>
        </div>
        <p className="flex flex-wrap gap-x-3 gap-y-1 text-xs font-bold text-muted-foreground tabular-nums">
          <span>{toAr(stats?.totalStudents ?? 0)} طالب</span>
          <span aria-hidden>·</span>
          <span>{toAr(stats?.totalTracks ?? 0)} حلقة نشطة</span>
          <span aria-hidden>·</span>
          <span>{toAr(stats?.totalTeachers ?? 0)} معلم</span>
        </p>
      </header>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <NdSparkStat
          label="حضور اليوم"
          icon="ti-calendar-check"
          value={todayAtt ? pct(todayAtt.pct) : "—"}
          delta={
            diff === null
              ? todayAtt
                ? "لا توجد مقارنة"
                : "لم يُسجَّل حضور اليوم بعد"
              : `${diff >= 0 ? "+" : "−"}${toAr(Math.abs(diff))}٪ عن آخر يوم`
          }
          up={diff === null || diff >= 0}
          data={trend.map((d) => d.pct)}
        />
        <NdSparkStat
          label="حلقات لم ترسل تقرير اليوم"
          icon="ti-report"
          value={toAr(missing)}
          delta={missing > 0 ? "بانتظار الإرسال" : "لا يوجد تأخير"}
          up={missing === 0}
          data={[]}
        />
        <NdSparkStat
          label="واجبات للمراجعة"
          icon="ti-microphone"
          value={toAr(stats?.pendingHomework ?? 0)}
          delta={late > 0 ? `${toAr(late)} متأخرة` : "لا توجد متأخرة"}
          up={late === 0}
          data={[]}
        />
        <NdSparkStat
          label="تعديلات بعد الإرسال"
          icon="ti-history"
          value={toAr(edits)}
          delta={edits > 0 ? "على درجات أو حضور اليوم" : "لا توجد تعديلات اليوم"}
          up={edits === 0}
          data={[]}
        />
      </div>

      <OverviewBento
        trend={trend}
        trendLoading={trendLoading}
        alerts={alerts}
        kpis={kpis}
        onOpen={showPage}
      />
      <FollowUpStudents alerts={alerts} onOpen={showPage} />
      <BottomRow genderScope={genderScope} />
    </>
  );
}
