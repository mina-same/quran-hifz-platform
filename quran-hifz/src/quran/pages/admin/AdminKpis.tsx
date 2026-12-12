import { useRef, useState } from "react";
import { useTopbar } from "../../context/useTopbar";
import { usePortal } from "../../context/PortalContext";
import { Badge } from "../../components/common/Badge";
import { ProgressBar } from "../../components/common/ProgressBar";
import { useKpis, KPI_STATUS } from "../../api/kpis";
import { todayKey } from "../../lib/dailyReport";
import { toAr } from "../../../lib/format";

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
    <div className="kp-page">
      <div className="card gc-filters">
        <label>من <input className="form-input" type="date" value={from} max={to} onChange={(e) => e.target.value && setFrom(e.target.value)} /></label>
        <label>إلى <input className="form-input" type="date" value={to} min={from} max={today} onChange={(e) => e.target.value && setTo(e.target.value)} /></label>
      </div>
      <div ref={reportRef}>
      <h3 className="kp-period">مؤشرات الأداء من {from} إلى {to}</h3>
      {!isLoading && !error && kpis.length > 0 && (
        <p className="kp-summary">
          <span className="kp-dot achieved" /> محقق {toAr(counts.achieved)}
          <span className="kp-dot near" /> قريب من الهدف {toAr(counts.near)}
          <span className="kp-dot below" /> دون الهدف {toAr(counts.below)}
          <span className="kp-note">تُحسب تلقائياً من الحضور والتقييمات والتقارير في الفترة المختارة</span>
        </p>
      )}

      {error && <div className="card kp-error">تعذّر تحميل المؤشرات</div>}

      <div className="kp-grid">
        {isLoading
          ? [0, 1, 2, 3, 4, 5].map((i) => (
              <div key={i} className="card kp-card" aria-hidden="true">
                <span className="skl" style={{ width: "60%", height: 14 }} />
                <span className="skl" style={{ width: 90, height: 34 }} />
                <span className="skl" style={{ width: "100%", height: 8 }} />
                <span className="skl" style={{ width: "80%", height: 12 }} />
              </div>
            ))
          : kpis.map((k) => {
              const st = KPI_STATUS[k.status];
              return (
                <section key={k._id} className={`card kp-card ${k.status}`}>
                  <header className="kp-head">
                    <h3>{k.indicator}</h3>
                    <Badge tone={st.tone}>
                      <i className={`ti ${st.icon}`} /> {st.label}
                    </Badge>
                  </header>
                  <div className="kp-values">
                    <b style={{ color: st.color }}>{k.actual}</b>
                    {k.target && <span>المستهدف {k.target}</span>}
                  </div>
                  {k.target && <ProgressBar pct={k.progress} />}
                  <p className="kp-hint">
                    <i className="ti ti-info-circle" /> {k.hint}
                  </p>
                </section>
              );
            })}
      </div>
      </div>
    </div>
  );
}
