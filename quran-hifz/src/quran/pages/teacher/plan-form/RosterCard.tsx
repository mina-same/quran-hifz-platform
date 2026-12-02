import type { PlanForm } from "./usePlanForm";
import { toAr } from "../../../../lib/format";
import { Card } from "../../../components/common/Card";
import { IndividualPlanPanel } from "../../../components/common/IndividualPlanPanel";
import { NdAlert, NdBadge, NdButton } from "@/redesign/components";

export function RosterCard({
  planRecord,
  planPanelStudentId,
  setPlanPanelStudentId,
  rosterStudents,
  progressByStudentId,
}: Pick<
  PlanForm,
  | "planRecord"
  | "planPanelStudentId"
  | "setPlanPanelStudentId"
  | "rosterStudents"
  | "progressByStudentId"
>) {
  return (
    <>
      {/* Roster card — students covered by the chosen target */}
      {rosterStudents.length > 0 && (
        <Card
          icon="ti-list-details"
          title="طلاب الخطة"
          headerExtra={
            <NdBadge tone="neutral" dot={false}>
              {toAr(rosterStudents.length)} طالب
            </NdBadge>
          }
        >
          {!planRecord && (
            <NdAlert tone="info" style={{ marginBottom: 12 }}>
              احفظ الخطة أولاً لتتمكن من إدارة خطط الطلاب الفردية
            </NdAlert>
          )}
          <ul className="m-0 flex list-none flex-col gap-2 p-0">
            {rosterStudents.map((s) => (
              <li key={s._id} className="rounded-xl border border-border px-3 py-2.5">
                <div className="flex items-center justify-between gap-3">
                  <span className="flex min-w-0 items-center gap-2">
                    <span className="truncate text-[13px] font-bold" title={s.name}>
                      {s.name}
                    </span>
                    {s.level != null && (
                      <NdBadge tone="success" dot={false}>
                        المستوى {toAr(s.level)}
                      </NdBadge>
                    )}
                  </span>
                  {planRecord && (
                    <NdButton
                      variant="ghost"
                      size="sm"
                      className="shrink-0"
                      aria-expanded={planPanelStudentId === s._id}
                      icon={
                        planPanelStudentId === s._id
                          ? "ti-chevron-up"
                          : progressByStudentId[s._id]?.progressIsPersisted
                            ? "ti-list-details"
                            : "ti-plus"
                      }
                      onClick={() => setPlanPanelStudentId((cur) => (cur === s._id ? null : s._id))}
                    >
                      {planPanelStudentId === s._id
                        ? "إخفاء الخطة الفردية"
                        : progressByStudentId[s._id]?.progressIsPersisted
                          ? "عرض الخطة الفردية"
                          : "أنشئ خطة فردية"}
                    </NdButton>
                  )}
                </div>
                {planRecord &&
                  planPanelStudentId === s._id &&
                  (planRecord.segments.length > 1 ? (
                    planRecord.segments.map((seg) => (
                      <IndividualPlanPanel
                        key={seg.type}
                        planId={planRecord._id}
                        studentId={s._id}
                        studentName={s.name}
                        basePlan={planRecord}
                        type={seg.type}
                      />
                    ))
                  ) : (
                    <IndividualPlanPanel
                      planId={planRecord._id}
                      studentId={s._id}
                      studentName={s.name}
                      basePlan={planRecord}
                    />
                  ))}
              </li>
            ))}
          </ul>
        </Card>
      )}
    </>
  );
}
