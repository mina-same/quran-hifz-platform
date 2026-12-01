import {
  ResponsiveContainer,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  BarChart,
  Bar,
  LabelList,
} from "recharts";
import { toAr } from "../../../../lib/format";
import { KPI_STATUS, type Kpi } from "../../../api/kpis";
import { Badge } from "../Badge";
import { BentoTile } from "../BentoTile";
import { ProgressBar } from "../ProgressBar";
import type { useReportsDashboardData } from "./useReportsDashboardData";

type Data = ReturnType<typeof useReportsDashboardData>;

/** Admin-only: org-wide teacher workload. */
export function TeacherWorkloadTile({
  teacherRows,
  maxTeacherCount,
}: Pick<Data, "teacherRows" | "maxTeacherCount">) {
  return (
    <BentoTile
      span="2"
      icon="ti-chalkboard"
      label="توزيع عبء المعلمين"
      badge={<Badge tone="blue">{toAr(teacherRows.length)} معلم</Badge>}
    >
      <ResponsiveContainer width="100%" height={Math.max(180, teacherRows.length * 36)}>
        <BarChart
          data={teacherRows}
          layout="vertical"
          margin={{ left: 8, right: 36, top: 4, bottom: 4 }}
        >
          <CartesianGrid stroke="var(--border)" horizontal={false} />
          <XAxis
            type="number"
            domain={[0, maxTeacherCount]}
            fontSize={11}
            stroke="var(--text3)"
            tick={{ fill: "var(--text2)" }}
            tickFormatter={(v: number) => toAr(v)}
          />
          <YAxis
            type="category"
            dataKey="name"
            width={110}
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
              direction: "rtl",
            }}
            formatter={(v: number) => [toAr(Number(v)), "عدد الطلاب"]}
          />
          <Bar dataKey="count" fill="var(--green3)" radius={[0, 4, 4, 0]} maxBarSize={22}>
            <LabelList
              dataKey="count"
              position="right"
              style={{ fill: "var(--text)", fontSize: 11, fontWeight: 700 }}
              formatter={(v: number) => toAr(Number(v))}
            />
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </BentoTile>
  );
}

/** Admin-only: org-wide KPI scorecard. */
export function KpiTile({ kpis }: { kpis?: Kpi[] }) {
  return (
    <BentoTile
      span="4"
      icon="ti-target"
      label="مؤشرات الأداء"
      badge={<Badge tone="green">تقييم المؤسسة</Badge>}
    >
      <div className="kpi-list">
        {kpis!.map((k) => (
          <div className="kpi-item" key={k._id}>
            <div className="kpi-head">
              <span className="kpi-name">{k.indicator}</span>
              <span className="kpi-actual">
                {k.actual} / {k.target}
              </span>
            </div>
            <ProgressBar pct={k.progress} />
            <div className="kpi-meta">
              <Badge tone={KPI_STATUS[k.status].tone}>{KPI_STATUS[k.status].label}</Badge>
              <span>{k.hint}</span>
            </div>
          </div>
        ))}
      </div>
    </BentoTile>
  );
}
