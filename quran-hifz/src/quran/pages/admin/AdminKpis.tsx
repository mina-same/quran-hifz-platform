import { useRef, useState } from "react";
import { useTopbar } from "../../context/useTopbar";
import { usePortal } from "../../context/PortalContext";
import { Badge } from "../../components/common/Badge";
import { ProgressBar } from "../../components/common/ProgressBar";
import { useKpis, KPI_STATUS } from "../../api/kpis";
import { todayKey } from "../../lib/dailyReport";
import { toAr } from "../../../lib/format";
import { cn } from "@/lib/utils";
import { NdAlert, NdSkeleton } from "@/redesign/components";

/** Token text colour per status (the shared status map carries raw hex). */
const KPI_TEXT: Record<string, string> = {
  achieved: "text-success",
  near: "text-gold-ink",
  below: "text-danger",
  nodata: "text-muted-foreground",
};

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

  return (
    <>
      <div className="card flex flex-wrap items-center gap-x-4 gap-y-2.5">
        <label className="inline-flex items-center gap-1.5 text-sm font-bold text-muted-foreground max-sm:w-full">من <input className="form-input min-w-0 flex-1 sm:w-40! sm:flex-none" type="date" value={from} max={to} onChange={(e) => e.target.value && setFrom(e.target.value)} /></label>
        <label className="inline-flex items-center gap-1.5 text-sm font-bold text-muted-foreground max-sm:w-full">إلى <input className="form-input min-w-0 flex-1 sm:w-40! sm:flex-none" type="date" value={to} min={from} max={today} onChange={(e) => e.target.value && setTo(e.target.value)} /></label>
      </div>
      <div ref={reportRef} className="flex flex-col gap-5 bg-background">
      <h3 className="text-base font-extrabold">مؤشرات الأداء من {from} إلى {to}</h3>
      {!isLoading && !error && kpis.length > 0 && (
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm font-bold text-muted-foreground">
          <span className="inline-flex items-center gap-1.5"><span className="size-2.5 rounded-full bg-success" /> محقق {toAr(counts.achieved)}</span>
          <span className="inline-flex items-center gap-1.5"><span className="size-2.5 rounded-full bg-gold-400" /> قريب من الهدف {toAr(counts.near)}</span>
          <span className="inline-flex items-center gap-1.5"><span className="size-2.5 rounded-full bg-danger" /> دون الهدف {toAr(counts.below)}</span>
          <span className="text-xs font-medium sm:ms-auto">تُحسب تلقائياً من الحضور والتقييمات والتقارير في الفترة المختارة</span>
        </div>
      )}

      {error && <NdAlert tone="danger">تعذّر تحميل المؤشرات</NdAlert>}

      <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
        {isLoading
          ? [0, 1, 2, 3, 4, 5].map((i) => (
              <div key={i} className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-5" aria-hidden="true">
                <NdSkeleton className="h-3.5 w-3/5" />
                <NdSkeleton className="h-8 w-24" />
                <NdSkeleton className="h-2 w-full" />
                <NdSkeleton className="h-3 w-4/5" />
              </div>
            ))
          : kpis.map((k) => {
              const st = KPI_STATUS[k.status];
              return (
                <section key={k._id} className="flex min-w-0 flex-col gap-3 rounded-2xl border border-border bg-card p-5">
                  <header className="flex items-start justify-between gap-3">
                    <h3 className="min-w-0 text-[15px] font-extrabold leading-relaxed">{k.indicator}</h3>
                    <span className="shrink-0 whitespace-nowrap">
                      <Badge tone={st.tone}>
                        <i className={`ti ${st.icon}`} /> {st.label}
                      </Badge>
                    </span>
                  </header>
                  <div className="flex flex-wrap items-baseline gap-2.5">
                    <b className={cn("text-3xl font-extrabold leading-none tabular-nums", KPI_TEXT[k.status])}>{k.actual}</b>
                    <span className="text-sm font-semibold text-muted-foreground">المستهدف {k.target}</span>
                  </div>
                  <ProgressBar pct={k.progress} />
                  <p className="flex gap-1.5 text-xs leading-6 text-muted-foreground">
                    <i className="ti ti-info-circle mt-1" /> {k.hint}
                  </p>
                </section>
              );
            })}
      </div>
      </div>
    </>
  );
}
