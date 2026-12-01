import { PERIOD_LABEL } from "../../../api/rankings";
import type { useReportsDashboardData } from "./useReportsDashboardData";

type Data = ReturnType<typeof useReportsDashboardData>;

/** Topbar «تصدير» menu: CSV exports + (admin) the PDF achievement report. */
export function ExportMenu({
  showAdmin,
  students,
  exportOpen,
  setExportOpen,
  exportItems,
  pdfPeriod,
  setPdfPeriod,
  pdfTarget,
  setPdfTarget,
  rankingsQuery,
  rankings,
}: Pick<
  Data,
  | "exportOpen"
  | "setExportOpen"
  | "exportItems"
  | "pdfPeriod"
  | "setPdfPeriod"
  | "pdfTarget"
  | "setPdfTarget"
  | "rankingsQuery"
  | "rankings"
> & { showAdmin: boolean; students: Data["students"] }) {
  return (
    <div className="export-menu">
      <button
        className="topbar-btn btn-primary"
        onClick={() => setExportOpen((o) => !o)}
        disabled={students.length === 0 || !!pdfTarget}
      >
        <i className={`ti ${pdfTarget ? "ti-loader-2 lp-spin" : "ti-download"}`} /> تصدير{" "}
        <i className="ti ti-chevron-down" style={{ fontSize: 10 }} />
      </button>
      {exportOpen && (
        <>
          <button
            className="export-menu-backdrop"
            onClick={() => setExportOpen(false)}
            aria-hidden
            tabIndex={-1}
          />
          <div className="export-menu-list">
            {exportItems.map((it) => (
              <button
                key={it.label}
                className="export-menu-item"
                disabled={it.disabled}
                onClick={() => {
                  it.fn();
                  setExportOpen(false);
                }}
              >
                <i className={`ti ${it.icon}`} /> {it.label}
              </button>
            ))}
            {showAdmin && (
              <>
                <div className="export-menu-divider" />
                <div className="export-menu-head">تقرير الإنجاز والتميّز (PDF)</div>
                <div className="export-menu-periods" role="radiogroup" aria-label="الفترة">
                  {(["week", "month", "all"] as const).map((p) => (
                    <button
                      key={p}
                      type="button"
                      role="radio"
                      aria-checked={pdfPeriod === p}
                      className={pdfPeriod === p ? "on" : ""}
                      onClick={() => setPdfPeriod(p)}
                    >
                      {PERIOD_LABEL[p]}
                    </button>
                  ))}
                </div>
                {rankingsQuery.isLoading ? (
                  <div className="export-menu-skel" aria-label="جارٍ التحميل">
                    <span className="skl" />
                    <span className="skl" />
                  </div>
                ) : (
                  (
                    [
                      ["male", "قسم البنين", "ti-user"],
                      ["female", "قسم البنات", "ti-user-heart"],
                      ["both", "القسمان معاً", "ti-users"],
                    ] as const
                  )
                    .filter(([g]) =>
                      g === "both"
                        ? !!(rankings?.sections.male && rankings?.sections.female)
                        : !!rankings?.sections[g],
                    )
                    .map(([g, label, icon]) => (
                      <button
                        key={g}
                        className="export-menu-item"
                        onClick={() => {
                          setPdfTarget(g);
                          setExportOpen(false);
                        }}
                      >
                        <i className={`ti ${icon}`} /> PDF — {label}
                      </button>
                    ))
                )}
              </>
            )}
          </div>
        </>
      )}
    </div>
  );
}
