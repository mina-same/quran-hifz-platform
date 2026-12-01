import { useEffect, useMemo, useRef } from "react";
import { cn } from "@/lib/utils";
import { toAr, AR_LOCALE } from "@/lib/format";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { Ti } from "./primitives";

/*
 * Attendance calendar heatmap (خريطة الحضور).
 * - One square per day; colour = attendance RATE (present / enrolled), not a raw
 *   count, so halqas of different sizes compare fairly.
 * - Sequential gold ramp (validated: dataviz validate_palette.js --ordinal, both modes).
 * - Weeks run right→left (RTL); rows are the halqa days السبت…الخميس.
 * - Days without a session are dashed, future days are blank, today is ringed.
 * - Each row ends with that weekday's average; a summary strip sits on top.
 * Dates are bare YYYY-MM-DD and handled in UTC only (see .wolf cerebrum: no
 * local/UTC mixing).
 */

export type NdAttendanceDay = { date: string; present: number; total: number; off?: boolean };

const ROWS = [6, 0, 1, 2, 3, 4]; // Sat … Thu (getUTCDay)
const ROW_LABEL: Record<number, string> = { 6: "السبت", 0: "الأحد", 1: "الاثنين", 2: "الثلاثاء", 3: "الأربعاء", 4: "الخميس" };
const BUCKETS = [
  { max: 0.7, cls: "bg-[var(--nd-seq-1)]", label: "أقل من ٧٠٪" },
  { max: 0.8, cls: "bg-[var(--nd-seq-2)]", label: "٧٠–٧٩٪" },
  { max: 0.9, cls: "bg-[var(--nd-seq-3)]", label: "٨٠–٨٩٪" },
  { max: 1.01, cls: "bg-[var(--nd-seq-4)]", label: "٩٠٪ فأكثر" },
];
const bucket = (r: number) => BUCKETS.find((b) => r < b.max) ?? BUCKETS[3];

const parse = (iso: string) => { const [y, m, d] = iso.split("-").map(Number); return new Date(Date.UTC(y, m - 1, d)); };
const iso = (d: Date) => d.toISOString().slice(0, 10);
const addDays = (d: Date, n: number) => new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() + n));
const pct = (r: number) => `${toAr(Math.round(r * 100))}٪`;
const fmtDay = (d: Date) => new Intl.DateTimeFormat(AR_LOCALE, { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" }).format(d);
const fmtMonth = (d: Date) => new Intl.DateTimeFormat(AR_LOCALE, { month: "short", timeZone: "UTC" }).format(d);

export function NdAttendanceCalendar({ days, today }: { days: NdAttendanceDay[]; today: string }) {
  const scroller = useRef<HTMLDivElement>(null);

  const model = useMemo(() => {
    const byDate = new Map(days.map((d) => [d.date, d]));
    const first = parse(days.reduce((a, d) => (d.date < a ? d.date : a), days[0].date));
    const last = parse(today);
    const start = addDays(first, -((first.getUTCDay() + 1) % 7)); // back to Saturday
    const weeks: { start: Date; cells: { date: Date; key: string; rec?: NdAttendanceDay; future: boolean }[] }[] = [];
    for (let w = start; w <= last; w = addDays(w, 7)) {
      weeks.push({
        start: w,
        cells: ROWS.map((wd) => {
          const date = addDays(w, (wd + 1) % 7);
          const key = iso(date);
          return { date, key, rec: byDate.get(key), future: date > last };
        }),
      });
    }
    const held = days.filter((d) => !d.off && d.total > 0);
    const avg = held.reduce((s, d) => s + d.present / d.total, 0) / Math.max(1, held.length);
    const rowAvg = ROWS.map((wd) => {
      const r = held.filter((d) => parse(d.date).getUTCDay() === wd);
      return r.length ? r.reduce((s, d) => s + d.present / d.total, 0) / r.length : null;
    });
    const best = rowAvg.reduce<{ i: number; v: number }>((b, v, i) => (v !== null && v > b.v ? { i, v } : b), { i: 0, v: -1 });
    const weekAvgs = weeks
      .map((w) => { const r = w.cells.map((c) => c.rec).filter((d): d is NdAttendanceDay => !!d && !d.off && d.total > 0); return r.length ? { w, v: r.reduce((s, d) => s + d.present / d.total, 0) / r.length } : null; })
      .filter((x): x is { w: (typeof weeks)[number]; v: number } => !!x);
    const worst = weekAvgs.reduce((a, b) => (b.v < a.v ? b : a), weekAvgs[0]);
    return { weeks, avg, held: held.length, rowAvg, best, worst };
  }, [days, today]);

  // RTL: newest week is at the far (left) end — show it first on small screens.
  useEffect(() => {
    const el = scroller.current;
    if (el) el.scrollLeft = -el.scrollWidth;
  }, []);

  return (
    <TooltipProvider delayDuration={60}>
      <div className="flex flex-col gap-5">
        {/* Summary */}
        <dl className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="rounded-xl bg-surface-2 px-4 py-3">
            <dt className="text-xs text-muted-foreground">متوسط نسبة الحضور</dt>
            <dd className="mt-0.5 text-2xl font-extrabold tabular-nums">{pct(model.avg)}</dd>
            <dd className="text-xs text-muted-foreground">خلال {toAr(model.held)} يوم حلقة</dd>
          </div>
          <div className="rounded-xl bg-surface-2 px-4 py-3">
            <dt className="text-xs text-muted-foreground">أعلى يوم حضوراً</dt>
            <dd className="mt-0.5 text-2xl font-extrabold">{ROW_LABEL[ROWS[model.best.i]]}</dd>
            <dd className="text-xs text-muted-foreground tabular-nums">بمتوسط {pct(model.best.v)}</dd>
          </div>
          <div className="rounded-xl bg-surface-2 px-4 py-3">
            <dt className="text-xs text-muted-foreground">أضعف أسبوع</dt>
            <dd className="mt-0.5 text-2xl font-extrabold tabular-nums">{model.worst ? pct(model.worst.v) : "—"}</dd>
            <dd className="text-xs text-muted-foreground">{model.worst ? `أسبوع ${new Intl.DateTimeFormat(AR_LOCALE, { day: "numeric", month: "long", timeZone: "UTC" }).format(model.worst.w.start)}` : ""}</dd>
          </div>
        </dl>

        {/* Calendar */}
        <div ref={scroller} className="-mx-1 overflow-x-auto px-1 pb-1">
          <table className="border-separate border-spacing-[4px]" role="grid" aria-label="خريطة الحضور اليومية">
            <thead>
              <tr>
                <th className="sticky right-0 z-10 w-14 bg-card" />
                {model.weeks.map((w, i) => {
                  const m = w.cells[w.cells.length - 1].date.getUTCMonth();
                  const monthOf = (k: number) => model.weeks[k].cells[w.cells.length - 1].date.getUTCMonth();
                  // first label only if the next week is still the same month (avoids two names colliding)
                  const show = i === 0 ? model.weeks.length > 1 && monthOf(1) === m : m !== monthOf(i - 1);
                  return (
                    <th key={i} scope="col" className="relative h-5 p-0">
                      {show && (
                        <span className="absolute start-0 bottom-0 text-[11px] font-bold whitespace-nowrap text-muted-foreground">
                          {fmtMonth(w.cells[w.cells.length - 1].date)}
                        </span>
                      )}
                    </th>
                  );
                })}
                <th scope="col" className="ps-10 text-start align-bottom text-[11px] font-bold whitespace-nowrap text-muted-foreground">متوسط اليوم</th>
              </tr>
            </thead>
            <tbody>
              {ROWS.map((wd, ri) => (
                <tr key={wd}>
                  <th scope="row" className="sticky right-0 z-10 bg-card pe-2 text-start text-xs font-normal whitespace-nowrap text-muted-foreground">{ROW_LABEL[wd]}</th>
                  {model.weeks.map((w) => {
                    const c = w.cells[ri];
                    const isToday = c.key === today;
                    const r = c.rec && !c.rec.off && c.rec.total > 0 ? c.rec.present / c.rec.total : null;
                    const label = c.future
                      ? `${fmtDay(c.date)}: لم يأتِ بعد`
                      : c.rec?.off
                        ? `${fmtDay(c.date)}: لا حلقة`
                        : r === null
                          ? `${fmtDay(c.date)}: لم يُسجَّل الحضور`
                          : `${fmtDay(c.date)}: ${toAr(c.rec!.present)} من ${toAr(c.rec!.total)} (${pct(r)})`;
                    return (
                      <td key={c.key} className="p-0">
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <span
                              tabIndex={c.future ? -1 : 0}
                              aria-label={label}
                              className={cn(
                                "block size-[22px] rounded-[5px] outline-offset-2 transition-transform duration-150 sm:size-6",
                                !c.future && "hover:scale-[1.18]",
                                c.future && "bg-transparent",
                                !c.future && c.rec?.off && "border border-dashed border-input",
                                !c.future && !c.rec && "bg-surface-2",
                                r !== null && bucket(r).cls,
                                isToday && "ring-2 ring-foreground ring-offset-2 ring-offset-card",
                              )}
                            />
                          </TooltipTrigger>
                          <TooltipContent className="font-almarai">
                            <p className="font-bold">{fmtDay(c.date)}</p>
                            <p className="tabular-nums opacity-80">
                              {c.future ? "لم يأتِ بعد" : c.rec?.off ? "لا حلقة" : r === null ? "لم يُسجَّل الحضور" : `${toAr(c.rec!.present)} حاضراً من ${toAr(c.rec!.total)} · ${pct(r)}`}
                            </p>
                          </TooltipContent>
                        </Tooltip>
                      </td>
                    );
                  })}
                  <td className="ps-10 text-xs font-bold whitespace-nowrap tabular-nums">
                    {model.rowAvg[ri] === null ? <span className="text-muted-foreground">—</span> : pct(model.rowAvg[ri]!)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Legend */}
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-border pt-4 text-xs text-muted-foreground">
          {BUCKETS.map((b) => (
            <span key={b.label} className="flex items-center gap-1.5"><span className={cn("size-3.5 rounded-[4px]", b.cls)} />{b.label}</span>
          ))}
          <span className="flex items-center gap-1.5"><span className="size-3.5 rounded-[4px] border border-dashed border-input" />لا حلقة</span>
          <span className="flex items-center gap-1.5"><span className="size-3.5 rounded-[4px] bg-surface-2" />لم يُسجَّل</span>
          <span className="flex items-center gap-1.5"><span className="size-3.5 rounded-[4px] ring-2 ring-foreground ring-offset-1 ring-offset-card" />اليوم</span>
          <span className="ms-auto flex items-center gap-1"><Ti name="ti-info-circle" />النسبة = الحاضرون ÷ المسجلون في الحلقة</span>
        </div>
      </div>
    </TooltipProvider>
  );
}
