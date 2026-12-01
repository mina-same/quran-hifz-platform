import { useTopbar } from "../../context/useTopbar";
import { usePortal } from "../../context/PortalContext";
import { Badge } from "../../components/common/Badge";
import { ProgressBar } from "../../components/common/ProgressBar";
import { useKpis, KPI_STATUS } from "../../api/kpis";
import { downloadCsv } from "../../../lib/csv";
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
  const { data: kpis = [], isLoading, error } = useKpis(genderScope);

  function exportCsv() {
    downloadCsv(
      "تقرير مؤشرات الأداء.csv",
      ["المؤشر", "الفعلي", "المستهدف", "الحالة", "طريقة الحساب"],
      kpis.map((k) => [k.indicator, k.actual, k.target, KPI_STATUS[k.status].label, k.hint]),
    );
  }

  useTopbar(
    "ti-target",
    "مؤشرات الأداء — هذا الشهر",
    <button className="topbar-btn btn-ghost" onClick={exportCsv} disabled={kpis.length === 0}>
      <i className="ti ti-download" /> تصدير
    </button>,
  );

  const counts = {
    achieved: kpis.filter((k) => k.status === "achieved").length,
    near: kpis.filter((k) => k.status === "near").length,
    below: kpis.filter((k) => k.status === "below").length,
  };

  return (
    <>
      {!isLoading && !error && kpis.length > 0 && (
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm font-bold text-muted-foreground">
          <span className="inline-flex items-center gap-1.5"><span className="size-2.5 rounded-full bg-success" /> محقق {toAr(counts.achieved)}</span>
          <span className="inline-flex items-center gap-1.5"><span className="size-2.5 rounded-full bg-gold-400" /> قريب من الهدف {toAr(counts.near)}</span>
          <span className="inline-flex items-center gap-1.5"><span className="size-2.5 rounded-full bg-danger" /> دون الهدف {toAr(counts.below)}</span>
          <span className="text-xs font-medium sm:ms-auto">تُحسب تلقائياً من الحضور والتقييمات والتقارير منذ بداية الشهر</span>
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
    </>
  );
}
