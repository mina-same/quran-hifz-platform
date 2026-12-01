import { studentsCount } from "./helpers";
import type { useReportsDashboardData } from "./useReportsDashboardData";
import { NdCombobox } from "@/redesign/components";

type Data = ReturnType<typeof useReportsDashboardData>;

/** «نطاق التقرير» picker — halqas grouped under their masjid. */
export function ScopeToolbar({
  scope,
  setScope,
  scopeAllLabel,
  scopeGroups,
  students,
}: Pick<Data, "scope" | "setScope" | "students"> & {
  scopeAllLabel: string;
  scopeGroups: { label: string; tracks: { value: string; label: string }[] }[];
}) {
  return (
    <div className="rs-toolbar">
      <label className="rs-label" htmlFor="report-scope">
        <i className="ti ti-filter" /> نطاق التقرير
      </label>
      {/* NdCombobox has no option groups — the old <optgroup> (masjid) is flattened into «masjid — track». */}
      <NdCombobox
        id="report-scope"
        className="rs-select"
        value={scope}
        onChange={(v) => setScope(v)}
        placeholder={scopeAllLabel}
        options={[
          { value: "", label: scopeAllLabel },
          ...scopeGroups.flatMap((g) =>
            g.tracks.map((t) => ({ value: t.value, label: `${g.label} — ${t.label}` })),
          ),
        ]}
      />
      {scope && (
        <button
          type="button"
          className="topbar-btn btn-ghost rs-clear"
          onClick={() => setScope("")}
        >
          <i className="ti ti-x" /> عرض كل الطلاب
        </button>
      )}
      <span className="rs-count">{studentsCount(students.length)} في هذا النطاق</span>
    </div>
  );
}
