import type { ReactNode } from "react";
import { Cell, Pie, PieChart } from "recharts";
import { cn } from "@/lib/utils";
import { toAr } from "@/lib/format";
import { ChartContainer, ChartTooltip, ChartTooltipContent, type ChartConfig } from "@/components/ui/chart";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Input } from "@/components/ui/input";
import { NdAvatar, NdBadge, NdEmpty, NdProgress, Ti, type NdTone } from "./primitives";
import { fieldCls } from "./forms";

/* ── Leaderboard (replaces common/Leaderboard.tsx — same props) ── */
export type NdLeaderRow = {
  id: string;
  name: string;
  subtitle?: string;
  meter: number;
  display: string;
  reason?: { tone: NdTone | "green" | "red" | "blue" | "brown" | "gray"; text: string };
};

const RANK = [
  "bg-gradient-to-br from-gold-300 to-gold-500 text-burgundy-950",
  "bg-[#e4e1dc] text-[#4a4440] dark:bg-[#4d3a3f] dark:text-[#eee4e2]",
  "bg-[#e9d2bf] text-[#6b4426] dark:bg-[#5c3a2c] dark:text-[#f0d9c6]",
];

export function NdLeaderboard({
  rows,
  variant = "leader",
  emptyText = "لا يوجد بيانات",
  emptyIcon = "ti-mood-empty",
}: {
  rows: NdLeaderRow[];
  variant?: "leader" | "watch";
  emptyText?: string;
  emptyIcon?: string;
}) {
  if (rows.length === 0) return <NdEmpty icon={emptyIcon}>{emptyText}</NdEmpty>;
  return (
    <ol className="flex flex-col gap-1">
      {rows.map((r, i) => (
        <li
          key={r.id}
          className="grid grid-cols-[30px_40px_minmax(0,1fr)] items-center gap-3 rounded-xl px-2 py-2.5 transition-colors hover:bg-surface-2 sm:grid-cols-[30px_40px_minmax(0,1fr)_minmax(120px,32%)]"
        >
          <span
            className={cn(
              "grid size-[30px] place-items-center rounded-full text-[13px] font-extrabold tabular-nums",
              variant === "watch" ? "bg-danger-soft text-danger" : (RANK[i] ?? "bg-surface-2 text-muted-foreground"),
            )}
          >
            {variant === "leader" ? toAr(i + 1) : <Ti name="ti-alert-triangle" />}
          </span>
          <NdAvatar name={r.name} />
          <div className="min-w-0">
            <div className="truncate text-sm font-bold">{r.name}</div>
            {r.subtitle && <div className="truncate text-xs text-muted-foreground">{r.subtitle}</div>}
            {r.reason && <div className="mt-1"><NdBadge tone={r.reason.tone}>{r.reason.text}</NdBadge></div>}
          </div>
          <div className="col-span-3 flex items-center gap-2.5 sm:col-span-1">
            <NdProgress pct={r.meter} variant={variant === "watch" ? "danger" : "brand"} className="h-1.5 flex-1" />
            <span className="min-w-10 text-left text-[13px] font-extrabold text-brand tabular-nums">{r.display}</span>
          </div>
        </li>
      ))}
    </ol>
  );
}

/* ── Honor board (replaces common/HonorBoard.tsx — same props) ──
 * The podium steps are mihrab arches: the one place the system lets the
 * logo's arch carry a whole component. */
export type NdHonorRow = { id: string; name: string; subtitle?: string; display: string };
const PODIUM = [
  { icon: "ti-crown", h: "h-28", step: "bg-gradient-to-b from-burgundy-600 to-burgundy-800 text-gold-300 dark:from-gold-400 dark:to-gold-600 dark:text-burgundy-950" },
  { icon: "ti-medal", h: "h-20", step: "bg-gradient-to-b from-gold-200 to-gold-100 text-gold-700 dark:from-[#4a2d35] dark:to-[#33202a] dark:text-gold-300" },
  { icon: "ti-medal-2", h: "h-14", step: "bg-gradient-to-b from-gold-200 to-gold-100 text-gold-700 dark:from-[#4a2d35] dark:to-[#33202a] dark:text-gold-300" },
];

export function NdHonorBoard({ rows, emptyText = "لا توجد بيانات كافية بعد" }: { rows: NdHonorRow[]; emptyText?: string }) {
  const top3 = rows.slice(0, 3);
  if (top3.length === 0) return <NdEmpty icon="ti-award">{emptyText}</NdEmpty>;
  const order = [top3[1], top3[0], top3[2]];
  return (
    <div className="grid grid-cols-3 items-end gap-3 pt-2">
      {order.map((row, i) => {
        if (!row) return <div key={`gap-${i}`} />;
        const rank = top3.indexOf(row);
        const p = PODIUM[rank];
        return (
          <div key={row.id} className="flex flex-col items-center gap-1 text-center">
            <Ti name={p.icon} className={cn("text-gold-500", rank === 0 ? "text-[28px]" : "text-[22px]")} />
            <NdAvatar
              name={row.name}
              className={cn(rank === 0 ? "size-16 border-[3px] border-gold-400 [&>span]:bg-deep [&>span]:text-gold-200" : "size-12")}
            />
            <div className="mt-1.5 text-sm font-extrabold">{row.name}</div>
            {row.subtitle && <div className="text-xs text-muted-foreground">{row.subtitle}</div>}
            <div className="text-[13px] font-extrabold text-gold-ink tabular-nums">{row.display}</div>
            <div className={cn("arch-top mt-2 grid w-full place-items-center rounded-b-md text-2xl font-extrabold", p.h, p.step)}>
              <span className="mt-3">{toAr(rank + 1)}</span>
            </div>
          </div>
        );
      })}
    </div>
  );
}

/* ── Donut — shadcn Chart + recharts (replaces common/Donut.tsx) ── */
export type NdSlice = { name: string; value: number; color: string };

export function NdDonut({
  data,
  centerNum,
  centerSub,
  size = 180,
  emptyText = "لا توجد بيانات",
  showLegend = true,
}: {
  data: NdSlice[];
  centerNum?: string;
  centerSub?: string;
  size?: number;
  emptyText?: string;
  showLegend?: boolean;
}) {
  const total = data.reduce((s, d) => s + d.value, 0);
  if (total === 0) return <NdEmpty icon="ti-chart-donut">{emptyText}</NdEmpty>;
  const config: ChartConfig = Object.fromEntries(data.map((d) => [d.name, { label: d.name, color: d.color }]));
  return (
    <div className="flex flex-wrap items-center gap-6">
      <div className="relative shrink-0" style={{ width: size, height: size }}>
        <ChartContainer config={config} className="aspect-square h-full w-full">
          <PieChart>
            <ChartTooltip cursor={false} content={<ChartTooltipContent hideLabel />} />
            <Pie data={data} dataKey="value" nameKey="name" innerRadius="70%" outerRadius="100%" paddingAngle={data.length > 1 ? 2 : 0} stroke="none" startAngle={90} endAngle={-270}>
              {data.map((d) => <Cell key={d.name} fill={d.color} />)}
            </Pie>
          </PieChart>
        </ChartContainer>
        {(centerNum || centerSub) && (
          <div className="pointer-events-none absolute inset-0 grid place-content-center text-center">
            {centerNum && <div className="text-[28px] leading-tight font-extrabold tabular-nums">{centerNum}</div>}
            {centerSub && <div className="text-xs text-muted-foreground">{centerSub}</div>}
          </div>
        )}
      </div>
      {showLegend && (
        <ul className="flex min-w-40 flex-col gap-2 text-[13px]">
          {data.map((d) => (
            <li key={d.name} className="flex items-center gap-2 text-muted-foreground">
              <span className="size-2.5 rounded-[3px]" style={{ background: d.color }} />
              {d.name}
              <b className="ms-auto ps-4 text-foreground tabular-nums">{toAr(d.value)}</b>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/* ── Table — shadcn Table (replaces .data-table + common/TableTools.tsx) ── */
export type NdColumn<T> = { key: string; header: ReactNode; render: (row: T) => ReactNode; className?: string };

export function NdTable<T extends { id: string }>({ columns, rows, empty = "لا توجد سجلات" }: { columns: NdColumn<T>[]; rows: T[]; empty?: ReactNode }) {
  return (
    <div className="overflow-hidden rounded-2xl border border-border bg-card">
      <Table>
        <TableHeader>
          <TableRow className="border-border bg-surface-2 hover:bg-surface-2">
            {columns.map((c) => (
              <TableHead key={c.key} className={cn("h-11 text-start text-xs font-bold text-muted-foreground", c.className)}>{c.header}</TableHead>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.length === 0 ? (
            <TableRow><TableCell colSpan={columns.length}><NdEmpty icon="ti-table-off">{empty}</NdEmpty></TableCell></TableRow>
          ) : (
            rows.map((r) => (
              <TableRow key={r.id} className="border-border hover:bg-gold-50 dark:hover:bg-surface-2">
                {columns.map((c) => <TableCell key={c.key} className={cn("py-3 text-start", c.className)}>{c.render(r)}</TableCell>)}
              </TableRow>
            ))
          )}
        </TableBody>
      </Table>
    </div>
  );
}

export function NdPersonCell({ name, sub }: { name: string; sub?: string }) {
  return (
    <div className="flex items-center gap-2.5">
      <NdAvatar name={name} className="size-8 [&>span]:text-xs" />
      <div>
        <div className="font-bold">{name}</div>
        {sub && <div className="text-xs text-muted-foreground">{sub}</div>}
      </div>
    </div>
  );
}

export function NdSearch({ value, onChange, placeholder = "بحث" }: { value: string; onChange: (v: string) => void; placeholder?: string }) {
  return (
    <div className="relative w-full max-w-xs">
      <Ti name="ti-search" className="absolute top-1/2 right-3.5 -translate-y-1/2 text-lg text-muted-foreground" />
      <Input type="search" value={value} placeholder={placeholder} aria-label={placeholder} onChange={(e) => onChange(e.target.value)} className={cn(fieldCls, "pr-10")} />
    </div>
  );
}

/* ── Pagination (replaces common/Pagination.tsx) ──────────── */
export function NdPagination({ page, pages, onChange }: { page: number; pages: number; onChange: (p: number) => void }) {
  if (pages <= 1) return null;
  const nums = Array.from({ length: pages }, (_, i) => i + 1).filter((n) => n === 1 || n === pages || Math.abs(n - page) <= 1);
  const btn = "grid h-9 min-w-9 place-items-center rounded-lg border border-border bg-card px-2 text-[13px] font-bold text-muted-foreground transition-colors hover:border-gold-400 hover:text-foreground disabled:opacity-40";
  return (
    <nav className="flex items-center gap-1.5" aria-label="الصفحات">
      <button type="button" className={btn} disabled={page === 1} onClick={() => onChange(page - 1)} aria-label="الصفحة السابقة">
        <Ti name="ti-chevron-left" />
      </button>
      {nums.map((n, i) => (
        <span key={n} className="contents">
          {i > 0 && n - nums[i - 1] > 1 && <span className="px-1 text-muted-foreground">…</span>}
          <button
            type="button"
            className={cn(btn, n === page && "border-primary bg-primary text-primary-foreground hover:text-primary-foreground")}
            aria-current={n === page ? "page" : undefined}
            onClick={() => onChange(n)}
          >
            {toAr(n)}
          </button>
        </span>
      ))}
      <button type="button" className={btn} disabled={page === pages} onClick={() => onChange(page + 1)} aria-label="الصفحة التالية">
        <Ti name="ti-chevron-right" />
      </button>
    </nav>
  );
}
