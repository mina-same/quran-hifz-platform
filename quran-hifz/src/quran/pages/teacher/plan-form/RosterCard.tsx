import type { PlanForm } from "./usePlanForm";
import { toAr } from "../../../../lib/format";
import { Card } from "../../../components/common/Card";
import { IndividualPlanPanel } from "../../../components/common/IndividualPlanPanel";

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
      {/* ── Roster card — students covered by the chosen target ── */}
      {rosterStudents.length > 0 && (
        <Card icon="ti-list-details" title="طلاب الخطة">
          {!planRecord && (
            <div
              style={{
                marginBottom: 12,
                padding: "10px 14px",
                borderRadius: 10,
                background: "var(--cream)",
                fontSize: 12,
                color: "var(--text3)",
              }}
            >
              احفظ الخطة أولاً لتتمكن من إدارة خطط الطلاب الفردية
            </div>
          )}
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            {rosterStudents.map((s) => (
              <div
                key={s._id}
                style={{
                  border: "1px solid var(--border)",
                  borderRadius: 10,
                  padding: "10px 12px",
                }}
              >
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: 10,
                  }}
                >
                  <span
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: 8,
                      minWidth: 0,
                      flexWrap: "wrap",
                    }}
                  >
                    <span style={{ fontSize: 13, fontWeight: 600, color: "var(--text)" }}>
                      {s.name}
                    </span>
                    {s.level != null && (
                      <span
                        style={{
                          fontSize: 10,
                          fontWeight: 700,
                          flexShrink: 0,
                          background: "var(--green-pale)",
                          color: "var(--green)",
                          borderRadius: 99,
                          padding: "2px 8px",
                        }}
                      >
                        المستوى {toAr(s.level)}
                      </span>
                    )}
                  </span>
                  {planRecord && (
                    <button
                      type="button"
                      className="topbar-btn btn-ghost"
                      style={{ fontSize: 11, padding: "5px 10px" }}
                      onClick={() => setPlanPanelStudentId((cur) => (cur === s._id ? null : s._id))}
                    >
                      {planPanelStudentId === s._id ? (
                        <>
                          <i className="ti ti-chevron-up" /> إخفاء الخطة الفردية
                        </>
                      ) : progressByStudentId[s._id]?.progressIsPersisted ? (
                        <>
                          <i className="ti ti-list-details" /> عرض الخطة الفردية
                        </>
                      ) : (
                        <>
                          <i className="ti ti-plus" /> أنشئ خطة فردية
                        </>
                      )}
                    </button>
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
              </div>
            ))}
          </div>
        </Card>
      )}
    </>
  );
}
