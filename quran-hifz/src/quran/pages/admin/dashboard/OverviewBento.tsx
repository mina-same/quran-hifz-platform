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

/** Daily trend (2×2) · today's tasks · KPI goal ring. */
export function OverviewBento({
  trend,
  trendLoading,
  trendLabel,
  alerts,
  homework,
  kpis,
  onOpen,
}: {
  trend: AttendanceDay[];
  trendLoading: boolean;
  /** e.g. «آخر ٣٠ يوماً» — the window the trend line covers. */
  trendLabel: string;
  alerts?: DashboardAlerts;
  /** Homework waiting for review, and how many of them are late. */
  homework?: { pending: number; late: number };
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
      <NdBentoTile span="2" tall label={`الحضور اليومي — ${trendLabel}`} icon="ti-chart-area-line">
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

      <NdBentoTile tall tour="tasks" label="مهام اليوم" icon="ti-checklist">
        <TaskList alerts={alerts} homework={homework} onOpen={onOpen} />
      </NdBentoTile>

      <NdBentoTile tall label="مؤشرات الأداء — هذا الشهر" icon="ti-target">
        <KpiRing kpis={kpis} onOpen={() => onOpen("kpis")} />
      </NdBentoTile>
    </NdBentoGrid>
  );
}

function TaskList({
  alerts,
  homework,
  onOpen,
}: {
  alerts?: DashboardAlerts;
  homework?: { pending: number; late: number };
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
  const tasks: { page?: string; icon: string; label: string; count: number; tone: "danger" | "info" | "warning" }[] = [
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
    {
      // No admin homework page: shown as information only.
      icon: "ti-microphone",
      label: homework?.late ? `واجبات للمراجعة (${toAr(homework.late)} متأخرة)` : "واجبات للمراجعة",
      count: homework?.pending ?? 0,
      tone: homework?.late ? ("danger" as const) : ("info" as const),
    },
  ].filter((t) => t.count > 0);

  if (tasks.length === 0)
    return <NdEmpty icon="ti-circle-check">لا توجد مهام — كل شيء على ما يرام</NdEmpty>;

  return (
    <ul className="-mx-2 flex flex-col">
      {tasks.map((t) => {
        const body = (
          <>
            <Ti name={t.icon} className="shrink-0 text-lg text-gold-ink" />
            <span className="min-w-0 flex-1">{t.label}</span>
            <NdBadge tone={t.tone} dot={false}>
              {toAr(t.count)}
            </NdBadge>
          </>
        );
        const page = t.page;
        return (
          <li key={t.label}>
            {page ? (
              <button
                type="button"
                onClick={() => onOpen(page)}
                className="flex min-h-12 w-full items-center gap-3 rounded-xl px-2 text-start text-sm font-bold transition-colors hover:bg-surface-2"
              >
                {body}
                <Ti name="ti-chevron-left" className="shrink-0 text-muted-foreground" />
              </button>
            ) : (
              <div className="flex min-h-12 w-full items-center gap-3 px-2 text-sm font-bold">{body}</div>
            )}
          </li>
        );
      })}
    </ul>
  );
}

function KpiRing({ kpis, onOpen }: { kpis?: Kpi[]; onOpen: () => void }) {
  if (!kpis) return <NdSkeleton className="mx-auto size-40 rounded-full" />;
  if (kpis.length === 0) return <NdEmpty icon="ti-target">لا توجد مؤشرات</NdEmpty>;
  const count = (s: string) => kpis.filter((k) => k.status === s).length;
  const scored = kpis.length - count("info");
  return (
    <div className="flex flex-1 flex-col items-center justify-between gap-3">
      <NdGoalRing
        value={count("achieved")}
        target={scored}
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
