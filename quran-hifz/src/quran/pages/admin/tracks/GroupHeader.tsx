import { Ti } from "@/redesign/components";
import { cn } from "@/lib/utils";

export function GroupHeader({
  label,
  count,
  online,
}: {
  label: string;
  count: number;
  online?: boolean;
}) {
  return (
    <div className="mb-3 flex min-w-0 items-center gap-2.5 border-b border-border pb-2">
      <span
        className={cn(
          "grid size-8 shrink-0 place-items-center rounded-lg",
          online ? "bg-info-soft text-info" : "bg-brand-soft text-brand",
        )}
      >
        <Ti name={online ? "ti-wifi" : "ti-building-mosque"} />
      </span>
      <span className="min-w-0 truncate text-sm font-extrabold">{label}</span>
      <span className="shrink-0 rounded-full bg-surface-2 px-2 py-0.5 text-[11px] font-bold text-muted-foreground tabular-nums">
        {count}
      </span>
    </div>
  );
}
