import { Badge } from "../../../components/common/Badge";
import { Alert } from "../../../components/common/Alert";
import { type ScheduleEntry, type PlanType } from "../../../api/quran-plans";
import { OpenWardLog } from "../../../components/common/OpenWardLog";
import { IndividualPlanPanel } from "../../../components/common/IndividualPlanPanel";
import { ScoreInput } from "../../../components/common/ScoreInput";
import { orientSlice } from "../../../lib/quranRange";
import { toAr } from "../../../../lib/format";
import { NdAvatar } from "@/redesign/components";
import { surahName, type StudentEval, totalOf } from "./helpers";
import { StudentWardEditor } from "./StudentWardEditor";
import { type TrackDetailData } from "./useTrackDetailData";

/* ─── session: selected student's panel (presentational) ─── */
export function StudentPanel({
  d,
  selIdx,
  name,
  id,
  e,
  isAbsent,
  isExcused,
  hasSaved,
  isUnlocked,
  controlsLocked,
  hasIndividualPlan,
  assignments,
  chipBase,
}: {
  d: TrackDetailData;
  selIdx: number;
  name: string;
  id: string;
  e: StudentEval;
  isAbsent: boolean;
  isExcused: boolean;
  hasSaved: boolean;
  isUnlocked: boolean;
  controlsLocked: boolean;
  hasIndividualPlan: boolean;
  assignments: (ScheduleEntry & { type: PlanType })[];
  chipBase: string;
}) {
  const {
    roster,
    planPanelStudentId,
    linkedPlan,
    progressByStudentId,
    openPlan,
    rubric,
    rubricTotalMax,
    isFutureDay,
    setAttendance,
    setScore,
    reversedForStudent,
    openTypes,
    togglePlanPanel,
    createPlanForStudent,
  } = d;
  return (
    <div className="rounded-2xl border border-border bg-card p-3 shadow-sm sm:p-4">
      {/* Name + status header */}
      <div className="mb-3 flex min-w-0 items-center gap-3">
        <NdAvatar name={name} className="size-11 shrink-0" />
        <div className="min-w-0 flex-1">
          <div className="truncate text-base font-extrabold text-foreground">{name}</div>
          <div className="truncate text-xs text-muted-foreground">
            {hasSaved
              ? `${e.attendanceStatus} — ${toAr(totalOf(e, rubric))}/${toAr(rubricTotalMax)}${isUnlocked ? " (وضع التعديل)" : ""}`
              : "لم يُسجَّل لهذا اليوم بعد"}
          </div>
        </div>
        <span className="shrink-0 text-xs font-bold text-muted-foreground tabular-nums">
          {toAr(selIdx + 1)}/{toAr(roster.length)}
        </span>
      </div>

      {/* Today's portion */}
      {openPlan ? (
        <div style={{ fontSize: 11, color: "var(--text3)", marginBottom: 10 }}>
          {openTypes.length > 0 && hasIndividualPlan ? (
            <>
              <i className="ti ti-pencil" style={{ marginLeft: 4 }} />
              خطة بدون مقطع محدد — سجّل ما حفظه الطالب اليوم ({openTypes.join("، ")})
            </>
          ) : (
            "لا يوجد ورد لهذا اليوم"
          )}
        </div>
      ) : assignments.length > 0 ? (
        assignments.map((assignment) => {
          const reversed = reversedForStudent(id, assignment.type);
          const a = orientSlice(assignment, reversed);
          return (
            <div key={assignment.type} className="assignment-banner" style={{ marginBottom: 10 }}>
              <div className="assignment-icon">
                <i className="ti ti-book-2" />
              </div>
              <div className="assignment-body">
                <div className="assignment-label">
                  <i className="ti ti-clipboard-text" /> الورد المقرر
                  {assignments.length > 1 && (
                    <span style={{ marginRight: 6 }}>
                      <Badge tone={assignment.type === "حفظ" ? "green" : "gold"}>
                        {assignment.type}
                      </Badge>
                    </span>
                  )}
                  {reversed && (
                    <span style={{ fontWeight: 400, color: "var(--text3)" }}> · بالعكس</span>
                  )}
                </div>
                <div className="assignment-range">
                  <span>
                    {surahName(a.surahStart)} : {toAr(a.ayahStart)}
                  </span>
                  <i className="ti ti-arrow-left assignment-arrow" />
                  <span>
                    {surahName(a.surahEnd)} : {toAr(a.ayahEnd)}
                  </span>
                </div>
              </div>
              <div className="assignment-meta">
                <span className="assignment-pill">
                  <i className="ti ti-file-text" />
                  {a.pageEnd !== a.pageStart
                    ? `من صفحة ${toAr(a.pageStart)} إلى صفحة ${toAr(a.pageEnd)}`
                    : `صفحة ${toAr(a.pageStart)}`}
                </span>
                <span className="assignment-pill">
                  <i className="ti ti-bookmark" />
                  الجزء {toAr(assignment.juz)}
                </span>
              </div>
            </div>
          );
        })
      ) : (
        <div style={{ fontSize: 11, color: "var(--text3)", marginBottom: 10 }}>
          لا يوجد جزء مخصص لهذا اليوم
        </div>
      )}

      {hasSaved && !isUnlocked && !isFutureDay && (
        <Alert tone="success" icon="ti-lock" style={{ marginBottom: 10 }}>
          تم تسجيل حضور وتقييم {name} لهذا اليوم. اضغط "تعديل" لتصحيح البيانات.
        </Alert>
      )}

      {/* Attendance — same setter as before, as 3 big chips */}
      <div className="mb-3 flex gap-2" role="group" aria-label="الحضور">
        <button
          type="button"
          disabled={controlsLocked}
          aria-pressed={!isAbsent}
          className={`${chipBase} ${!isAbsent ? "border-success bg-success-soft text-success" : "border-border bg-surface-2 text-foreground hover:border-success"}`}
          onClick={() => setAttendance(id, "حاضر")}
        >
          <i className="ti ti-check" /> حاضر
        </button>
        <button
          type="button"
          disabled={controlsLocked}
          aria-pressed={isAbsent && !isExcused}
          className={`${chipBase} ${isAbsent && !isExcused ? "border-danger bg-danger-soft text-danger" : "border-border bg-surface-2 text-foreground hover:border-danger"}`}
          onClick={() => setAttendance(id, "غائب")}
        >
          <i className="ti ti-x" /> غائب
        </button>
        <button
          type="button"
          disabled={controlsLocked}
          aria-pressed={isExcused}
          className={`${chipBase} ${isExcused ? "border-muted-foreground bg-muted text-foreground" : "border-border bg-surface-2 text-foreground hover:border-muted-foreground"}`}
          onClick={() => setAttendance(id, "مستأذن")}
        >
          <i className="ti ti-user-exclamation" /> مستأذن
        </button>
      </div>

      <StudentWardEditor
        d={d}
        id={id}
        isAbsent={isAbsent}
        controlsLocked={controlsLocked}
        hasIndividualPlan={hasIndividualPlan}
        assignments={assignments}
      />

      {/* Scores — same ScoreInput fields, in a grid */}
      <div className="mb-3 rounded-xl border border-border bg-surface-2 p-3">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {rubric.map((cat) => (
            <div key={cat.key} className="flex min-w-0 items-center justify-between gap-2">
              <span className="min-w-0 truncate text-sm font-bold text-foreground">
                {cat.label}
              </span>
              <ScoreInput
                value={isAbsent ? 0 : (e.scores[cat.key] ?? 0)}
                max={cat.max}
                label={cat.label}
                disabled={isAbsent || controlsLocked}
                onChange={(n) => setScore(id, cat.key, n)}
              />
            </div>
          ))}
        </div>
        <div className="mt-3 flex items-center justify-between border-t border-border pt-2">
          <span className="text-sm font-bold text-muted-foreground">المجموع</span>
          <span
            className={`text-base font-extrabold tabular-nums ${totalOf(e, rubric) === 0 ? "text-muted-foreground" : "text-success"}`}
          >
            {toAr(totalOf(e, rubric))}/{toAr(rubricTotalMax)}
          </span>
        </div>
      </div>

      {/* Individual plan / ward log expanders */}
      <div className="flex flex-col items-start gap-2">
        {hasIndividualPlan && (
          <button
            type="button"
            className="topbar-btn btn-ghost"
            style={{ fontSize: 11, padding: "5px 10px", marginBottom: 4 }}
            onClick={(ev) => {
              ev.stopPropagation();
              togglePlanPanel(id);
            }}
          >
            {planPanelStudentId === id ? (
              <>
                <i className="ti ti-chevron-up" />{" "}
                {openPlan ? "إخفاء سجل الورد" : "إخفاء الخطة الفردية"}
              </>
            ) : openPlan ? (
              <>
                <i className="ti ti-notebook" /> سجل ورد الطالب
              </>
            ) : progressByStudentId[id]?.progressIsPersisted ? (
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

        {hasIndividualPlan &&
          linkedPlan &&
          planPanelStudentId === id &&
          (openPlan ? (
            <OpenWardLog planId={linkedPlan._id} studentId={id} />
          ) : linkedPlan.segments.length > 1 ? (
            linkedPlan.segments.map((seg) => (
              <IndividualPlanPanel
                key={seg.type}
                planId={linkedPlan._id}
                studentId={id}
                studentName={name}
                basePlan={linkedPlan}
                type={seg.type}
              />
            ))
          ) : (
            <IndividualPlanPanel
              planId={linkedPlan._id}
              studentId={id}
              studentName={name}
              basePlan={linkedPlan}
            />
          ))}

        {!hasIndividualPlan && (
          <button
            type="button"
            className="topbar-btn btn-ghost"
            style={{
              fontSize: 11,
              padding: "5px 10px",
              marginBottom: 4,
              color: "var(--green)",
              borderColor: "rgba(26,92,42,0.25)",
            }}
            onClick={(ev) => {
              ev.stopPropagation();
              createPlanForStudent(id);
            }}
          >
            <i className="ti ti-plus" /> أضف خطة للمسار
          </button>
        )}
      </div>
    </div>
  );
}
