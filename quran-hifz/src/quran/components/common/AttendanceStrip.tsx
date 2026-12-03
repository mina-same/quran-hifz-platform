import { cn } from "@/lib/utils";
import { Card } from "./Card";
import type { AttendanceRecord } from "../../api/attendance";
import { toAr, AR_LOCALE } from "../../../lib/format";

const STRIP_TONE: Record<string, string> = {
  حاضر: "bg-success text-white",
  متأخر: "bg-warning text-white",
  مستأذن: "bg-gold-300 text-burgundy-950",
  غائب: "bg-danger text-white",
};
const STRIP_ICON: Record<string, string> = {
  حاضر: "ti-check",
  متأخر: "ti-clock",
  مستأذن: "ti-file-text",
  غائب: "ti-x",
};

/** The last 30 sessions as coloured tiles, oldest → newest, plus the current run. */
export function AttendanceStrip({ records }: { records: AttendanceRecord[] }) {
  const last = [...records].sort((a, b) => a.date.localeCompare(b.date)).slice(-30);
  let run = 0;
  for (let i = last.length - 1; i >= 0 && last[i].status === "حاضر"; i--) run++;
  return (
    <Card
      icon="ti-calendar-stats"
      title="آخر الحلقات"
      headerExtra={
        run > 0 && (
          <span className="flex items-center gap-1 rounded-full bg-secondary px-2.5 py-0.5 text-xs font-extrabold text-gold-ink">
            <i className="ti ti-flame" aria-hidden /> {toAr(run)} حضور متتالي
          </span>
        )
      }
    >
      <ol className="flex flex-wrap gap-1.5">
        {last.map((r) => (
          <li
            key={r._id}
            title={`${new Date(r.date).toLocaleDateString(AR_LOCALE)} — ${r.status}`}
            className={cn(
              "grid size-9 place-items-center rounded-lg text-sm sm:size-10",
              STRIP_TONE[r.status] ?? "bg-surface-2",
            )}
          >
            <i className={`ti ${STRIP_ICON[r.status] ?? "ti-minus"}`} aria-hidden />
            <span className="sr-only">
              {new Date(r.date).toLocaleDateString(AR_LOCALE)}: {r.status}
            </span>
          </li>
        ))}
      </ol>
      <div className="mt-3 flex flex-wrap gap-4 text-xs text-muted-foreground">
        {Object.keys(STRIP_TONE).map((k) => (
          <span key={k} className="flex items-center gap-1.5">
            <span className={cn("size-3 rounded", STRIP_TONE[k])} />
            {k}
          </span>
        ))}
      </div>
    </Card>
  );
}
