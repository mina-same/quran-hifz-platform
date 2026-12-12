import { useId } from "react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart,
  RadialBar,
  RadialBarChart,
  XAxis,
  YAxis,
  LabelList,
  Cell,
} from "recharts";
import { cn } from "@/lib/utils";
import { toAr } from "@/lib/format";
import { ChartContainer, ChartLegend, ChartLegendContent, ChartTooltip, ChartTooltipContent, type ChartConfig } from "@/components/ui/chart";
import { Tooltip, TooltipContent, TooltipTrigger, TooltipProvider } from "@/components/ui/tooltip";
import { Ti } from "./primitives";

/*
 * Charts — shadcn Chart (recharts) in the brand.
 * Palette validated with the dataviz validator (light vs #fff, dark vs #141414):
 *   series-1 burgundy · series-2 gold · series-3 blue · series-4 teal — fixed order, never cycled.
 *   seq-1…4 = one gold hue, light→dark (heatmaps / magnitude).
 * Rules kept: one y-axis, 2px lines, rounded bar ends on the baseline, 2px
 * surface gaps between stacked segments, recessive grid, tooltip on every chart,
 * legend for ≥2 series. RTL: time runs right→left, the value axis sits on the right.
 */

const SERIES = ["var(--nd-series-1)", "var(--nd-series-2)", "var(--nd-series-3)", "var(--nd-series-4)"];
const tick = { fill: "var(--muted-foreground)", fontSize: 12, fontFamily: "var(--font-almarai)" };
const arNum = (v: number | string) => toAr(typeof v === "number" ? Math.round(v * 10) / 10 : v);
const grid = <CartesianGrid vertical={false} stroke="var(--nd-grid)" strokeDasharray="0" />;

function arTooltip(unit = "") {
  return (
    <ChartTooltip
      cursor={{ stroke: "var(--border)", strokeWidth: 1 }}
      content={
        <ChartTooltipContent
          className="min-w-36 rounded-xl border-border font-almarai"
          formatter={(value, name, item) => (
            <div className="flex w-full items-center gap-2">
              <span className="size-2.5 shrink-0 rounded-[3px]" style={{ background: item.color ?? item.payload?.fill }} />
              <span className="text-muted-foreground">{name}</span>
              <span className="ms-auto font-bold text-foreground tabular-nums">{arNum(value as number)}{unit}</span>
            </div>
          )}
        />
      }
    />
  );
}

/* ── Area: one measure over time (attendance trend) ───────── */
export function NdAreaTrend({
  data,
  xKey,
  yKey,
  label,
  unit = "",
  height = 240,
  domain,
}: {
  data: Record<string, string | number>[];
  xKey: string;
  yKey: string;
  label: string;
  unit?: string;
  height?: number;
  domain?: [number, number];
}) {
  const gid = useId().replace(/:/g, "");
  const config = { [yKey]: { label, color: SERIES[0] } } satisfies ChartConfig;
  return (
    <ChartContainer config={config} className="w-full" style={{ height }}>
      <AreaChart data={data} margin={{ top: 8, right: 4, left: 4, bottom: 0 }}>
        <defs>
          <linearGradient id={gid} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={`var(--color-${yKey})`} stopOpacity={0.28} />
            <stop offset="100%" stopColor={`var(--color-${yKey})`} stopOpacity={0} />
          </linearGradient>
        </defs>
        {grid}
        <XAxis dataKey={xKey} reversed tickLine={false} axisLine={false} tick={tick} tickMargin={8} />
        <YAxis orientation="right" domain={domain} tickLine={false} axisLine={false} tick={tick} width={36} tickFormatter={(v) => `${arNum(v)}${unit}`} />
        {arTooltip(unit)}
        <Area dataKey={yKey} name={label} type="monotone" stroke={`var(--color-${yKey})`} strokeWidth={2} fill={`url(#${gid})`} activeDot={{ r: 5, strokeWidth: 2, stroke: "var(--card)" }} />
      </AreaChart>
    </ChartContainer>
  );
}

/* ── Multi-line: same measure for 2–4 entities (halqa scores) ── */
export function NdLineCompare({
  data,
  xKey,
  series,
  unit = "",
  height = 260,
  domain,
}: {
  data: Record<string, string | number>[];
  xKey: string;
  series: { key: string; label: string }[];
  unit?: string;
  height?: number;
  domain?: [number, number];
}) {
  const config = Object.fromEntries(series.map((s, i) => [s.key, { label: s.label, color: SERIES[i] }])) as ChartConfig;
  return (
    <ChartContainer config={config} className="w-full" style={{ height }}>
      <LineChart data={data} margin={{ top: 8, right: 4, left: 4, bottom: 0 }}>
        {grid}
        <XAxis dataKey={xKey} reversed tickLine={false} axisLine={false} tick={tick} tickMargin={8} />
        <YAxis orientation="right" domain={domain} tickLine={false} axisLine={false} tick={tick} width={36} tickFormatter={(v) => `${arNum(v)}${unit}`} />
        {arTooltip(unit)}
        <ChartLegend content={<ChartLegendContent className="gap-5 pt-3 font-almarai" />} />
        {series.map((s) => (
          <Line
            key={s.key}
            dataKey={s.key}
            name={s.label}
            type="monotone"
            stroke={`var(--color-${s.key})`}
            strokeWidth={2}
            dot={false}
            activeDot={{ r: 5, strokeWidth: 2, stroke: "var(--card)" }}
          />
        ))}
      </LineChart>
    </ChartContainer>
  );
}

/* ── Bars: magnitude per category (pages memorised per halqa) ── */
export function NdBarRank({
  data,
  xKey,
  yKey,
  label,
  unit = "",
  height = 260,
  highlight,
}: {
  data: Record<string, string | number>[];
  xKey: string;
  yKey: string;
  label: string;
  unit?: string;
  height?: number;
  /** category to emphasise; the rest recede */
  highlight?: string;
}) {
  const config = { [yKey]: { label, color: SERIES[0] } } satisfies ChartConfig;
  return (
    <ChartContainer config={config} className="w-full" style={{ height }}>
      <BarChart data={data} margin={{ top: 20, right: 4, left: 4, bottom: 0 }} barCategoryGap="28%">
        {grid}
        <XAxis dataKey={xKey} reversed tickLine={false} axisLine={false} tick={tick} tickMargin={8} interval={0} />
        <YAxis orientation="right" tickLine={false} axisLine={false} tick={tick} width={36} tickFormatter={(v) => arNum(v)} />
        <ChartTooltip cursor={{ fill: "var(--nd-surface-2)" }} content={<ChartTooltipContent className="rounded-xl font-almarai" formatter={(v) => <span className="font-bold tabular-nums">{arNum(v as number)}{unit} {label}</span>} hideIndicator />} />
        <Bar dataKey={yKey} name={label} radius={[4, 4, 0, 0]} maxBarSize={44}>
          {highlight !== undefined && (
            <LabelList
              dataKey={yKey}
              position="top"
              content={(p) => {
                const { x, y, width, value, index } = p as { x: number; y: number; width: number; value: number; index: number };
                if (data[index]?.[xKey] !== highlight) return null;
                return <text x={x + width / 2} y={y - 6} textAnchor="middle" className="fill-foreground text-xs font-bold">{arNum(value)}</text>;
              }}
            />
          )}
          {data.map((d) => (
            // highlight one bar, others recede to a lighter step of the same hue
            <Cell key={String(d[xKey])} fill="var(--nd-series-1)" fillOpacity={highlight === undefined || d[xKey] === highlight ? 1 : 0.38} />
          ))}
        </Bar>
      </BarChart>
    </ChartContainer>
  );
}

/* ── Stacked bars: attendance status per day (status colours + icons in legend) ── */
export function NdStackedStatus({
  data,
  xKey,
  height = 260,
}: {
  data: { [k: string]: string | number; present: number; late: number; absent: number }[];
  xKey: string;
  height?: number;
}) {
  const config = {
    present: { label: "حاضر", color: "var(--nd-success)", icon: () => <Ti name="ti-circle-check" className="text-success" /> },
    late: { label: "متأخر", color: "var(--nd-warning)", icon: () => <Ti name="ti-clock" className="text-warning" /> },
    absent: { label: "غائب", color: "var(--nd-danger)", icon: () => <Ti name="ti-circle-x" className="text-danger" /> },
  } satisfies ChartConfig;
  return (
    <ChartContainer config={config} className="w-full" style={{ height }}>
      <BarChart data={data} margin={{ top: 8, right: 4, left: 4, bottom: 0 }} barCategoryGap="30%">
        {grid}
        <XAxis dataKey={xKey} reversed tickLine={false} axisLine={false} tick={tick} tickMargin={8} />
        <YAxis orientation="right" tickLine={false} axisLine={false} tick={tick} width={30} tickFormatter={(v) => arNum(v)} />
        {arTooltip()}
        <ChartLegend content={<ChartLegendContent className="gap-5 pt-3 font-almarai" />} />
        <Bar dataKey="present" name="حاضر" stackId="a" fill="var(--color-present)" stroke="var(--card)" strokeWidth={2} />
        <Bar dataKey="late" name="متأخر" stackId="a" fill="var(--color-late)" stroke="var(--card)" strokeWidth={2} />
        <Bar dataKey="absent" name="غائب" stackId="a" fill="var(--color-absent)" stroke="var(--card)" strokeWidth={2} radius={[4, 4, 0, 0]} />
      </BarChart>
    </ChartContainer>
  );
}

/* ── Radar: one student's skill profile ───────────────────── */
export function NdSkillRadar({ data, height = 260, max = 100 }: { data: { skill: string; value: number }[]; height?: number; max?: number }) {
  const config = { value: { label: "الدرجة", color: SERIES[0] } } satisfies ChartConfig;
  return (
    <ChartContainer config={config} className="mx-auto aspect-square w-full" style={{ maxHeight: height }}>
      <RadarChart data={data} outerRadius="72%">
        <PolarGrid stroke="var(--nd-grid)" />
        <PolarAngleAxis dataKey="skill" tick={{ ...tick, fill: "var(--foreground)" }} />
        <PolarRadiusAxis domain={[0, max]} tick={false} axisLine={false} />
        {arTooltip()}
        <Radar dataKey="value" name="الدرجة" stroke="var(--color-value)" strokeWidth={2} fill="var(--color-value)" fillOpacity={0.18} dot={{ r: 4, fill: "var(--color-value)", strokeWidth: 2, stroke: "var(--card)" }} />
      </RadarChart>
    </ChartContainer>
  );
}

/* ── Radial goal: a single number against a target ────────── */
export function NdGoalRing({ value, target, label, sub, size = 200 }: { value: number; target: number; label: string; sub?: string; size?: number }) {
  const pct = Math.max(0, Math.min(100, (value / target) * 100));
  const config = { pct: { label, color: SERIES[1] } } satisfies ChartConfig;
  return (
    <div className="relative mx-auto" style={{ width: size, height: size }}>
      <ChartContainer config={config} className="aspect-square h-full w-full">
        <RadialBarChart data={[{ name: label, pct, fill: "var(--color-pct)" }]} startAngle={90} endAngle={-270} innerRadius="80%" outerRadius="100%" barSize={14}>
          <PolarAngleAxis type="number" domain={[0, 100]} tick={false} axisLine={false} />
          <RadialBar dataKey="pct" cornerRadius={12} background={{ fill: "var(--nd-surface-2)" }} />
        </RadialBarChart>
      </ChartContainer>
      <div className="pointer-events-none absolute inset-0 grid place-content-center text-center">
        <span className="text-3xl font-extrabold tabular-nums">{toAr(value)}<span className="text-base font-bold text-muted-foreground"> / {toAr(target)}</span></span>
        <span className="text-xs text-muted-foreground">{sub ?? label}</span>
      </div>
    </div>
  );
}

/* ── Sparkline stat: a KPI with its recent trend ──────────── */
/** `up` omitted = a plain count: muted caption, no arrow. */
export function NdSparkStat({ label, value, delta, up, data, icon }: { label: string; value: string; delta: string; up?: boolean; data: number[]; icon: string }) {
  const series = data.map((v, i) => ({ i, v }));
  const config = { v: { label, color: up ? SERIES[3] : SERIES[0] } } satisfies ChartConfig;
  return (
    <div className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-5">
      <div className="flex items-center gap-2 text-[13px] text-muted-foreground">
        <Ti name={icon} className="text-base text-gold-ink" />
        {label}
      </div>
      <div className="flex items-end justify-between gap-3">
        <div>
          <div className="text-3xl leading-none font-extrabold tabular-nums">{value}</div>
          <span className={cn("mt-2 inline-flex items-center gap-1 text-xs font-bold", up === undefined ? "text-muted-foreground" : up ? "text-success" : "text-danger")}>
            {up !== undefined && <Ti name={up ? "ti-arrow-up-left" : "ti-arrow-down-left"} />}
            {delta}
          </span>
        </div>
        <ChartContainer config={config} className="h-12 w-28">
          <LineChart data={series} margin={{ top: 4, right: 2, left: 2, bottom: 4 }}>
            <XAxis dataKey="i" hide reversed />
            <YAxis hide domain={["dataMin", "dataMax"]} />
            <ChartTooltip cursor={false} content={<ChartTooltipContent hideLabel hideIndicator className="font-almarai" formatter={(v) => <b className="tabular-nums">{arNum(v as number)}</b>} />} />
            <Line dataKey="v" type="monotone" stroke="var(--color-v)" strokeWidth={2} dot={false} />
          </LineChart>
        </ChartContainer>
      </div>
    </div>
  );
}

/* ── Juz grid: 30 cells for a student's Quran progress ────── */
/** `ranges` (juz → its start/end as text) switches to the detailed layout:
 *  one tile per juz showing where it starts and ends in the mushaf. */
export function NdJuzGrid({ done, current, review = [], ranges }: { done: number[]; current?: number | number[]; review?: number[]; ranges?: Record<number, { from: string; to: string }> }) {
  const currents = Array.isArray(current) ? current : current !== undefined ? [current] : [];
  const stateOf = (j: number) => (done.includes(j) ? (review.includes(j) ? "review" : "done") : currents.includes(j) ? "current" : "todo");
  const TEXT = { done: "محفوظ", review: "يحتاج مراجعة", current: "يحفظه الآن", todo: "لم يبدأ" } as const;
  const legend = (
    <div className="flex flex-wrap gap-4 text-xs text-muted-foreground">
      <span className="flex items-center gap-1.5"><span className="size-3 rounded bg-primary" />محفوظ</span>
      {review.length > 0 && <span className="flex items-center gap-1.5"><span className="size-3 rounded bg-warning-soft ring-1 ring-warning/50" />يحتاج مراجعة</span>}
      <span className="flex items-center gap-1.5"><span className="size-3 rounded bg-secondary ring-2 ring-gold-400" />يحفظه الآن</span>
      <span className="flex items-center gap-1.5"><span className="size-3 rounded bg-surface-2" />لم يبدأ</span>
    </div>
  );
  if (ranges) {
    return (
      <div className="flex flex-col gap-4">
        <ol className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
          {Array.from({ length: 30 }, (_, i) => i + 1).map((j) => {
            const state = stateOf(j);
            const r = ranges[j];
            return (
              <li
                key={j}
                aria-label={`الجزء ${toAr(j)}: ${TEXT[state]}`}
                className={cn(
                  "flex flex-col gap-1.5 rounded-xl p-3 text-xs",
                  state === "done" && "bg-primary text-primary-foreground",
                  state === "review" && "bg-warning-soft text-warning ring-1 ring-warning/50",
                  state === "current" && "bg-secondary text-gold-ink ring-2 ring-gold-400",
                  state === "todo" && "bg-surface-2 text-muted-foreground",
                )}
              >
                <span className="flex items-center justify-between gap-2">
                  <b className="text-sm font-extrabold">الجزء {toAr(j)}</b>
                  {state !== "todo" && <span className="text-[10px] font-bold opacity-80">{TEXT[state]}</span>}
                </span>
                {r && (
                  <span className="flex flex-col leading-5">
                    <span><span className="opacity-60">من </span><b className="font-bold">{r.from}</b></span>
                    <span><span className="opacity-60">إلى </span><b className="font-bold">{r.to}</b></span>
                  </span>
                )}
              </li>
            );
          })}
        </ol>
        {legend}
      </div>
    );
  }
  return (
    <TooltipProvider delayDuration={80}>
      <div className="flex flex-col gap-3">
        <div className="grid max-w-2xl grid-cols-10 gap-1.5">
          {Array.from({ length: 30 }, (_, i) => i + 1).map((j) => {
            const state = stateOf(j);
            const text = TEXT[state];
            return (
              <Tooltip key={j}>
                <TooltipTrigger asChild>
                  <span
                    tabIndex={0}
                    aria-label={`الجزء ${toAr(j)}: ${text}`}
                    className={cn(
                      "grid aspect-square place-items-center rounded-lg text-[11px] font-bold tabular-nums transition-transform hover:scale-110",
                      state === "done" && "bg-primary text-primary-foreground",
                      state === "review" && "bg-warning-soft text-warning ring-1 ring-warning/50",
                      state === "current" && "bg-secondary text-gold-ink ring-2 ring-gold-400",
                      state === "todo" && "bg-surface-2 text-muted-foreground",
                    )}
                  >
                    {toAr(j)}
                  </span>
                </TooltipTrigger>
                <TooltipContent className="font-almarai">الجزء {toAr(j)}: {text}</TooltipContent>
              </Tooltip>
            );
          })}
        </div>
        {legend}
      </div>
    </TooltipProvider>
  );
}
