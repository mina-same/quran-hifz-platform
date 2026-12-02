import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from "recharts";
import { toAr, pct } from "../../../../lib/format";
import { Badge } from "../Badge";
import { BentoTile } from "../BentoTile";
import { NdEmpty } from "@/redesign/components";
import { TIER_TONE, type tierOf } from "./helpers";
import type { useReportsDashboardData } from "./useReportsDashboardData";

type Data = ReturnType<typeof useReportsDashboardData>;
type EvalStats = NonNullable<Data["evalStats"]>;

/** Hero: huge headline number + sparkline + trend delta. */
export function HeroTile({
  evalStats,
  halfSplit,
  trendData,
  tier,
}: Pick<Data, "halfSplit" | "trendData"> & {
  evalStats: EvalStats;
  tier: ReturnType<typeof tierOf> | null;
}) {
  return (
    <BentoTile span="2" tall className="bento-hero">
      <div className="hero-eyebrow">الأداء العام</div>
      <div className="hero-number-row">
        <span className="hero-number">{toAr(evalStats.avgTotal)}</span>
        <span className="hero-number-max">٪</span>
        {tier && <Badge tone={TIER_TONE[tier]}>{tier}</Badge>}
      </div>
      {halfSplit && Math.abs(halfSplit.total) >= 1 && (
        <div className={`hero-delta ${halfSplit.total > 0 ? "up" : "down"}`}>
          <i className={`ti ${halfSplit.total > 0 ? "ti-trending-up" : "ti-trending-down"}`} />
          {toAr(Math.round(Math.abs(halfSplit.total)))} نقطة مئوية عن الفترة السابقة
        </div>
      )}
      <div className="hero-spark">
        <ResponsiveContainer width="100%" height={56}>
          <AreaChart data={trendData}>
            <defs>
              <linearGradient id="heroSparkFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="var(--gold)" stopOpacity={0.35} />
                <stop offset="100%" stopColor="var(--gold)" stopOpacity={0} />
              </linearGradient>
            </defs>
            <Area
              type="monotone"
              dataKey="avg"
              stroke="var(--gold)"
              strokeWidth={2}
              fill="url(#heroSparkFill)"
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
      <div className="hero-meta">{toAr(evalStats.sessions)} جلسة تقييم مسجّلة</div>
    </BentoTile>
  );
}

/** Rubric breakdown: 4 standalone bento tiles. */
export function DimTiles({
  evalStats,
  halfSplit,
}: Pick<Data, "halfSplit"> & { evalStats: EvalStats }) {
  return (
    <>
      {evalStats.dims.map((d) => {
        const delta = halfSplit ? d.delta : 0;
        const showDelta = halfSplit && Math.abs(delta) >= 1;
        return (
          <BentoTile key={d.label} icon={d.icon} label={d.label}>
            <div className="metric-tile-val" style={{ color: d.color }}>
              {pct(d.pctVal)}
            </div>
            <div className="metric-tile-bar">
              <div
                className="metric-tile-fill"
                style={{ width: `${d.pctVal}%`, background: d.color }}
              />
            </div>
            {showDelta && (
              <div className={`metric-tile-delta ${delta > 0 ? "up" : "down"}`}>
                <i className={`ti ${delta > 0 ? "ti-arrow-up-right" : "ti-arrow-down-right"}`} />
              </div>
            )}
          </BentoTile>
        );
      })}
    </>
  );
}

/** Trend: full-width gradient area chart. */
export function TrendTile({ trendData }: Pick<Data, "trendData">) {
  return (
    <BentoTile span="4" icon="ti-trending-up" label="تطور متوسط التقييم عبر الزمن">
      {trendData.length < 2 ? (
        <NdEmpty icon="ti-chart-line">يلزم أكثر من جلسة تقييم واحدة لعرض الاتجاه</NdEmpty>
      ) : (
        <ResponsiveContainer width="100%" height={220}>
          <AreaChart data={trendData}>
            <defs>
              <linearGradient id="trendAreaFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="var(--green)" stopOpacity={0.28} />
                <stop offset="100%" stopColor="var(--green)" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid stroke="var(--border)" vertical={false} />
            <XAxis
              dataKey="date"
              fontSize={11}
              stroke="var(--text3)"
              tick={{ fill: "var(--text2)" }}
            />
            <YAxis
              domain={[0, 100]}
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
              formatter={(v: number) => [toAr(Number(v)), "متوسط التقييم"]}
            />
            <Area
              type="monotone"
              dataKey="avg"
              stroke="var(--green)"
              strokeWidth={2}
              fill="url(#trendAreaFill)"
              dot={{ r: 4, fill: "var(--green)", stroke: "var(--surface)", strokeWidth: 2 }}
            />
          </AreaChart>
        </ResponsiveContainer>
      )}
    </BentoTile>
  );
}
