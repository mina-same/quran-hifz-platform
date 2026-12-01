import { Ti } from "@/redesign/components";
import { cn } from "@/lib/utils";

export function InfoRow({
  icon,
  label,
  val,
  span,
}: {
  icon: string;
  label: string;
  val: string;
  span?: boolean;
}) {
  return (
    <div className={cn("flex min-w-0 items-start gap-1.5", span && "col-span-full")}>
      <Ti name={icon} className="mt-0.5 shrink-0 text-gold-ink" />
      <div className="min-w-0">
        <div className="text-[10px] leading-none text-muted-foreground">{label}</div>
        <div className="mt-1 break-words font-semibold text-foreground">{val}</div>
      </div>
    </div>
  );
}
