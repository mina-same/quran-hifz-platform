import { useState } from "react";
import { isOpenPlan, type QuranPlan } from "../../../api/quran-plans";
import { IndividualPlanPanel } from "../../../components/common/IndividualPlanPanel";
import { OpenWardLog } from "../../../components/common/OpenWardLog";
import { NdBadge, NdButton, NdCard, NdEmpty, NdProgress } from "@/redesign/components";
import { toAr } from "@/lib/format";

/** Composes the existing per-student plan panels — nothing here writes on its
 * own. IndividualPlanPanel has edit controls, so read-only roles don't get it. */
function PlanCard({
  plan,
  studentId,
  studentName,
  readOnly,
}: {
  plan: QuranPlan;
  studentId: string;
  studentName: string;
  readOnly: boolean;
}) {
  const [open, setOpen] = useState(false);
  const openWard = isOpenPlan(plan);
  const percent = plan.progress?.percent ?? 0;
  const canExpand = openWard || !readOnly;
  return (
    <NdCard
      icon="ti-notebook"
      title={<span className="break-words">{plan.name}</span>}
      headerExtra={
        <NdBadge tone={plan.status === "نشطة" ? "success" : "neutral"}>{plan.status}</NdBadge>
      }
    >
      <div className="flex flex-col gap-3 p-4 sm:p-5">
        <div className="flex flex-wrap gap-1.5">
          {(plan.types ?? []).map((t) => (
            <NdBadge key={t} tone="gold" dot={false}>
              {t}
            </NdBadge>
          ))}
          {openWard && (
            <NdBadge tone="info" dot={false}>
              ورد مفتوح
            </NdBadge>
          )}
        </div>
        {!openWard && (
          <div>
            <div className="mb-1.5 flex justify-between text-xs text-muted-foreground">
              <span>التقدم</span>
              <span className="font-bold text-foreground tabular-nums">
                {toAr(Math.round(percent))}٪
              </span>
            </div>
            <NdProgress pct={percent} variant={percent >= 100 ? "success" : "brand"} />
          </div>
        )}
        {canExpand && (
          <NdButton
            variant="outline"
            size="sm"
            icon={open ? "ti-chevron-up" : "ti-chevron-down"}
            className="h-11 self-start"
            onClick={() => setOpen((v) => !v)}
          >
            {open ? "إخفاء التفاصيل" : openWard ? "سجل الورد" : "الجدول الفردي"}
          </NdButton>
        )}
        {open &&
          (openWard ? (
            <OpenWardLog planId={plan._id} studentId={studentId} />
          ) : plan.segments.length > 1 ? (
            plan.segments.map((seg) => (
              <IndividualPlanPanel
                key={seg.type}
                planId={plan._id}
                studentId={studentId}
                studentName={studentName}
                basePlan={plan}
                type={seg.type}
              />
            ))
          ) : (
            <IndividualPlanPanel
              planId={plan._id}
              studentId={studentId}
              studentName={studentName}
              basePlan={plan}
            />
          ))}
      </div>
    </NdCard>
  );
}

export function HifzTab({
  plans,
  studentId,
  studentName,
  readOnly,
}: {
  plans: QuranPlan[];
  studentId: string;
  studentName: string;
  readOnly: boolean;
}) {
  if (plans.length === 0)
    return <NdEmpty icon="ti-notebook-off">لا توجد خطة حفظ مرتبطة بهذا الطالب</NdEmpty>;
  return (
    <div className="grid gap-4">
      {plans.map((p) => (
        <PlanCard
          key={p._id}
          plan={p}
          studentId={studentId}
          studentName={studentName}
          readOnly={readOnly}
        />
      ))}
    </div>
  );
}
