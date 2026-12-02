import type { PlanForm } from "./usePlanForm";
import { Card } from "../../../components/common/Card";
import { NdField, NdInput, NdSegmented } from "@/redesign/components";

const END_OPTIONS = [
  { value: "activeDays", label: "عدد الأيام النشطة", icon: "ti-hash" },
  { value: "date", label: "تاريخ محدد", icon: "ti-calendar" },
];

const Req = () => <span className="text-danger">*</span>;

export function DurationCard({ form, sf }: Pick<PlanForm, "form" | "sf">) {
  return (
    <Card icon="ti-calendar-due" title="مدة الخطة">
      <div className="flex flex-col gap-5">
        <NdField
          label={<>تاريخ البداية <Req /></>}
          hint="يمكن اختيار تاريخ في الماضي إذا كانت الخطة قد بدأت بالفعل"
        >
          {(id) => (
            <NdInput id={id} type="date" ltr value={form.startDate} onChange={(e) => sf("startDate", e.target.value)} />
          )}
        </NdField>

        <div className="flex flex-col gap-2">
          <span className="text-[13px] font-bold">نهاية الخطة</span>
          <NdSegmented
            options={END_OPTIONS}
            value={form.endType}
            onChange={(v) => sf("endType", v as PlanForm["form"]["endType"])}
          />
        </div>

        {form.endType === "activeDays" ? (
          <NdField label={<>عدد الأيام النشطة <Req /></>}>
            {(id) => (
              <NdInput
                id={id}
                type="number"
                min={1}
                inputMode="numeric"
                value={form.activeDaysCount}
                onChange={(e) => sf("activeDaysCount", e.target.value)}
              />
            )}
          </NdField>
        ) : (
          <NdField label={<>تاريخ الانتهاء <Req /></>}>
            {(id) => (
              <NdInput id={id} type="date" ltr value={form.endDate} onChange={(e) => sf("endDate", e.target.value)} />
            )}
          </NdField>
        )}
      </div>
    </Card>
  );
}
