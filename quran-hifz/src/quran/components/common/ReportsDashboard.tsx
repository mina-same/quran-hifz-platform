import { useMemo } from "react";
import { toAr, pct } from "../../../lib/format";
import type { StudentFilters } from "../../api/students";
import type { GenderScope } from "../../lib/genderScope";
import type { Kpi } from "../../api/kpis";
import type { Teacher } from "../../api/teachers";
import type { Track } from "../../api/tracks";
import { useTopbar } from "../../context/useTopbar";
import { Card } from "./Card";
import { StatsRow } from "./StatsRow";
import { Badge } from "./Badge";
import { Donut } from "./Donut";
import { BentoTile } from "./BentoTile";
import { HonorBoard } from "./HonorBoard";
import { Leaderboard } from "./Leaderboard";
import { StudentReportPanel } from "./StudentReportPanel";
import { PromoReport } from "./PromoReport";
import { NdEmpty } from "@/redesign/components";
import { BUCKET_SLICES, tierOf } from "./reports-dashboard/helpers";
import { useReportsDashboardData } from "./reports-dashboard/useReportsDashboardData";
import { ExportMenu } from "./reports-dashboard/ExportMenu";
import { ScopeToolbar } from "./reports-dashboard/ScopeToolbar";
import { InsightsList } from "./reports-dashboard/InsightsList";
import { HeroTile, DimTiles, TrendTile } from "./reports-dashboard/EvalCharts";
import { TrackComparisonTile } from "./reports-dashboard/TrackComparisonTile";
import { TeacherWorkloadTile, KpiTile } from "./reports-dashboard/AdminTiles";

/* ── component ────────────────────────────────────────────────────────── */

export function ReportsDashboard({
  topbarIcon,
  topbarTitle,
  baseFilter,
  tracks,
  kpis,
  teachers,
  showAdmin = false,
  scopeAllLabel,
  genderScope = "all",
}: {
  topbarIcon: string;
  topbarTitle: string;
  baseFilter: StudentFilters;
  tracks: Track[];
  kpis?: Kpi[];
  teachers?: Teacher[];
  showAdmin?: boolean;
  scopeAllLabel: string;
  genderScope?: GenderScope;
}) {
  const {
    scope,
    setScope,
    scopedFilter,
    scopedTracks,
    isLoading,
    students,
    m,
    progBuckets,
    evalStats,
    trendData,
    halfSplit,
    trackEvalStats,
    trackT,
    evalTop,
    evalWatch,
    insights,
    teacherRows,
    maxTeacherCount,
    exportOpen,
    setExportOpen,
    pdfPeriod,
    setPdfPeriod,
    pdfTarget,
    setPdfTarget,
    pdfRef,
    rankingsQuery,
    rankings,
    pdfSections,
    exportItems,
  } = useReportsDashboardData({ baseFilter, tracks, teachers, showAdmin, genderScope });

  const exportMenu = (
    <ExportMenu
      showAdmin={showAdmin}
      students={students}
      exportOpen={exportOpen}
      setExportOpen={setExportOpen}
      exportItems={exportItems}
      pdfPeriod={pdfPeriod}
      setPdfPeriod={setPdfPeriod}
      pdfTarget={pdfTarget}
      setPdfTarget={setPdfTarget}
      rankingsQuery={rankingsQuery}
      rankings={rankings}
    />
  );

  useTopbar(topbarIcon, topbarTitle, exportMenu);
  const pdfSource =
    pdfTarget && rankings ? (
      <div className="pr-source" ref={pdfRef} aria-hidden="true">
        {pdfSections.map((g) => (
          <PromoReport
            key={g}
            section={g}
            data={rankings.sections[g]!}
            period={rankings.period}
            from={rankings.from}
            to={rankings.to}
          />
        ))}
      </div>
    ) : null;

  /* ── scope options ────────────────────────────────────────────────── */
  // Halqas grouped under their masjid for the scope picker; the masjid suffix
  // in a halqa's title («الإتقان أ - جامع النور») is dropped inside its group.
  const scopeGroups = useMemo(() => {
    const groups = new Map<string, { label: string; tracks: { value: string; label: string }[] }>();
    for (const t of scopedTracks) {
      const mj = typeof t.masjid === "object" ? t.masjid : null;
      const name = mj?.name ?? "حلقات أخرى";
      const label =
        mj?.gender && genderScope === "all"
          ? `${name} — ${mj.gender === "female" ? "بنات" : "بنين"}`
          : name;
      const short = mj?.name
        ? t.title.replace(
            new RegExp(`\\s*-\\s*${mj.name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\s*$`),
            "",
          )
        : t.title;
      if (!groups.has(label)) groups.set(label, { label, tracks: [] });
      groups.get(label)!.tracks.push({ value: `track:${t._id}`, label: short || t.title });
    }
    return [...groups.values()].sort((a, b) => a.label.localeCompare(b.label, "ar"));
  }, [scopedTracks, genderScope]);

  const selectedTrack = scopedTracks.find((t) => `track:${t._id}` === scope);
  const aggregateTitle = selectedTrack
    ? `مقارنة طلاب ${selectedTrack.title}`
    : showAdmin
      ? "متوسط الدرجات لكل طلاب المدرسة"
      : "متوسط الدرجات لطلابك";

  const empty = !isLoading && students.length === 0;
  const tier = evalStats ? tierOf(evalStats.avgTotalPct) : null;

  /* ── render ────────────────────────────────────────────────────────── */
  return (
    <>
      {pdfSource}
      <StatsRow
        items={[
          {
            num: evalStats ? pct(evalStats.avgTotal) : "—",
            label: "متوسط التقييم العام",
            icon: "ti-star",
            variant: "gold",
          },
          { num: pct(m.avgAtt), label: "متوسط الحضور", icon: "ti-calendar-check", variant: "blue" },
          { num: pct(m.avgProg), label: "متوسط إنجاز الحفظ", icon: "ti-book" },
          {
            num: toAr(m.atRisk.length),
            label: "ذوو المتابعة",
            icon: "ti-alert-triangle",
            variant: m.atRisk.length > 0 ? "red" : "",
          },
        ]}
      />

      {scopeGroups.length > 0 && (
        <ScopeToolbar
          scope={scope}
          setScope={setScope}
          scopeAllLabel={scopeAllLabel}
          scopeGroups={scopeGroups}
          students={students}
        />
      )}

      {insights.length > 0 && <InsightsList insights={insights} />}

      {empty ? (
        <Card icon="ti-chart-bar" title="لا توجد بيانات">
          <NdEmpty icon="ti-chart-dots-3">
            {scope
              ? "لا يوجد طلاب في هذا النطاق بعد"
              : showAdmin
                ? "لا يوجد طلاب مسجلون بعد — أضف طلابًا لعرض التقارير"
                : "لا يوجد طلاب في مساراتك بعد"}
          </NdEmpty>
        </Card>
      ) : !evalStats ? (
        <Card icon="ti-star" title="لوحة التقييم">
          <NdEmpty icon="ti-clipboard-off">لا توجد تقييمات مسجّلة بعد لهذا النطاق</NdEmpty>
        </Card>
      ) : (
        <>
          <div className="bento-grid">
            {/* Hero: huge headline number + sparkline + trend delta, no ring/donut this time */}
            <HeroTile
              evalStats={evalStats}
              halfSplit={halfSplit}
              trendData={trendData}
              tier={tier}
            />

            {/* Rubric breakdown: 4 standalone bento tiles, not nested inside one card */}
            <DimTiles evalStats={evalStats} halfSplit={halfSplit} />

            {/* Trend: full-width gradient area chart */}
            <TrendTile trendData={trendData} />

            {/* Honor board: top-3 podium + needs-attention list */}
            <BentoTile span="2" icon="ti-trophy" label="الأعلى تقييماً">
              <HonorBoard rows={evalTop} emptyText="لا توجد تقييمات كافية بعد" />
            </BentoTile>
            <BentoTile
              span="2"
              icon="ti-alert-triangle"
              label="بحاجة لمتابعة"
              badge={<Badge tone="red">{toAr(evalWatch.length)}</Badge>}
            >
              <Leaderboard
                rows={evalWatch}
                variant="watch"
                emptyText="لا يوجد طلاب بتقييم منخفض — الحمد لله"
                emptyIcon="ti-mood-smile"
              />
            </BentoTile>

            {/* Track comparison (only when more than one track is in play) */}
            {trackEvalStats.length > 1 && (
              <TrackComparisonTile trackEvalStats={trackEvalStats} trackT={trackT} />
            )}

            {/* Hifz progress distribution — kept, complements the evaluation حفظ dimension */}
            <BentoTile span={showAdmin ? "2" : "4"} icon="ti-chart-donut" label="توزيع إنجاز الحفظ">
              <Donut
                data={BUCKET_SLICES(progBuckets)}
                centerNum={pct(m.avgProg)}
                centerSub="متوسط الإنجاز"
                emptyText="لا توجد بيانات إنجاز"
              />
            </BentoTile>

            {/* Admin-only: org-wide teacher workload */}
            {showAdmin && teacherRows.length > 0 && (
              <TeacherWorkloadTile teacherRows={teacherRows} maxTeacherCount={maxTeacherCount} />
            )}

            {/* Admin-only: org-wide KPI scorecard */}
            {showAdmin && (kpis?.length ?? 0) > 0 && <KpiTile kpis={kpis} />}
          </div>

          {/* Per-student deep dive */}
          <Card icon="ti-report-analytics" title="تقرير طالب مفصّل">
            <StudentReportPanel
              students={students}
              aggregateFilter={scopedFilter}
              aggregateTitle={aggregateTitle}
            />
          </Card>
        </>
      )}
    </>
  );
}
