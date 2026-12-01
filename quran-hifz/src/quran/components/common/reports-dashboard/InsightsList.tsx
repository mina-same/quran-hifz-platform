import type { Insight } from "./useReportsDashboardData";

/** Auto-generated notes above the dashboard. */
export function InsightsList({ insights }: { insights: Insight[] }) {
  return (
    <ul className="ri-list" aria-label="ملاحظات تلقائية">
      {insights.map((it) => (
        <li key={it.key} className={`ri ri-${it.tone}`}>
          <span className="ri-icon" aria-hidden="true">
            <i className={`ti ${it.icon}`} />
          </span>
          <p>{it.text}</p>
        </li>
      ))}
    </ul>
  );
}
