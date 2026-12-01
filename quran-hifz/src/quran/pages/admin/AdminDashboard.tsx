import { usePortal } from "../../context/PortalContext";
import { useTopbar } from "../../context/useTopbar";
import { AyahBar } from "../../components/common/AyahBar";
import { Card } from "../../components/common/Card";
import { Alert } from "../../components/common/Alert";
import { SkeletonStatsRow, SkeletonCard } from "../../components/common/Skeleton";
import { useAttendanceTrend, useDashboardAlerts, useStats, type DashboardAlerts } from "../../api/stats";
import { useKpis, KPI_STATUS } from "../../api/kpis";
import { useRankings } from "../../api/rankings";
import { todayKey } from "../../lib/dailyReport";
import { AR_LOCALE, toAr, pct } from "../../../lib/format";
import { cn } from "@/lib/utils";
import { NdAreaTrend, NdEmpty, NdStatsRow, type NdStat } from "@/redesign/components";

/** Dot colour per KPI status. */
const KPI_DOT: Record<string, string> = {
  achieved: "bg-success",
  near: "bg-gold-400",
  below: "bg-danger",
  nodata: "bg-muted-foreground/40",
};

function PageLoading() {
  return (
    <>
      <SkeletonStatsRow />
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <SkeletonCard lines={4} />
        <SkeletonCard lines={4} />
      </div>
      <SkeletonCard lines={3} />
    </>
  );
}

/**
 * Admin home — «what's happening today, and what needs me?»: today's numbers,
 * the attention list, KPIs at a glance, the 30-day attendance trend and this
 * week's top halqas. Org-size totals sit in one small line at the bottom.
 */
export function AdminDashboard() {
  const { showPage, genderScope, readOnly } = usePortal();
  const { data: stats, isLoading: statsLoading } = useStats(genderScope);
  const { data: kpis } = useKpis(genderScope);
  const { data: alerts } = useDashboardAlerts(genderScope);
  const { data: trend = [] } = useAttendanceTrend(genderScope, 30);
  const { data: rankings } = useRankings("week", true, { withAll: true });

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
  const tiles: NdStat[] = [
    {
      num: todayAtt ? pct(todayAtt.pct) : "—",
      label: "حضور اليوم",
      icon: "ti-calendar-check",
      variant: "success",
      trend: diff === null
        ? { text: todayAtt ? "لا توجد مقارنة" : "لم يُسجَّل حضور اليوم بعد" }
        : { text: `${diff >= 0 ? "+" : "−"}${toAr(Math.abs(diff))}٪ عن آخر يوم`, up: diff >= 0 },
    },
    {
      num: toAr(missing),
      label: "حلقات لم ترسل تقرير اليوم",
      icon: "ti-report",
      variant: missing > 0 ? "danger" : "success",
    },
    {
      num: toAr(stats?.pendingHomework ?? 0),
      label: "واجبات بانتظار المراجعة",
      icon: "ti-microphone",
      variant: "gold",
      trend: late > 0 ? { text: `${toAr(late)} متأخرة`, up: false } : undefined,
    },
    {
      num: toAr(edits),
      label: "تعديلات بعد إرسال التقرير",
      icon: "ti-history",
      variant: edits > 0 ? "info" : "",
    },
  ];

  const trendData = trend.map((d) => ({
    day: new Date(d.date).toLocaleDateString(AR_LOCALE, { day: "numeric", month: "short", timeZone: "UTC" }),
    pct: d.pct,
  }));

  const section = rankings?.sections[genderScope === "all" ? "all" : genderScope]
    ?? Object.values(rankings?.sections ?? {})[0];
  const topTracks = (section?.tracks ?? [])
    .filter((t) => t.ranked)
    .sort((a, b) => b.points - a.points)
    .slice(0, 5);

  const kpiCounts = { achieved: 0, near: 0, below: 0 } as Record<string, number>;
  (kpis ?? []).forEach((k) => { if (k.status in kpiCounts) kpiCounts[k.status]++; });

  return (
    <>
      <AyahBar />
      <NdStatsRow items={tiles} />

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <Card icon="ti-bell" title="يحتاج انتباهك">
          <DashboardAlertList alerts={alerts} onOpen={showPage} />
        </Card>
        <Card icon="ti-target" title="مؤشرات الأداء — هذا الشهر">
          {!kpis ? (
            <SkeletonCard lines={3} />
          ) : kpis.length === 0 ? (
            <NdEmpty icon="ti-target">لا توجد بيانات</NdEmpty>
          ) : (
            <div className="flex flex-col gap-3">
              <ul className="flex flex-col">
                {kpis.map((k) => (
                  <li key={k._id} className="flex items-center gap-2.5 py-1.5 text-sm">
                    <span className={cn("size-2.5 shrink-0 rounded-full", KPI_DOT[k.status])} title={KPI_STATUS[k.status].label} />
                    <span className="min-w-0 flex-1 truncate text-muted-foreground">{k.indicator}</span>
                    <span className="shrink-0 font-extrabold tabular-nums">{k.actual}</span>
                  </li>
                ))}
              </ul>
              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3 text-xs font-bold text-muted-foreground">
                <span>
                  {toAr(kpiCounts.achieved)} محقق · {toAr(kpiCounts.near)} قريب · {toAr(kpiCounts.below)} دون الهدف
                </span>
                <button type="button" className="font-bold text-brand hover:underline" onClick={() => showPage("kpis")}>
                  عرض الكل ←
                </button>
              </div>
            </div>
          )}
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <Card icon="ti-chart-area-line" title="الحضور آخر ٣٠ يوماً">
            {trendData.length < 2 ? (
              <NdEmpty icon="ti-chart-area-line">لا توجد بيانات حضور كافية</NdEmpty>
            ) : (
              <NdAreaTrend data={trendData} xKey="day" yKey="pct" label="نسبة الحضور" unit="٪" domain={[0, 100]} />
            )}
          </Card>
        </div>
        <Card icon="ti-trophy" title="أفضل الحلقات هذا الأسبوع">
          {!rankings ? (
            <SkeletonCard lines={3} />
          ) : topTracks.length === 0 ? (
            <NdEmpty icon="ti-trophy">لا توجد بيانات هذا الأسبوع</NdEmpty>
          ) : (
            <ol className="flex flex-col">
              {topTracks.map((t, i) => (
                <li key={t.id} className="flex items-center gap-3 py-2 text-sm">
                  <span className={cn(
                    "grid size-6 shrink-0 place-items-center rounded-full text-xs font-extrabold tabular-nums",
                    i === 0 ? "bg-gold-400 text-white" : "bg-surface-2 text-muted-foreground",
                  )}>{toAr(i + 1)}</span>
                  <span className="min-w-0 flex-1 truncate font-bold">{t.title}</span>
                  <span className="shrink-0 text-xs text-muted-foreground tabular-nums">
                    {toAr(t.avg10)}/١٠ · حضور {pct(t.attendancePct)}
                  </span>
                </li>
              ))}
            </ol>
          )}
        </Card>
      </div>

      <p className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-bold text-muted-foreground">
        <span><i className="ti ti-users" /> {toAr(stats?.totalStudents ?? 0)} طالب</span>
        <span><i className="ti ti-calendar-event" /> {toAr(stats?.totalTracks ?? 0)} حلقة نشطة</span>
        <span><i className="ti ti-chalkboard" /> {toAr(stats?.totalTeachers ?? 0)} معلم</span>
        <span><i className="ti ti-calendar-check" /> متوسط الحضور العام {pct(stats?.avgAttendancePct ?? 0)}</span>
      </p>
    </>
  );
}

/** Arabic counted noun: ١ طالب، ٢ طالبان، ٣–١٠ طلاب، ١١+ طالباً. */
function countOf(n: number, forms: [one: string, two: string, few: string, many: string]): string {
  if (n === 1) return forms[0];
  if (n === 2) return forms[1];
  return `${toAr(n)} ${n <= 10 ? forms[2] : forms[3]}`;
}
const STUDENTS: [string, string, string, string] = ["طالب واحد", "طالبان", "طلاب", "طالباً"];
const HALQAS: [string, string, string, string] = ["حلقة واحدة", "حلقتان", "حلقات", "حلقة"];

/** Up to three names, then «و N آخرون». */
function namesPreview(names: string[]): string {
  const shown = names.slice(0, 3).join("، ");
  return names.length > 3 ? `${shown} و${toAr(names.length - 3)} آخرين` : shown;
}

function DashboardAlertList({ alerts, onOpen }: { alerts?: DashboardAlerts; onOpen: (page: string) => void }) {
  if (!alerts) return <SkeletonCard lines={2} />;
  const { absent, nearCapacity, excellent, reportMissing } = alerts;
  if (!absent.length && !nearCapacity.length && !excellent.length && !reportMissing.length && !alerts.gradeEdits) {
    return <NdEmpty icon="ti-bell">لا توجد تنبيهات حالياً</NdEmpty>;
  }
  return (
    <div className="flex flex-col gap-3">
      {absent.length > 0 && (
        <Alert tone="warning">
          <b>{countOf(absent.length, STUDENTS)}</b> تجاوزت نسبة غيابهم ٢٥٪ — يُنصح بالتواصل
          مع أولياء الأمور ({namesPreview(absent.map((a) => `${a.name} ${pct(a.pct)}`))})
        </Alert>
      )}
      {alerts.gradeEdits > 0 && (
        <Alert tone="info" icon="ti-history">
          <b>{toAr(alerts.gradeEdits)}</b> {alerts.gradeEdits === 1 ? "تعديل" : "تعديلات"} على درجات أو حضور بعد إرسال تقرير اليوم —{" "}
          <button type="button" className="font-bold text-info underline underline-offset-4 hover:no-underline" onClick={() => onOpen("gradechanges")}>عرض سجل التعديلات</button>
        </Alert>
      )}
      {reportMissing.length > 0 && (
        <Alert tone="info" icon="ti-report">
          <b>{countOf(reportMissing.length, HALQAS)}</b> سجّلت تقييم اليوم ولم
          ترسل التقرير اليومي بعد ({namesPreview(reportMissing)}) —{" "}
          <button type="button" className="font-bold text-info underline underline-offset-4 hover:no-underline" onClick={() => onOpen("dailyreports")}>التقارير اليومية</button>
        </Alert>
      )}
      {nearCapacity.map((t) => (
        <Alert key={t.title} tone="info">
          حلقة {t.title} وصلت لـ <b>{pct(t.pct)}</b> من طاقتها الاستيعابية
        </Alert>
      ))}
      {excellent.length > 0 && (
        <Alert tone="success">
          <b>{countOf(excellent.length, STUDENTS)}</b> متوسط تقييمهم ٩ من ١٠ فأكثر هذا الشهر (
          {namesPreview(excellent)})
        </Alert>
      )}
    </div>
  );
}
