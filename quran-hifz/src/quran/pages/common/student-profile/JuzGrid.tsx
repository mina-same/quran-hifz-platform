import { cn } from "@/lib/utils";
import { toAr } from "@/lib/format";
import type { computeJuzRows } from "../../../components/common/StudentReportPanel";

type JuzRow = ReturnType<typeof computeJuzRows>[number];

const CELL: Record<JuzRow["status"], string> = {
  مكتمل: "bg-success text-white border-success",
  "قيد الحفظ": "bg-secondary text-gold-ink border-gold-300",
  "غير مخصص": "bg-surface-2 text-muted-foreground border-border",
};
const LEGEND: { status: JuzRow["status"]; label: string }[] = [
  { status: "مكتمل", label: "محفوظ" },
  { status: "قيد الحفظ", label: "قيد الحفظ" },
  { status: "غير مخصص", label: "لم يبدأ" },
];

/** 30-juz' map coloured by memorization status (computeJuzRows). */
export function JuzGrid({ rows }: { rows: JuzRow[] }) {
  return (
    <div>
      <ol className="grid grid-cols-6 gap-1.5 sm:grid-cols-10">
        {rows.map((r) => (
          <li
            key={r.juz}
            title={`الجزء ${toAr(r.juz)} — ${r.status}`}
            className={cn(
              "grid aspect-square place-items-center rounded-lg border text-sm font-extrabold tabular-nums",
              CELL[r.status],
            )}
          >
            {toAr(r.juz)}
          </li>
        ))}
      </ol>
      <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
        {LEGEND.map((l) => (
          <span key={l.status} className="inline-flex items-center gap-1.5">
            <span className={cn("size-3 rounded border", CELL[l.status])} />
            {l.label} ({toAr(rows.filter((r) => r.status === l.status).length)})
          </span>
        ))}
      </div>
    </div>
  );
}
