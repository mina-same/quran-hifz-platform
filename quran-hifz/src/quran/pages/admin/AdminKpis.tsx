import { useRef, useState } from "react";
import { useTopbar } from "../../context/useTopbar";
import { usePortal } from "../../context/PortalContext";
import { useKpis, KPI_STATUS, type KpiStatus } from "../../api/kpis";
import { todayKey, shiftDay } from "../../lib/dailyReport";
import { toAr } from "../../../lib/format";
import { cn } from "@/lib/utils";
import { NdAlert, NdBadge, NdEmpty, NdGoalRing, NdProgress, NdSegmented, NdSkeleton } from "@/redesign/components";

/** Token text colour per status (the shared status map carries raw hex). */
const KPI_TEXT: Record<string, string> = {
  achieved: "text-success",
  near: "text-gold-ink",
  below: "text-danger",
  nodata: "text-muted-foreground",
  info: "text-info",
};

/** Bar colour per status (token variants of NdProgress). */
const KPI_BAR: Record<KpiStatus, "brand" | "gold" | "success" | "danger"> = {
  achieved: "success",
  near: "gold",
  below: "danger",
  nodata: "brand",
  info: "brand",
};

/** Period presets; they only set the existing from/to. */
type Preset = "month" | "prev" | "custom";

/**
 * «مؤشرات الأداء» — this month's indicators, computed by the server from real
 * records (attendance, evaluations, daily reports, homework) for the active
 * gender scope. Each card says what is measured and how far it is from target.
 */
export function AdminKpis() {
  const { genderScope } = usePortal();
  const today = todayKey();
  const [from, setFrom] = useState(`${today.slice(0, 7)}-01`);
  const [to, setTo] = useState(today);
  const [preset, setPreset] = useState<Preset>("month");
  const { data: kpis = [], isLoading, error } = useKpis(genderScope, { from, to });
  const reportRef = useRef<HTMLDivElement>(null);
  const [exporting, setExporting] = useState(false);

  /** Saves the period line + KPI cards as one A4 PDF (same libs as the other reports). */
  async function exportPdf() {
    if (!reportRef.current) return;
    setExporting(true);
    try {
      const [{ toJpeg }, { jsPDF }] = await Promise.all([import("html-to-image"), import("jspdf")]);
      const el = reportRef.current;
      const img = await toJpeg(el, { pixelRatio: 2, quality: 0.9, backgroundColor: "#ffffff", cacheBust: true });
      const pdf = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
      const margin = 10;
      const w = pdf.internal.pageSize.getWidth() - margin * 2;
      const h = Math.min((el.offsetHeight / el.offsetWidth) * w, pdf.internal.pageSize.getHeight() - margin * 2);
      pdf.addImage(img, "JPEG", margin, margin, w, h);
      pdf.save(`تقرير مؤشرات الأداء ${from} - ${to}.pdf`);
    } finally {
      setExporting(false);
    }
  }

  useTopbar(
    "ti-target",
    "مؤشرات الأداء",
    <button className="topbar-btn btn-ghost" onClick={exportPdf} disabled={kpis.length === 0 || exporting}>
      <i className="ti ti-file-type-pdf" /> {exporting ? "جارٍ التصدير…" : "تصدير PDF"}
    </button>,
  );

  const counts = {
    achieved: kpis.filter((k) => k.status === "achieved").length,
    near: kpis.filter((k) => k.status === "near").length,
    below: kpis.filter((k) => k.status === "below").length,
  };

  const monthStart = `${today.slice(0, 7)}-01`;
  const prevEnd = shiftDay(monthStart, -1);
  const presetRange: Record<Exclude<Preset, "custom">, [string, string]> = {
    month: [monthStart, today],
    prev: [`${prevEnd.slice(0, 7)}-01`, prevEnd],
  };
  function pickPreset(v: string) {
    const p = v as Preset;
    setPreset(p);
    if (p !== "custom") {
      setFrom(presetRange[p][0]);
      setTo(presetRange[p][1]);
    }
  }
  // Count-only indicators (no target) are shown but not scored.
  const scored = kpis.filter((k) => k.status !== "info").length;
  const nodata = scored - counts.achieved - counts.near - counts.below;
  const ready = !isLoading && !error;

  return (
    <>
      <div className="flex min-w-0 flex-wrap items-center gap-x-4 gap-y-3 rounded-2xl border border-border bg-card p-3 sm:p-4">
        <span className="inline-flex items-center gap-1.5 text-sm font-bold text-muted-foreground">
          <i className="ti ti-calendar" /> الفترة
        </span>
        <NdSegmented
          value={preset}
          onChange={pickPreset}
          options={[
            { value: "month", label: "هذا الشهر" },
            { value: "prev", label: "الشهر الماضي" },
            { value: "custom", label: "مخصص" },
          ]}
        />
        {preset === "custom" && (
          <div className="flex min-w-0 flex-wrap items-center gap-x-4 gap-y-2.5 max-sm:w-full">
            <label className="inline-flex items-center gap-1.5 text-sm font-bold text-muted-foreground max-sm:w-full">من <input className="form-input min-w-0 flex-1 sm:w-40! sm:flex-none" type="date" value={from} max={to} onChange={(e) => e.target.value && setFrom(e.target.value)} /></label>
            <label className="inline-flex items-center gap-1.5 text-sm font-bold text-muted-foreground max-sm:w-full">إلى <input className="form-input min-w-0 flex-1 sm:w-40! sm:flex-none" type="date" value={to} min={from} max={today} onChange={(e) => e.target.value && setTo(e.target.value)} /></label>
          </div>
        )}
      </div>

      <div ref={reportRef} className="flex flex-col gap-5 bg-background">
        <h3 className="text-base font-extrabold">مؤشرات الأداء من {from} إلى {to}</h3>

        {error && <NdAlert tone="danger">تعذّر تحميل المؤشرات</NdAlert>}

        {/* Score: indicators achieved out of the total, with the near / below split beside it. */}
        {isLoading ? (
          <div className="flex flex-col items-center gap-6 rounded-2xl border border-border bg-card p-6 sm:flex-row" aria-hidden="true">
            <NdSkeleton className="size-44 rounded-full" />
            <div className="flex w-full flex-col gap-3">
              <NdSkeleton className="h-5 w-2/5" />
              <NdSkeleton className="h-10 w-full" />
              <NdSkeleton className="h-10 w-full" />
            </div>
          </div>
        ) : ready && kpis.length > 0 ? (
          <section className="flex min-w-0 flex-col items-center gap-6 rounded-2xl border border-border bg-card p-5 sm:flex-row sm:p-6">
            <div className="shrink-0">
              <NdGoalRing value={counts.achieved} target={scored} label="محقق" sub="مؤشر محقق" size={184} />
            </div>
            <div className="flex w-full min-w-0 flex-col gap-3">
              <h4 className="text-lg font-extrabold">
                {toAr(counts.achieved)} من {toAr(scored)} مؤشرات محققة
              </h4>
              <div className="grid grid-cols-1 gap-2.5 min-[400px]:grid-cols-3">
                {(["achieved", "near", "below"] as const).map((s) => (
                  <div key={s} className="flex items-center justify-between gap-2 rounded-xl bg-surface-2 px-3.5 py-2.5">
                    <span className="inline-flex min-w-0 items-center gap-1.5 text-sm font-bold text-muted-foreground">
                      <i className={cn("ti", KPI_STATUS[s].icon, KPI_TEXT[s])} /> {KPI_STATUS[s].label}
                    </span>
                    <b className={cn("text-xl font-extrabold tabular-nums", KPI_TEXT[s])}>{toAr(counts[s])}</b>
                  </div>
                ))}
              </div>
              {nodata > 0 && (
                <span className="text-xs font-bold text-muted-foreground">
                  <i className="ti ti-database-off" /> {KPI_STATUS.nodata.label}: {toAr(nodata)}
                </span>
              )}
              <span className="text-xs font-medium text-muted-foreground">تُحسب تلقائياً من الحضور والتقييمات والتقارير في الفترة المختارة</span>
            </div>
          </section>
        ) : null}

        {/* Indicators: one wide row each — name + hint, actual vs target bar, status. */}
        {isLoading ? (
          <div className="flex flex-col divide-y divide-border rounded-2xl border border-border bg-card" aria-hidden="true">
            {[0, 1, 2, 3, 4].map((i) => (
              <div key={i} className="flex flex-col gap-3 p-5 md:flex-row md:items-center md:gap-6">
                <div className="flex flex-1 flex-col gap-2">
                  <NdSkeleton className="h-4 w-3/5" />
                  <NdSkeleton className="h-3 w-4/5" />
                </div>
                <NdSkeleton className="h-2 w-full md:w-64" />
                <NdSkeleton className="h-6 w-20 rounded-full" />
              </div>
            ))}
          </div>
        ) : ready && kpis.length === 0 ? (
          <div className="rounded-2xl border border-border bg-card">
            <NdEmpty icon="ti-target-off">لا توجد مؤشرات لهذه الفترة</NdEmpty>
          </div>
        ) : ready ? (
          <div className="flex flex-col divide-y divide-border overflow-hidden rounded-2xl border border-border bg-card">
            {kpis.map((k) => {
              const st = KPI_STATUS[k.status];
              return (
                <section key={k._id} className="flex min-w-0 flex-col gap-3 p-4 sm:p-5 md:flex-row md:items-center md:gap-6">
                  <div className="flex min-w-0 flex-1 flex-col gap-1">
                    <h3 className="text-[15px] font-extrabold leading-relaxed">{k.indicator}</h3>
                    <p className="flex gap-1.5 text-xs leading-6 text-muted-foreground">
                      <i className="ti ti-info-circle mt-1" /> {k.hint}
                    </p>
                  </div>
                  <div className="flex w-full min-w-0 flex-col gap-2 md:w-72 md:shrink-0">
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <b className={cn("text-2xl font-extrabold leading-none tabular-nums", KPI_TEXT[k.status])}>{k.actual}</b>
                      {k.target ? (
                        <span className="text-xs font-semibold text-muted-foreground">المستهدف {k.target}</span>
                      ) : (
                        <span className="text-xs font-semibold text-muted-foreground">عدد مرات الرصد في الفترة</span>
                      )}
                    </div>
                    {k.target ? (
                      <NdProgress pct={k.progress} variant={KPI_BAR[k.status]} />
                    ) : (
                      <span className="text-xs text-muted-foreground">بدون مستهدف — رقم للمتابعة فقط</span>
                    )}
                  </div>
                  <span className="shrink-0 whitespace-nowrap md:w-36 md:text-end">
                    <NdBadge tone={st.tone}>
                      <i className={`ti ${st.icon}`} /> {st.label}
                    </NdBadge>
                  </span>
                </section>
              );
            })}
          </div>
        ) : null}
      </div>
    </>
  );
}
