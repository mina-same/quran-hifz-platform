import type { PlanForm } from "./usePlanForm";
import { NdCard, Ti } from "@/redesign/components";
import { cn } from "@/lib/utils";
import { PLAN_TYPES } from "./helpers";

/** Section 2 — which plan types this plan has (each gets its own days/range card below). */
export function TypePickerCard({ form, toggleType }: Pick<PlanForm, "form" | "toggleType">) {
  return (
    <NdCard>
      <div className="flex flex-col gap-3">
        <span className="text-[13px] font-bold">أنواع الخطة</span>
        <div className="flex flex-wrap gap-2.5" role="group" aria-label="أنواع الخطة">
          {PLAN_TYPES.filter((t) => !form.openWard || t.value !== "ختمة").map((t) => {
            const active = form.segments.some((sg) => sg.type === t.value);
            return (
              <button
                key={t.value}
                type="button"
                aria-pressed={active}
                onClick={() => toggleType(t.value)}
                className={cn(
                  "inline-flex min-h-11 items-center gap-2 rounded-full border-[1.5px] px-5 text-sm transition-colors",
                  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold-400",
                  active
                    ? "border-primary bg-primary font-bold text-primary-foreground"
                    : "border-border bg-card text-muted-foreground hover:border-gold-400",
                )}
              >
                <Ti name={active ? "ti-check" : t.icon} className="text-base" />
                {t.label}
              </button>
            );
          })}
        </div>
        <p className="text-xs text-muted-foreground">
          {form.openWard
            ? "اختر نوعاً أو أكثر — لكل نوع أيامه، والمدة واحدة للجميع."
            : "اختر نوعاً أو أكثر — لكل نوع أيامه ونطاقه، والمدة واحدة للجميع."}
        </p>
      </div>
    </NdCard>
  );
}
