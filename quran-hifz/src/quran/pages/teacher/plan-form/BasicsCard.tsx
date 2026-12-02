import type { PlanForm } from "./usePlanForm";
import { NdCard, NdField, NdInput, NdRadioCards, NdTextarea, Ti } from "@/redesign/components";

const MODE_OPTIONS = [
  {
    value: "fixed",
    label: "مقطع محدد",
    desc: "تحدد من أين إلى أين لكل نوع، ويُوزَّع الورد على الأيام تلقائياً.",
    icon: "ti-bookmark",
  },
  {
    value: "open",
    label: "بدون مقطع محدد",
    desc: "لا يُحدَّد ورد مسبقاً؛ يُسجِّل المعلم في كل حلقة ما حفظه الطالب من أين إلى أين، ثم يقيّمه.",
    icon: "ti-pencil",
  },
];

/** Section 1 — name, description and the plan mode (fixed range vs open ward). */
export function BasicsCard({
  planRecord,
  form,
  sf,
  setOpenWard,
}: Pick<PlanForm, "planRecord" | "form" | "sf" | "setOpenWard">) {
  return (
    <NdCard>
      <div className="flex flex-col gap-5">
        <NdField
          label={
            <>
              اسم الخطة <span className="text-danger">*</span>
            </>
          }
        >
          {(id) => (
            <NdInput id={id} value={form.name} onChange={(e) => sf("name", e.target.value)} />
          )}
        </NdField>

        <NdField
          label={
            <>
              الوصف <span className="font-normal text-muted-foreground">(اختياري)</span>
            </>
          }
        >
          {(id) => (
            <NdTextarea
              id={id}
              rows={2}
              className="min-h-16"
              value={form.description}
              onChange={(e) => sf("description", e.target.value)}
            />
          )}
        </NdField>

        <div className="flex flex-col gap-2">
          <span className="text-[13px] font-bold">طريقة الورد</span>
          <NdRadioCards
            options={MODE_OPTIONS}
            value={form.openWard ? "open" : "fixed"}
            onChange={(v) => setOpenWard(v === "open")}
            disabled={Boolean(planRecord)}
          />
          <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <Ti name="ti-lock" />
            لا يمكن تغيير هذا الخيار بعد إنشاء الخطة
          </p>
        </div>
      </div>
    </NdCard>
  );
}
