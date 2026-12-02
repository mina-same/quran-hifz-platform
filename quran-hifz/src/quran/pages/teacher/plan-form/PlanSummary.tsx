import type { PlanForm } from "./usePlanForm";
import { toAr } from "../../../../lib/format";
import { validateSegmentDays } from "../../../lib/quranRange/segments";
import { RUBRIC_TOTAL_DEGREES, totalMaxOf } from "../../../lib/evaluationRubric";
import { NdAlert, NdBadge, NdButton, NdCard, Ti } from "@/redesign/components";
import { cn } from "@/lib/utils";
import { fmtDate } from "./helpers";
import { scrollToSection } from "./PlanSection";

/**
 * Read-only mirror of handleSubmit's checks, grouped by form section, so the
 * teacher sees what is missing before pressing save. Validation itself is
 * still handleSubmit's — this never blocks anything.
 */
function checklist(form: PlanForm["form"], teacherId: PlanForm["teacherId"]) {
  const r = form.gradeRubric;
  return [
    { label: "اسم الخطة", ok: Boolean(form.name.trim()), section: "plan-sec-1" },
    { label: "الأنواع والأيام", ok: validateSegmentDays(form.segments) === null, section: "plan-sec-2" },
    {
      label: form.targetType === "track" ? "المسار" : "الطلاب",
      ok:
        (form.targetType === "track" ? Boolean(form.track) : form.students.length > 0) &&
        Boolean(teacherId || form.teacher),
      section: "plan-sec-3",
    },
    {
      label: "مدة الخطة",
      ok:
        Boolean(form.startDate) &&
        (form.endType === "activeDays"
          ? Boolean(form.activeDaysCount)
          : Boolean(form.endDate) && form.endDate >= form.startDate),
      section: "plan-sec-3",
    },
    {
      label: `مجموع الدرجات ${toAr(RUBRIC_TOTAL_DEGREES)}`,
      ok:
        r.length > 0 &&
        r.every((c) => c.label.trim() && Number.isFinite(c.max) && c.max > 0) &&
        totalMaxOf(r) === RUBRIC_TOTAL_DEGREES,
      section: "plan-sec-4",
    },
  ];
}

function SaveButtons({
  handleSubmit,
  isPending,
  showPage,
}: Pick<PlanForm, "handleSubmit" | "isPending" | "showPage">) {
  return (
    <>
      <NdButton
        size="lg"
        className="w-full"
        icon={isPending ? "ti-loader-2 animate-spin" : "ti-check"}
        onClick={handleSubmit}
        disabled={isPending}
      >
        {isPending ? "جارٍ الحفظ..." : "حفظ الخطة"}
      </NdButton>
      <NdButton variant="ghost" className="w-full" onClick={() => showPage("plans")}>
        إلغاء
      </NdButton>
    </>
  );
}

/** Side panel (sticky on desktop): live numbers, what's missing, the only save button. */
export function PlanSummary({
  form,
  teacherId,
  formError,
  handleSubmit,
  isPending,
  showPage,
  previewShortfall,
  previewDayCount,
}: Pick<
  PlanForm,
  | "form"
  | "teacherId"
  | "formError"
  | "handleSubmit"
  | "isPending"
  | "showPage"
  | "previewShortfall"
  | "previewDayCount"
>) {
  const items = checklist(form, teacherId);
  const rows: [string, string][] = [
    ["الأيام النشطة", toAr(previewDayCount)],
    ["تبدأ", form.startDate ? fmtDate(form.startDate) : "—"],
    [
      "تنتهي",
      form.endType === "date"
        ? form.endDate
          ? fmtDate(form.endDate)
          : "—"
        : form.activeDaysCount
          ? `بعد ${toAr(form.activeDaysCount)} يوماً نشطاً`
          : "—",
    ],
    ["العطلات", toAr(form.holidays.length)],
  ];

  return (
    <div className="flex flex-col gap-4">
      <NdCard title="ملخص الخطة" icon="ti-clipboard-list">
        <div className="flex flex-col gap-4">
          <div className="flex flex-wrap gap-1.5">
            <NdBadge tone="neutral" dot={false}>
              {form.openWard ? "بدون مقطع محدد" : "مقطع محدد"}
            </NdBadge>
            {form.segments.map((sg) => (
              <NdBadge key={sg.type} tone={sg.type === "مراجعة" ? "info" : "brand"}>
                {sg.type}
              </NdBadge>
            ))}
          </div>
          <dl className="m-0 text-[13px]">
            {rows.map(([k, v]) => (
              <div key={k} className="flex justify-between gap-3 border-b border-dashed border-border py-2 last:border-b-0">
                <dt className="text-muted-foreground">{k}</dt>
                <dd className="m-0 truncate font-bold">{v}</dd>
              </div>
            ))}
          </dl>
          {previewShortfall && (
            <NdAlert tone="warning" title="المدة لا تكفي">
              عدد الأيام المطلوب أكبر من عدد صفحات النطاق — قلّل عدد الأيام أو وسّع النطاق.
            </NdAlert>
          )}
          <button
            type="button"
            onClick={() => scrollToSection("plan-preview")}
            className="self-start text-[13px] font-bold text-brand hover:underline"
          >
            عرض التقسيمة اليومية ←
          </button>
        </div>
      </NdCard>

      <NdCard title="قبل الحفظ" icon="ti-list-check">
        <div className="flex flex-col gap-3">
          <ul className="m-0 flex list-none flex-col gap-1 p-0">
            {items.map((it) => (
              <li key={it.label}>
                <button
                  type="button"
                  onClick={() => scrollToSection(it.section)}
                  className={cn(
                    "flex min-h-8 w-full items-center gap-2 rounded-lg px-1 text-start text-[13px] hover:bg-surface-2",
                    it.ok ? "text-success" : "font-bold text-danger",
                  )}
                >
                  <Ti name={it.ok ? "ti-circle-check" : "ti-alert-circle"} className="text-base" />
                  <span className="sr-only">{it.ok ? "مكتمل:" : "ناقص:"}</span>
                  {it.label}
                </button>
              </li>
            ))}
          </ul>
          {formError && (
            <NdAlert tone="danger" title="تعذّر الحفظ">
              {formError}
            </NdAlert>
          )}
          <div className="hidden flex-col gap-2 lg:flex">
            <SaveButtons handleSubmit={handleSubmit} isPending={isPending} showPage={showPage} />
          </div>
        </div>
      </NdCard>
    </div>
  );
}

/** Phone/tablet: sticky bar at the bottom of the form with the day count and save. */
export function PlanSaveBar({
  handleSubmit,
  isPending,
  showPage,
  previewDayCount,
  previewShortfall,
  formError,
}: Pick<PlanForm, "handleSubmit" | "isPending" | "showPage" | "previewDayCount" | "previewShortfall" | "formError">) {
  return (
    <div className="sticky bottom-0 z-10 -mx-1 flex flex-col gap-2 rounded-t-2xl border border-b-0 border-border bg-card px-4 pb-4 pt-3 shadow-[0_-6px_20px_rgba(42,23,28,.08)] lg:hidden">
      <div className="flex items-center justify-between gap-2 text-xs">
        <span>
          <b>{toAr(previewDayCount)}</b> <span className="text-muted-foreground">يوماً نشطاً</span>
        </span>
        {previewShortfall && <span className="font-bold text-warning">المدة لا تكفي</span>}
      </div>
      {formError && (
        <p role="alert" className="m-0 flex items-start gap-1.5 text-xs font-bold text-danger">
          <Ti name="ti-alert-circle" className="mt-0.5" />
          {formError}
        </p>
      )}
      <div className="flex gap-2">
        <NdButton
          size="lg"
          className="flex-1"
          icon={isPending ? "ti-loader-2 animate-spin" : "ti-check"}
          onClick={handleSubmit}
          disabled={isPending}
        >
          {isPending ? "جارٍ الحفظ..." : "حفظ الخطة"}
        </NdButton>
        <NdButton variant="outline" size="lg" onClick={() => showPage("plans")}>
          إلغاء
        </NdButton>
      </div>
    </div>
  );
}
