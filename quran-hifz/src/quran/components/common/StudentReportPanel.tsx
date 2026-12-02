import { useMemo, useState } from "react";
import { useQueries } from "@tanstack/react-query";
import { Card } from "./Card";
import { Badge, type BadgeTone } from "./Badge";
import { SkeletonCard } from "./Skeleton";
import { StatsRow } from "./StatsRow";
import { Pagination } from "./Pagination";
import { TableToolbar, TableFilter } from "./TableTools";
import {
  NdAreaTrend,
  NdBarRank,
  NdCombobox,
  NdEmpty,
  NdJuzGrid,
  NdPersonCell,
  NdSkillRadar,
  NdTable,
} from "@/redesign/components";
import { useTableControls } from "../../lib/useTableControls";
import { useQuranPlans } from "../../api/quran-plans";
import { openPlanIdsForReport } from "../../lib/openWard";
import { openWardQueryOptions } from "../../api/open-ward";
import { useEvaluations } from "../../api/evaluations";
import { coveredFlatRanges } from "../../lib/quranRange";
import {
  computeJuzRows,
  computeJuzSummary,
  computeRadarData,
  computeTrendData,
  computeComparisonRows,
  computeOverallStats,
  criterionLabels,
  type JuzStatus,
} from "../../lib/studentReport";
import { SURAHS } from "../../data/surahs";
import { toAr, pct } from "../../../lib/format";

function surahName(n: number) {
  return SURAHS.find((s) => s.number === n)?.name ?? "";
}

type ReportStudent = { _id: string; name: string };

const JUZ_TONE: Record<JuzStatus, BadgeTone> = {
  مكتمل: "green",
  "قيد الحفظ": "gold",
  "غير مخصص": "gray",
};

function ChartPanel({
  icon,
  title,
  children,
}: {
  icon: string;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section className="rounded-2xl border border-border p-4">
      <h4 className="mb-2 flex items-center gap-2 text-sm font-extrabold text-foreground">
        <i className={`ti ${icon} text-lg text-gold-ink`} /> {title}
      </h4>
      {children}
    </section>
  );
}

export function StudentReportPanel({
  students,
  aggregateFilter,
  aggregateTitle = "مقارنة الطلاب",
}: {
  students: ReportStudent[];
  aggregateFilter: { track?: string };
  aggregateTitle?: string;
}) {
  // `students` starts empty until its query resolves, so a plain useState
  // initializer would freeze on "" forever — fall back to the first student
  // reactively every render instead of only once at mount.
  const [pickedId, setPickedId] = useState("");
  const selectedId = pickedId || students[0]?._id || "";
  const selected = students.find((s) => s._id === selectedId);

  const { data: plans = [] } = useQuranPlans(
    selectedId ? { student: selectedId } : { student: "__none__" },
  );
  const { data: rawStudentEvals = [] } = useEvaluations(
    selectedId ? { student: selectedId } : { student: "__none__" },
  );
  const { data: rawAllEvals = [] } = useEvaluations(aggregateFilter);
  // Excused (مستأذن) sessions score 0 like absent ones and stay in every
  // average; only the attendance percentage leaves them out.
  const studentEvals = rawStudentEvals;
  const allEvals = rawAllEvals;

  // What the student recorded on each open-ward plan (حفظ only — مراجعة
  // revisits already-memorized text and must not inflate coverage).
  // `?student=` only returns plans listing the student explicitly — a
  // track-targeted open plan comes from the track's own plans.
  const { data: trackPlans = [] } = useQuranPlans({ track: aggregateFilter.track ?? "__none__" });
  const openWardResults = useQueries({
    queries: (selectedId ? openPlanIdsForReport(plans, trackPlans) : []).map((id) =>
      openWardQueryOptions(id, { student: selectedId }),
    ),
  });
  const openSpans = useMemo(
    () =>
      coveredFlatRanges(
        openWardResults.flatMap((r) => r.data ?? []).filter((e) => e.type === "حفظ"),
      ),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [openWardResults.map((r) => r.dataUpdatedAt).join(",")],
  );

  const juzRows = useMemo(() => computeJuzRows(plans, openSpans), [plans, openSpans]);
  const juzSummary = useMemo(() => computeJuzSummary(juzRows), [juzRows]);

  const radarData = useMemo(() => computeRadarData(studentEvals), [studentEvals]);

  const trendData = useMemo(() => computeTrendData(studentEvals), [studentEvals]);

  const comparisonRows = useMemo(() => computeComparisonRows(allEvals), [allEvals]);

  const overallStats = useMemo(
    () => computeOverallStats(comparisonRows, allEvals),
    [comparisonRows, allEvals],
  );

  const juzT = useTableControls(juzRows, {
    search: (r) => [r.juz, toAr(r.juz), surahName(r.from.surahNumber), surahName(r.to.surahNumber)],
    sorters: { juz: (r) => r.juz, status: (r) => r.status },
    filters: { status: (r, v) => r.status === v },
    pageSize: 30,
  });
  const cmpT = useTableControls(comparisonRows, {
    search: (r) => [r.name],
    sorters: {
      name: (r) => r.name,
      attendance: (r) => r.attendancePct,
      total: (r) => r.avgPct,
      count: (r) => r.count,
    },
    pageSize: 10,
  });

  const labels = criterionLabels(comparisonRows);
  const juzDone = juzRows.filter((r) => r.status === "مكتمل").map((r) => r.juz);
  const juzCurrent = juzRows.filter((r) => r.status === "قيد الحفظ").map((r) => r.juz);
  // Bars are labelled with the first name so 15+ students fit under the
  // chart; a repeated first name gets the second name so bars stay distinct.
  const shortName = (n: string) => n.trim().split(/\s+/)[0];
  const shortCount = new Map<string, number>();
  for (const r of comparisonRows)
    shortCount.set(shortName(r.name), (shortCount.get(shortName(r.name)) ?? 0) + 1);
  const labelOf = new Map(
    comparisonRows.map((r) => [
      r.id,
      (shortCount.get(shortName(r.name)) ?? 0) > 1
        ? r.name.trim().split(/\s+/).slice(0, 2).join(" ")
        : shortName(r.name),
    ]),
  );
  const rankLabel = (id?: string) => (id ? labelOf.get(id) : undefined);
  const rankData = comparisonRows.map((r) => ({
    name: labelOf.get(r.id) ?? r.name,
    pct: r.avgPct,
  }));

  return (
    <div className="flex flex-col gap-4">
      {overallStats && (
        <StatsRow
          items={[
            { num: pct(overallStats.avgPct), label: "متوسط التقييم العام", icon: "ti-star" },
            {
              num: pct(overallStats.avgAttendance),
              label: "نسبة الحضور العامة",
              icon: "ti-calendar-check",
              variant: "blue",
            },
            {
              num: overallStats.top.name,
              label: `الأعلى تقييماً (${pct(overallStats.top.avgPct)})`,
              icon: "ti-trophy",
              variant: "gold",
            },
            {
              num: toAr(overallStats.sessionsLogged),
              label: "جلسة مسجّلة",
              icon: "ti-clipboard-check",
            },
          ]}
        />
      )}

      <Card icon="ti-user-search" title="تقرير طالب">
        <div className="mb-5 flex flex-wrap items-end justify-between gap-4 rounded-2xl bg-secondary/60 p-4">
          {selected ? <NdPersonCell name={selected.name} sub="الطالب المختار" /> : <span />}
          <label
            htmlFor="report-student"
            className="flex w-full flex-col gap-1.5 text-xs font-bold text-muted-foreground sm:w-72"
          >
            اختر الطالب
            <NdCombobox
              id="report-student"
              className="text-foreground"
              value={selectedId}
              onChange={(v) => setPickedId(v)}
              placeholder="لا يوجد طلاب"
              options={[
                ...(students.length === 0 ? [{ value: "", label: "لا يوجد طلاب" }] : []),
                ...students.map((s) => ({ value: s._id, label: s.name })),
              ]}
            />
          </label>
        </div>

        {selected && (
          <>
            {studentEvals.length > 0 ? (
              <div className="mb-5 grid grid-cols-1 gap-4 lg:grid-cols-2">
                <ChartPanel icon="ti-chart-radar" title="مهارات الطالب (%)">
                  <NdSkillRadar data={radarData} />
                </ChartPanel>
                <ChartPanel icon="ti-chart-line" title="تطور الدرجة عبر الزمن (%)">
                  <NdAreaTrend
                    data={trendData}
                    xKey="date"
                    yKey="pct"
                    label="الدرجة"
                    unit="٪"
                    domain={[0, 100]}
                  />
                </ChartPanel>
              </div>
            ) : (
              <NdEmpty icon="ti-chart-line">لا يوجد تقييمات بعد لهذا الطالب</NdEmpty>
            )}

            <ChartPanel icon="ti-book-2" title={`أجزاء القرآن: ${selected.name}`}>
              <div className="mt-2">
                <NdJuzGrid done={juzDone} current={juzCurrent} />
              </div>
              <details className="group mt-4">
                <summary className="flex cursor-pointer list-none items-center gap-1.5 text-[13px] font-bold text-brand">
                  <i className="ti ti-chevron-down transition-transform group-open:rotate-180" />{" "}
                  عرض جدول الأجزاء
                </summary>
                <div className="mt-3 flex flex-col gap-3">
                  <TableToolbar
                    t={juzT}
                    placeholder="بحث برقم الجزء أو السورة"
                    noun="جزء"
                    sortOptions={[
                      { key: "juz", label: "الجزء" },
                      { key: "status", label: "الحالة" },
                    ]}
                  >
                    <TableFilter
                      t={juzT}
                      k="status"
                      label="كل الحالات"
                      options={(["مكتمل", "قيد الحفظ", "غير مخصص"] as const).map((v) => ({
                        value: v,
                        label: v,
                      }))}
                    />
                  </TableToolbar>
                  <NdTable
                    rows={juzT.pageRows.map((r) => ({ ...r, id: String(r.juz) }))}
                    columns={[
                      {
                        key: "juz",
                        header: "الجزء",
                        render: (r) => <b className="tabular-nums">{toAr(r.juz)}</b>,
                      },
                      {
                        key: "from",
                        header: "من",
                        render: (r) => `${surahName(r.from.surahNumber)} : ${toAr(r.from.ayah)}`,
                      },
                      {
                        key: "to",
                        header: "إلى",
                        render: (r) => `${surahName(r.to.surahNumber)} : ${toAr(r.to.ayah)}`,
                      },
                      {
                        key: "status",
                        header: "الحالة",
                        render: (r) => <Badge tone={JUZ_TONE[r.status]}>{r.status}</Badge>,
                      },
                    ]}
                  />
                </div>
              </details>
            </ChartPanel>
          </>
        )}
        {students.length === 0 && <SkeletonCard lines={2} />}
      </Card>

      {comparisonRows.length > 0 && (
        <Card icon="ti-chart-bar" title={aggregateTitle}>
          <NdBarRank
            data={rankData}
            xKey="name"
            yKey="pct"
            label="متوسط الدرجة"
            unit="٪"
            highlight={rankLabel(selected?._id)}
          />

          <div className="mt-5 flex flex-col gap-3">
            <TableToolbar
              t={cmpT}
              placeholder="بحث باسم الطالب"
              noun="طالب"
              sortOptions={[
                { key: "name", label: "الطالب" },
                { key: "attendance", label: "نسبة الحضور" },
                { key: "total", label: "المتوسط الكلي" },
                { key: "count", label: "عدد الجلسات" },
              ]}
            />
            <div className="overflow-x-auto">
              <NdTable
                rows={cmpT.pageRows}
                columns={[
                  { key: "name", header: "الطالب", render: (r) => <NdPersonCell name={r.name} /> },
                  {
                    key: "att",
                    header: "الحضور",
                    render: (r) => (
                      <span className={r.attendancePct < 75 ? "font-bold text-danger" : undefined}>
                        {pct(r.attendancePct)}
                      </span>
                    ),
                  },
                  ...labels.map((l) => ({
                    key: `c-${l}`,
                    header: l,
                    render: (r: (typeof comparisonRows)[number]) => {
                      const v = r.byCriterion.get(l);
                      return v === undefined ? "—" : pct(v);
                    },
                  })),
                  {
                    key: "total",
                    header: "المتوسط الكلي",
                    render: (r) => <b className="tabular-nums">{pct(r.avgPct)}</b>,
                  },
                  { key: "count", header: "الجلسات", render: (r) => toAr(r.count) },
                ]}
              />
            </div>
            <Pagination
              page={cmpT.page}
              pageSize={cmpT.pageSize}
              total={cmpT.total}
              onChange={cmpT.setPage}
            />
          </div>
        </Card>
      )}
    </div>
  );
}
