import type { Track } from "../../api/tracks";
import { NdEmpty, NdHalqaCard } from "@/redesign/components";

/** Unified shape for "teaching context" — always a Track now that Halqa is
 * gone and every track has direct students via `Student.track`. */
export type TeachingContext = {
  id: string;
  title: string;
  subtitle?: string;
  scheduleLabel?: string;
  studentCount?: number;
};

function getName(v: unknown): string {
  if (v && typeof v === "object" && "name" in v) return (v as { name: string }).name;
  return typeof v === "string" ? v : "";
}

export function trackToContext(t: Track): TeachingContext {
  return {
    id: t._id,
    title: t.title,
    subtitle: t.isOnline ? "أونلاين" : getName(t.masjid),
    scheduleLabel: [t.daysPerWeek, t.timeSlot].filter(Boolean).join(" | "),
    studentCount: t.studentCount,
  };
}

/** Grid of selectable context cards (tracks). */
export function ContextPicker({
  contexts,
  onSelect,
  emptyLabel,
  heading,
  actionLabel,
  actionIcon,
}: {
  contexts: TeachingContext[];
  onSelect: (ctx: TeachingContext) => void;
  emptyLabel?: string;
  /** Short line above the grid stating what selecting a card will do (e.g. "اختر المسار لأخذ الحضور"). Keeps otherwise-identical picker screens across pages visually distinguishable. */
  heading?: string;
  /** Overrides the default "اختيار المسار" button text with an action-specific label (e.g. "أخذ الحضور"). */
  actionLabel?: string;
  /** Overrides the button icon (defaults to ti-calendar-event). */
  actionIcon?: string;
}) {
  if (contexts.length === 0) {
    return <NdEmpty icon="ti-route-off">{emptyLabel ?? "لا توجد مسارات مسجلة"}</NdEmpty>;
  }

  return (
    <>
      {heading && <p className="mb-3.5 text-[13px] text-muted-foreground">{heading}</p>}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        {contexts.map((ctx) => (
          <NdHalqaCard
            key={ctx.id}
            title={ctx.title}
            place={ctx.subtitle}
            facts={ctx.scheduleLabel ? [{ icon: "ti-clock", label: "المواعيد", value: ctx.scheduleLabel }] : []}
            students={ctx.studentCount}
            actionLabel={actionLabel ?? "اختيار المسار"}
            actionIcon={actionIcon ?? "ti-calendar-event"}
            onOpen={() => onSelect(ctx)}
          />
        ))}
      </div>
    </>
  );
}
