import { useMemo, useState } from "react";
import { useQueries } from "@tanstack/react-query";
import {
  ResponsiveContainer,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  Radar,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  BarChart,
  Bar,
  LabelList,
} from "recharts";
import { Card } from "./Card";
import { Badge, type BadgeTone } from "./Badge";
import { SkeletonCard } from "./Skeleton";
import { StatsRow } from "./StatsRow";
import { Pagination } from "./Pagination";
import { SortTh, TableToolbar, TableFilter } from "./TableTools";
import { NdCombobox } from "@/redesign/components";
import { useTableControls } from "../../lib/useTableControls";
import { useQuranPlans } from "../../api/quran-plans";
import { openPlanIdsForReport } from "../../lib/openWard";
import { openWardQueryOptions } from "../../api/open-ward";
import { useEvaluations } from "../../api/evaluations";
import { MAX_SCORES } from "../../lib/evaluationRubric";
import { coveredFlatRanges } from "../../lib/quranRange";
import {
  computeJuzRows,
  computeJuzSummary,
  computeRadarData,
  computeTrendData,
  computeComparisonRows,
  computeOverallStats,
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
    queries: (selectedId ? openPlanIdsForReport(plans, trackPlans) : [])
      .map((id) => openWardQueryOptions(id, { student: selectedId })),
  });
  const openSpans = useMemo(
    () => coveredFlatRanges(openWardResults.flatMap((r) => r.data ?? []).filter((e) => e.type === "حفظ")),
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

  const aggregateBarData = useMemo(
    () => comparisonRows.map((r) => ({ name: r.name, average: r.avgTotal })),
    [comparisonRows],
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
      hifz: (r) => r.avgHifz,
      tajweed: (r) => r.avgTajweed,
      talawah: (r) => r.avgTalawah,
      total: (r) => r.avgTotal,
      count: (r) => r.count,
    },
    pageSize: 10,
  });

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      {overallStats && (
        <StatsRow
          items={[
            {
              num: `${toAr(overallStats.avgTotal)}/${toAr(10)}`,
              label: "متوسط التقييم العام",
              icon: "ti-star",
            },
            {
              num: pct(overallStats.avgAttendance),
              label: "نسبة الحضور العامة",
              icon: "ti-calendar-check",
              variant: "blue",
            },
            {
              num: overallStats.top.name,
              label: `الأعلى تقييماً (${toAr(overallStats.top.avgTotal)}/${toAr(10)})`,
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
        <div className="form-group" style={{ marginBottom: 16, maxWidth: 320 }}>
          <label className="form-label" htmlFor="report-student">اختر الطالب</label>
          <NdCombobox
            id="report-student"
            value={selectedId}
            onChange={(v) => setPickedId(v)}
            placeholder="لا يوجد طلاب"
            options={[
              ...(students.length === 0 ? [{ value: "", label: "لا يوجد طلاب" }] : []),
              ...students.map((s) => ({ value: s._id, label: s.name })),
            ]}
          />
        </div>

        {selected && (
          <>
            {studentEvals.length > 0 ? (
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))",
                  gap: 16,
                  marginBottom: 22,
                }}
              >
                <div>
                  <h4 style={{ fontSize: 13, fontWeight: 700, margin: "0 0 10px" }}>
                    متوسط الدرجات (%)
                  </h4>
                  <ResponsiveContainer width="100%" height={230}>
                    <RadarChart data={radarData}>
                      <PolarGrid stroke="var(--border2)" />
                      <PolarAngleAxis
                        dataKey="category"
                        tick={{ fill: "var(--text2)", fontSize: 12 }}
                      />
                      <PolarRadiusAxis domain={[0, 100]} tick={false} axisLine={false} />
                      <Radar
                        dataKey="value"
                        stroke="var(--green)"
                        fill="var(--green)"
                        fillOpacity={0.18}
                        strokeWidth={2}
                      />
                      <Tooltip
                        contentStyle={{
                          background: "var(--surface)",
                          border: "1px solid var(--border)",
                          borderRadius: 8,
                          fontSize: 12,
                        }}
                        formatter={(v: number) => [pct(Number(v)), ""]}
                      />
                    </RadarChart>
                  </ResponsiveContainer>
                </div>
                <div>
                  <h4 style={{ fontSize: 13, fontWeight: 700, margin: "0 0 10px" }}>
                    تطور المجموع عبر الزمن
                  </h4>
                  <ResponsiveContainer width="100%" height={230}>
                    <LineChart data={trendData}>
                      <CartesianGrid stroke="var(--border)" vertical={false} />
                      <XAxis
                        dataKey="date"
                        fontSize={11}
                        stroke="var(--text3)"
                        tick={{ fill: "var(--text2)" }}
                      />
                      <YAxis
                        domain={[0, 10]}
                        fontSize={11}
                        stroke="var(--text3)"
                        tick={{ fill: "var(--text2)" }}
                        tickFormatter={(v: number) => toAr(v)}
                      />
                      <Tooltip
                        contentStyle={{
                          background: "var(--surface)",
                          border: "1px solid var(--border)",
                          borderRadius: 8,
                          fontSize: 12,
                        }}
                        formatter={(v: number) => [toAr(Number(v)), ""]}
                      />
                      <Line
                        type="monotone"
                        dataKey="total"
                        stroke="var(--green)"
                        strokeWidth={2}
                        dot={{
                          r: 4,
                          fill: "var(--green)",
                          stroke: "var(--surface)",
                          strokeWidth: 2,
                        }}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </div>
            ) : (
              <div style={{ textAlign: "center", color: "var(--text3)", padding: 20 }}>
                لا يوجد تقييمات بعد لهذا الطالب
              </div>
            )}

            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                margin: "0 0 10px",
              }}
            >
              <h4 style={{ fontSize: 13, fontWeight: 700, margin: 0 }}>تغطية الأجزاء الثلاثين</h4>
              <div style={{ display: "flex", gap: 8, fontSize: 11 }}>
                <Badge tone="green">مكتمل: {toAr(juzSummary.done)}</Badge>
                <Badge tone="gold">قيد الحفظ: {toAr(juzSummary.inProgress)}</Badge>
                <Badge tone="gray">غير مخصص: {toAr(juzSummary.notAssigned)}</Badge>
              </div>
            </div>
            <TableToolbar
              t={juzT}
              placeholder="بحث برقم الجزء أو السورة"
              noun="جزء"
              sortOptions={[{ key: "juz", label: "الجزء" }, { key: "status", label: "الحالة" }]}
            >
              <TableFilter
                t={juzT}
                k="status"
                label="كل الحالات"
                options={(["مكتمل", "قيد الحفظ", "غير مخصص"] as const).map((v) => ({ value: v, label: v }))}
              />
            </TableToolbar>
            <div className="tbl-wrap" style={{ maxHeight: 360, overflowY: "auto" }}>
              <table className="tbl">
                <thead>
                  <tr>
                    <SortTh t={juzT} k="juz">الجزء</SortTh>
                    <th>من</th>
                    <th>إلى</th>
                    <SortTh t={juzT} k="status">الحالة</SortTh>
                  </tr>
                </thead>
                <tbody>
                  {juzT.pageRows.map((r) => (
                    <tr key={r.juz}>
                      <td style={{ fontWeight: 700 }}>{toAr(r.juz)}</td>
                      <td>
                        {surahName(r.from.surahNumber)} : {toAr(r.from.ayah)}
                      </td>
                      <td>
                        {surahName(r.to.surahNumber)} : {toAr(r.to.ayah)}
                      </td>
                      <td>
                        <Badge tone={JUZ_TONE[r.status]}>{r.status}</Badge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
        {students.length === 0 && <SkeletonCard lines={2} />}
      </Card>

      {comparisonRows.length > 0 && (
        <Card icon="ti-chart-bar" title={aggregateTitle}>
          <ResponsiveContainer width="100%" height={Math.max(200, comparisonRows.length * 34)}>
            <BarChart data={aggregateBarData} layout="vertical" margin={{ left: 8, right: 28 }}>
              <CartesianGrid stroke="var(--border)" horizontal={false} />
              <XAxis
                type="number"
                domain={[0, 10]}
                fontSize={11}
                stroke="var(--text3)"
                tick={{ fill: "var(--text2)" }}
                tickFormatter={(v: number) => toAr(v)}
              />
              <YAxis
                type="category"
                dataKey="name"
                width={150}
                fontSize={12}
                stroke="var(--text3)"
                tick={{ fill: "var(--text)" }}
              />
              <Tooltip
                contentStyle={{
                  background: "var(--surface)",
                  border: "1px solid var(--border)",
                  borderRadius: 8,
                  fontSize: 12,
                }}
                formatter={(v: number) => [toAr(Number(v)), ""]}
              />
              <Bar dataKey="average" fill="var(--green)" radius={[0, 4, 4, 0]} maxBarSize={22}>
                <LabelList
                  dataKey="average"
                  position="right"
                  style={{ fill: "var(--text)", fontSize: 11, fontWeight: 700 }}
                  formatter={(v: number) => toAr(Number(v))}
                />
              </Bar>
            </BarChart>
          </ResponsiveContainer>

          <div style={{ marginTop: 16 }}>
            <TableToolbar
              t={cmpT}
              placeholder="بحث باسم الطالب"
              noun="طالب"
              sortOptions={[
                { key: "name", label: "الطالب" },
                { key: "attendance", label: "نسبة الحضور" },
                { key: "hifz", label: "متوسط الحفظ" },
                { key: "tajweed", label: "متوسط التجويد" },
                { key: "talawah", label: "متوسط التلاوة" },
                { key: "total", label: "المتوسط الكلي" },
                { key: "count", label: "عدد الجلسات" },
              ]}
            />
          </div>
          <div className="tbl-wrap">
            <table className="tbl">
              <thead>
                <tr>
                  <SortTh t={cmpT} k="name">الطالب</SortTh>
                  <SortTh t={cmpT} k="attendance">نسبة الحضور</SortTh>
                  <SortTh t={cmpT} k="hifz">متوسط الحفظ</SortTh>
                  <SortTh t={cmpT} k="tajweed">متوسط التجويد</SortTh>
                  <SortTh t={cmpT} k="talawah">متوسط التلاوة</SortTh>
                  <SortTh t={cmpT} k="total">المتوسط الكلي</SortTh>
                  <SortTh t={cmpT} k="count">عدد الجلسات</SortTh>
                </tr>
              </thead>
              <tbody>
                {cmpT.pageRows.map((r) => (
                  <tr key={r.name}>
                    <td style={{ fontWeight: 700 }}>{r.name}</td>
                    <td>{pct(r.attendancePct)}</td>
                    <td>
                      {toAr(r.avgHifz)}/{toAr(MAX_SCORES.hifz)}
                    </td>
                    <td>
                      {toAr(r.avgTajweed)}/{toAr(MAX_SCORES.tajweed)}
                    </td>
                    <td>
                      {toAr(r.avgTalawah)}/{toAr(MAX_SCORES.talawah)}
                    </td>
                    <td>
                      <strong>
                        {toAr(r.avgTotal)}/{toAr(10)}
                      </strong>
                    </td>
                    <td>{toAr(r.count)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="tbl-pager">
            <Pagination page={cmpT.page} pageSize={cmpT.pageSize} total={cmpT.total} onChange={cmpT.setPage} />
          </div>
        </Card>
      )}
    </div>
  );
}
