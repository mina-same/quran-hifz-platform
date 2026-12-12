import { useState } from "react";
import { cn } from "@/lib/utils";
import { usePortal } from "../../context/PortalContext";
import { useTopbar } from "../../context/useTopbar";
import { useAttendanceTrend, useDashboardAlerts, useStats } from "../../api/stats";
import { useKpis } from "../../api/kpis";
import { gregorianAr, hijriDate, shiftDay, todayKey, weekdayAr } from "../../lib/dailyReport";
import { toAr, pct } from "../../../lib/format";
import { NdInput, NdSegmented, NdSkeleton, NdSparkStat } from "@/redesign/components";
import { OverviewBento } from "./dashboard/OverviewBento";
import { FollowUpStudents } from "./dashboard/FollowUpStudents";
import { BottomRow, type DashPeriod } from "./dashboard/BottomRow";
import { WhatsNewTour } from "./dashboard/WhatsNewTour";
import { shouldShowWhatsNew } from "./dashboard/tour/seen";

/** Attendance period for the dashboard; «اليوم» by default. */
type Preset = "today" | "7" | "30" | "custom";
const PRESETS = [
  { value: "today", label: "اليوم", icon: "ti-calendar-event" },
  { value: "7", label: "٧ أيام", icon: "ti-calendar-week" },
  { value: "30", label: "٣٠ يوماً", icon: "ti-calendar-month" },
  { value: "custom", label: "مخصص", icon: "ti-calendar-search" },
];
/** The server serves at most 90 days. */
const MAX_DAYS = 90;
const dayDiff = (a: string, b: string) => Math.round((Date.parse(b) - Date.parse(a)) / 86_400_000);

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
  // «ما الجديد»: opens by itself once per user, and from the topbar button.
  const [tourOpen, setTourOpen] = useState(() => shouldShowWhatsNew(user?.id));
  // Bumped as the tour's curtain opens: the cards row remounts and rises in, one by one.
  const [reveal, setReveal] = useState(0);
  const today = todayKey();
  const [preset, setPreset] = useState<Preset>("today");
  const [from, setFrom] = useState(shiftDay(today, -6));
  const [to, setTo] = useState(today);
  const period: DashPeriod =
    preset === "custom"
      ? {
          end: to,
          days: Math.min(Math.max(dayDiff(from, to) + 1, 1), MAX_DAYS),
          label: from === to ? gregorianAr(to) : `${gregorianAr(from)} – ${gregorianAr(to)}`,
        }
      : preset === "today"
        ? { end: today, days: 1, label: "اليوم" }
        : { end: today, days: Number(preset), label: `آخر ${toAr(Number(preset))} ${preset === "7" ? "أيام" : "يوماً"}` };
  // The trend line always shows at least 30 days up to the period's end, for context.
  const trendDays = Math.max(period.days, 30);
  const { data: trend = [], isLoading: trendLoading } = useAttendanceTrend(genderScope, trendDays, period.end);

  useTopbar(
    "ti-layout-dashboard",
    "لوحة التحكم الرئيسية",
    <>
      <button className="topbar-btn btn-ghost" data-tour="whatsnew" onClick={() => setTourOpen(true)}>
        <i className="ti ti-sparkles" /> ما الجديد
      </button>
      {!readOnly && (
        <button className="topbar-btn btn-primary" onClick={() => showPage("register")}>
          <i className="ti ti-user-plus" /> طالب جديد
        </button>
      )}
    </>,
  );

  if (statsLoading) return <PageLoading />;

  // Attendance over the chosen period (weighted by records), and the same-length
  // window just before it when the trend covers it.
  const start = shiftDay(period.end, -(period.days - 1));
  const inPeriod = trend.filter((d) => d.date >= start && d.date <= period.end);
  const prevStart = shiftDay(start, -period.days);
  const before = trend.filter((d) => d.date >= prevStart && d.date < start);
  const avg = (days: typeof trend) => {
    const total = days.reduce((n, d) => n + d.total, 0);
    return total ? Math.round(days.reduce((n, d) => n + d.pct * d.total, 0) / total) : null;
  };
  const periodPct = avg(inPeriod);
  const prevPct = period.days <= trendDays - period.days ? avg(before) : null;
  const diff = periodPct !== null && prevPct !== null ? periodPct - prevPct : null;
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
        <div data-tour="period" className="flex max-w-full flex-col items-start gap-2 sm:items-end">
          <div className="max-w-full overflow-x-auto">
            <NdSegmented options={PRESETS} value={preset} onChange={(v) => setPreset(v as Preset)} />
          </div>
          {preset === "custom" && (
            <div className="flex flex-wrap items-center gap-2 text-[13px] font-bold text-muted-foreground">
              <label className="flex items-center gap-1.5">
                من
                <NdInput type="date" className="w-40" value={from} min={shiftDay(to, -(MAX_DAYS - 1))} max={to}
                  onChange={(e) => e.target.value && setFrom(e.target.value)} />
              </label>
              <label className="flex items-center gap-1.5">
                إلى
                <NdInput type="date" className="w-40" value={to} min={from} max={today}
                  onChange={(e) => e.target.value && setTo(e.target.value)} />
              </label>
            </div>
          )}
        </div>
      </header>

      <div
        key={reveal}
        data-tour="cards"
        className={cn(
          "grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4",
          reveal > 0 &&
            "[&>*]:animate-in [&>*]:fade-in [&>*]:slide-in-from-bottom-6 [&>*]:fill-mode-both [&>*]:duration-700 motion-reduce:[&>*]:animate-none [&>*:nth-child(2)]:[animation-delay:120ms] [&>*:nth-child(3)]:[animation-delay:240ms] [&>*:nth-child(4)]:[animation-delay:360ms]",
        )}
      >
        <NdSparkStat
          label="الطلاب"
          icon="ti-users"
          value={toAr(stats?.totalStudents ?? 0)}
          delta={`${toAr(stats?.activeStudents ?? 0)} نشط`}
          data={[]}
        />
        <NdSparkStat
          label="الحلقات النشطة"
          icon="ti-users-group"
          value={toAr(stats?.totalTracks ?? 0)}
          delta={`في ${toAr(stats?.totalMasajid ?? 0)} مسجد ودار`}
          data={[]}
        />
        <NdSparkStat
          label="المعلمون"
          icon="ti-school"
          value={toAr(stats?.totalTeachers ?? 0)}
          delta="معلم ومعلمة"
          data={[]}
        />
        <NdSparkStat
          label={`الحضور — ${period.label}`}
          icon="ti-calendar-check"
          value={periodPct !== null ? pct(periodPct) : "—"}
          delta={
            periodPct === null
              ? "لا توجد سجلات حضور في الفترة"
              : diff === null
                ? `${toAr(inPeriod.length)} يوم مسجَّل`
                : `${diff >= 0 ? "+" : "−"}${toAr(Math.abs(diff))}٪ عن الفترة السابقة`
          }
          up={diff === null ? undefined : diff >= 0}
          data={inPeriod.length > 1 ? inPeriod.map((d) => d.pct) : []}
        />
      </div>

      <OverviewBento
        trend={trend}
        trendLoading={trendLoading}
        trendLabel={
          trendDays === period.days
            ? period.label
            : period.end === today
              ? `آخر ${toAr(trendDays)} يوماً`
              : `${toAr(trendDays)} يوماً حتى ${gregorianAr(period.end)}`
        }
        alerts={alerts}
        homework={{ pending: stats?.pendingHomework ?? 0, late }}
        kpis={kpis}
        onOpen={showPage}
      />
      <FollowUpStudents alerts={alerts} onOpen={showPage} />
      <BottomRow genderScope={genderScope} period={period} />
      {user && (
        <WhatsNewTour
          userId={user.id}
          readOnly={readOnly}
          open={tourOpen}
          onOpenChange={setTourOpen}
          onReveal={() => setReveal((n) => n + 1)}
        />
      )}
    </>
  );
}
