import type { DashboardAlerts, AttendanceDay } from "../../../api/stats";
import type { Kpi } from "../../../api/kpis";
import { AR_LOCALE, toAr } from "../../../../lib/format";
import {
  NdAreaTrend,
  NdBadge,
  NdBentoGrid,
  NdBentoTile,
  NdEmpty,
  NdGoalRing,
  NdSkeleton,
  Ti,
} from "@/redesign/components";

/** 30-day trend (2×2) · today's tasks · KPI goal ring. */
export function OverviewBento({
  trend,
  trendLoading,
  alerts,
  kpis,
  onOpen,
}: {
  trend: AttendanceDay[];
  trendLoading: boolean;
  alerts?: DashboardAlerts;
  kpis?: Kpi[];
  onOpen: (page: string) => void;
}) {
  const trendData = trend.map((d) => ({
    day: new Date(d.date).toLocaleDateString(AR_LOCALE, {
      day: "numeric",
      month: "short",
      timeZone: "UTC",
    }),
    pct: d.pct,
  }));

  return (
    <NdBentoGrid>
      <NdBentoTile span="2" tall label="الحضور آخر ٣٠ يوماً" icon="ti-chart-area-line">
        {trendLoading ? (
          <NdSkeleton className="h-60 w-full" />
        ) : trendData.length < 2 ? (
          <NdEmpty icon="ti-chart-area-line">لا توجد بيانات حضور كافية</NdEmpty>
        ) : (
          <NdAreaTrend
            data={trendData}
            xKey="day"
            yKey="pct"
            label="نسبة الحضور"
            unit="٪"
            domain={[0, 100]}
            height={260}
          />
        )}
      </NdBentoTile>

      <NdBentoTile tall label="مهام اليوم" icon="ti-checklist">
        <TaskList alerts={alerts} onOpen={onOpen} />
      </NdBentoTile>

      <NdBentoTile tall label="مؤشرات الأداء — هذا الشهر" icon="ti-target">
        <KpiRing kpis={kpis} onOpen={() => onOpen("kpis")} />
      </NdBentoTile>
    </NdBentoGrid>
  );
}

function TaskList({
  alerts,
  onOpen,
}: {
  alerts?: DashboardAlerts;
  onOpen: (page: string) => void;
}) {
  if (!alerts) {
    return (
      <div className="flex flex-col gap-2">
        <NdSkeleton className="h-11 w-full" />
        <NdSkeleton className="h-11 w-full" />
        <NdSkeleton className="h-11 w-full" />
      </div>
    );
  }
  const tasks = [
    {
      page: "dailyreports",
      icon: "ti-report",
      label: "حلقات لم ترسل تقرير اليوم",
      count: alerts.reportMissing.length,
      tone: "danger" as const,
    },
    {
      page: "gradechanges",
      icon: "ti-history",
      label: "تعديلات بعد إرسال التقرير",
      count: alerts.gradeEdits,
      tone: "info" as const,
    },
    {
      page: "tracks",
      icon: "ti-users-group",
      label: "حلقات قاربت طاقتها الاستيعابية",
      count: alerts.nearCapacity.length,
      tone: "warning" as const,
    },
  ].filter((t) => t.count > 0);

  if (tasks.length === 0)
    return <NdEmpty icon="ti-circle-check">لا توجد مهام — كل شيء على ما يرام</NdEmpty>;

  return (
    <ul className="-mx-2 flex flex-col">
      {tasks.map((t) => (
        <li key={t.page}>
          <button
            type="button"
            onClick={() => onOpen(t.page)}
            className="flex min-h-12 w-full items-center gap-3 rounded-xl px-2 text-start text-sm font-bold transition-colors hover:bg-surface-2"
          >
            <Ti name={t.icon} className="shrink-0 text-lg text-gold-ink" />
            <span className="min-w-0 flex-1">{t.label}</span>
            <NdBadge tone={t.tone} dot={false}>
              {toAr(t.count)}
            </NdBadge>
            <Ti name="ti-chevron-left" className="shrink-0 text-muted-foreground" />
          </button>
        </li>
      ))}
    </ul>
  );
}

function KpiRing({ kpis, onOpen }: { kpis?: Kpi[]; onOpen: () => void }) {
  if (!kpis) return <NdSkeleton className="mx-auto size-40 rounded-full" />;
  if (kpis.length === 0) return <NdEmpty icon="ti-target">لا توجد مؤشرات</NdEmpty>;
  const count = (s: string) => kpis.filter((k) => k.status === s).length;
  return (
    <div className="flex flex-1 flex-col items-center justify-between gap-3">
      <NdGoalRing
        value={count("achieved")}
        target={kpis.length}
        label="مؤشر"
        sub="مؤشر محقق"
        size={160}
      />
      <p className="text-center text-xs font-bold text-muted-foreground">
        {toAr(count("near"))} قريب · {toAr(count("below"))} دون الهدف
      </p>
      <button
        type="button"
        onClick={onOpen}
        className="flex min-h-11 items-center gap-1.5 px-3 text-sm font-bold text-brand hover:underline"
      >
        عرض المؤشرات
        <Ti name="ti-chevron-left" />
      </button>
    </div>
  );
}
