import type { Track } from "../../../api/tracks";
import { NdBadge, NdProgress, Ti } from "@/redesign/components";
import { cn } from "@/lib/utils";
import { STATUS_CFG, enrolmentOf, getTeacherName } from "./helpers";

export function TrackCard({
  t,
  onOpen,
  onDetails,
}: {
  t: Track;
  onOpen: (t: Track) => void;
  onDetails: (t: Track) => void;
}) {
  const cfg = STATUS_CFG[t.status];
  const { enrolled, pct, barVariant, barText } = enrolmentOf(t);

  return (
    <div
      className={cn(
        "group relative flex min-w-0 flex-col overflow-hidden rounded-2xl border border-border bg-card transition-colors hover:border-gold-400 focus-within:border-gold-400",
        t.status === "ended" && "opacity-75",
      )}
    >
      <span className={cn("absolute inset-y-0 start-0 w-1", cfg.bar)} />
      <div
        role="button"
        tabIndex={0}
        onClick={() => onOpen(t)}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            onOpen(t);
          }
        }}
        className="flex min-w-0 flex-1 cursor-pointer flex-col gap-2 ps-5 pe-4 pt-4 pb-3 focus-visible:outline-none"
      >
        <div className="flex min-w-0 items-start justify-between gap-2">
          <h3 className="m-0 line-clamp-2 min-w-0 break-words text-[15px] leading-snug font-extrabold">
            {t.title}
          </h3>
          <span className="shrink-0">
            <NdBadge tone={cfg.tone}>{cfg.label}</NdBadge>
          </span>
        </div>
        <div className="flex min-w-0 items-center gap-1.5 text-xs text-muted-foreground">
          <Ti name="ti-user" className="shrink-0 text-gold-ink" />
          <span className="truncate">
            {t.teachers.length ? t.teachers.map(getTeacherName).join("، ") : "لا يوجد معلم"}
          </span>
        </div>
        <div className="mt-auto flex items-center gap-2 pt-1">
          <NdProgress pct={pct} variant={barVariant} className="flex-1" />
          <span className={cn("whitespace-nowrap text-[11px] font-bold tabular-nums", barText)}>
            {enrolled} / {t.maxStudents} طالب
          </span>
        </div>
      </div>
      <button
        type="button"
        onClick={() => onDetails(t)}
        className="flex items-center justify-center gap-1 border-t border-border bg-surface-2/50 py-2 text-xs font-bold text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground focus-visible:outline-none focus-visible:bg-secondary"
      >
        التفاصيل
        <Ti name="ti-layout-sidebar-left-expand" />
      </button>
    </div>
  );
}
