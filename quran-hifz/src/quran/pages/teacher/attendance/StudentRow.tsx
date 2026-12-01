import { Alert } from "../../../components/common/Alert";
import {
  IndividualPlanPanel,
  planCoversStudent,
} from "../../../components/common/IndividualPlanPanel";
import { OpenWardPicker } from "../../../components/common/OpenWardPicker";
import { ScoreInput } from "../../../components/common/ScoreInput";
import { OpenWardLog } from "../../../components/common/OpenWardLog";
import { TOTAL_MAX } from "../../../lib/evaluationRubric";
import { toAr } from "../../../../lib/format";
import { avatarInitials, totalOf } from "./helpers";
import { CompactSurahAyah } from "./CompactSurahAyah";
import { AssignmentBanner } from "./AssignmentBanner";
import { ReachedPicker } from "./ReachedPicker";
import { type TeacherAttendanceData } from "./useTeacherAttendanceData";

export function StudentRow({
  s,
  assignmentsForStudent,
  bulkEvaluate,
  evalFor,
  expandedStudentId,
  isFutureDay,
  lastSavedId,
  linkedPlan,
  openPlan,
  openTypes,
  openWardFor,
  planPanelStudentId,
  progressByStudentId,
  rubric,
  rubricTotalMax,
  saveStudent,
  savedById,
  setAttendance,
  setOpenWardEdits,
  setScore,
  setWardDirEdits,
  suggestedFromFor,
  togglePlanPanel,
  toggleStudent,
  unlockStudent,
  unlockedIds,
  wardDirectionFor,
  clampReached,
  completedPointFor,
  reachedBounds,
  reversedForStudent,
  setCompletedPoint,
}: {
  s: TeacherAttendanceData["students"][number];
  assignmentsForStudent: TeacherAttendanceData["assignmentsForStudent"];
  bulkEvaluate: TeacherAttendanceData["bulkEvaluate"];
  evalFor: TeacherAttendanceData["evalFor"];
  expandedStudentId: TeacherAttendanceData["expandedStudentId"];
  isFutureDay: TeacherAttendanceData["isFutureDay"];
  lastSavedId: TeacherAttendanceData["lastSavedId"];
  linkedPlan: TeacherAttendanceData["linkedPlan"];
  openPlan: TeacherAttendanceData["openPlan"];
  openTypes: TeacherAttendanceData["openTypes"];
  openWardFor: TeacherAttendanceData["openWardFor"];
  planPanelStudentId: TeacherAttendanceData["planPanelStudentId"];
  progressByStudentId: TeacherAttendanceData["progressByStudentId"];
  rubric: TeacherAttendanceData["rubric"];
  rubricTotalMax: TeacherAttendanceData["rubricTotalMax"];
  saveStudent: TeacherAttendanceData["saveStudent"];
  savedById: TeacherAttendanceData["savedById"];
  setAttendance: TeacherAttendanceData["setAttendance"];
  setOpenWardEdits: TeacherAttendanceData["setOpenWardEdits"];
  setScore: TeacherAttendanceData["setScore"];
  setWardDirEdits: TeacherAttendanceData["setWardDirEdits"];
  suggestedFromFor: TeacherAttendanceData["suggestedFromFor"];
  togglePlanPanel: TeacherAttendanceData["togglePlanPanel"];
  toggleStudent: TeacherAttendanceData["toggleStudent"];
  unlockStudent: TeacherAttendanceData["unlockStudent"];
  unlockedIds: TeacherAttendanceData["unlockedIds"];
  wardDirectionFor: TeacherAttendanceData["wardDirectionFor"];
  clampReached: TeacherAttendanceData["clampReached"];
  completedPointFor: TeacherAttendanceData["completedPointFor"];
  reachedBounds: TeacherAttendanceData["reachedBounds"];
  reversedForStudent: TeacherAttendanceData["reversedForStudent"];
  setCompletedPoint: TeacherAttendanceData["setCompletedPoint"];
}) {
  const e = evalFor(s._id);
  // Absent and excused both mean "not present" — no grades, no ward.
  const isAbsent = e.attendanceStatus !== "حاضر";
  const isExcused = e.attendanceStatus === "مستأذن";
  const total = totalOf(e, rubric);
  const isExpanded = expandedStudentId === s._id;
  const hasSaved = !!savedById[s._id];
  const isUnlocked = unlockedIds.has(s._id);
  const controlsLocked = isFutureDay || (hasSaved && !isUnlocked);
  const hasIndividualPlan = !!linkedPlan && planCoversStudent(linkedPlan, s._id);
  const assignments = hasIndividualPlan ? assignmentsForStudent(s._id) : [];
  return (
    <div key={s._id} className={`att-row ${isAbsent && isExpanded ? "is-absent" : ""}`}>
      <div
        className="att-row-top"
        style={{ cursor: "pointer" }}
        onClick={() => toggleStudent(s._id)}
      >
        <div className="att-avatar">{avatarInitials(s.name)}</div>
        <div className="att-info">
          <div className="att-name">{s.name}</div>
          <div className="att-sub">
            {hasSaved
              ? `${e.attendanceStatus} — ${toAr(total)}/${toAr(TOTAL_MAX)}${isUnlocked ? " (وضع التعديل)" : ""}`
              : "لم يُسجَّل لهذا اليوم بعد"}
          </div>
        </div>
        <button
          type="button"
          className="topbar-btn btn-ghost"
          style={{ padding: "6px 10px" }}
          onClick={(ev) => {
            ev.stopPropagation();
            toggleStudent(s._id);
          }}
          aria-label={isExpanded ? "طي" : "توسيع"}
        >
          <i className={`ti ${isExpanded ? "ti-chevron-up" : "ti-chevron-down"}`} />
        </button>
      </div>

      {isExpanded && (
        <div style={{ padding: "10px 2px 4px" }}>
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
            assignments.map((assignment) => (
              <AssignmentBanner
                key={assignment.type}
                s={s}
                assignment={assignment}
                assignments={assignments}
                reversedForStudent={reversedForStudent}
              />
            ))
          ) : (
            <div style={{ fontSize: 11, color: "var(--text3)", marginBottom: 10 }}>
              لا يوجد جزء مخصص لهذا اليوم
            </div>
          )}

          {hasSaved && !isUnlocked && !isFutureDay && (
            <Alert tone="success" icon="ti-lock" style={{ marginBottom: 10 }}>
              تم تسجيل حضور وتقييم {s.name} لهذا اليوم. اضغط "تعديل" لتصحيح البيانات.
            </Alert>
          )}

          <div className="att-toggle" style={{ display: "inline-flex", marginBottom: 10 }}>
            <button
              type="button"
              disabled={controlsLocked}
              className={!isAbsent ? "active present" : ""}
              onClick={() => setAttendance(s._id, "حاضر")}
            >
              <i className="ti ti-check" /> حاضر
            </button>
            <button
              type="button"
              disabled={controlsLocked}
              className={isAbsent && !isExcused ? "active absent" : ""}
              onClick={() => setAttendance(s._id, "غائب")}
            >
              <i className="ti ti-x" /> غائب
            </button>
            <button
              type="button"
              disabled={controlsLocked}
              className={isExcused ? "active excused" : ""}
              onClick={() => setAttendance(s._id, "مستأذن")}
            >
              <i className="ti ti-user-exclamation" /> مستأذن
            </button>
          </div>

          {openPlan &&
            !isAbsent &&
            hasIndividualPlan &&
            openTypes.map((t) => (
              <OpenWardPicker
                key={t}
                type={t}
                showType={openTypes.length > 1}
                value={openWardFor(s._id, t)}
                suggestedFrom={suggestedFromFor(s._id, t)}
                disabled={controlsLocked}
                SurahAyah={CompactSurahAyah}
                onChange={(v) => setOpenWardEdits((prev) => ({ ...prev, [`${s._id}::${t}`]: v }))}
                direction={wardDirectionFor(s._id, t, true) ?? "forward"}
                onDirectionChange={(d) =>
                  setWardDirEdits((prev) => ({ ...prev, [`${s._id}::${t}`]: d }))
                }
              />
            ))}

          {!openPlan &&
            !isAbsent &&
            assignments.map((assignment) => (
              <ReachedPicker
                key={assignment.type}
                s={s}
                assignment={assignment}
                assignments={assignments}
                controlsLocked={controlsLocked}
                clampReached={clampReached}
                completedPointFor={completedPointFor}
                reachedBounds={reachedBounds}
                reversedForStudent={reversedForStudent}
                setCompletedPoint={setCompletedPoint}
              />
            ))}

          <div className="eval-scores">
            {rubric.map((cat) => (
              <div key={cat.key} className="eval-cat">
                <span className="eval-cat-label">{cat.label}</span>
                <ScoreInput
                  value={isAbsent ? 0 : (e.scores[cat.key] ?? 0)}
                  max={cat.max}
                  label={cat.label}
                  disabled={isAbsent || controlsLocked}
                  onChange={(n) => setScore(s._id, cat.key, n)}
                />
              </div>
            ))}
            <span className={`eval-total ${total === 0 ? "zero" : ""}`}>
              {toAr(total)}/{toAr(rubricTotalMax)}
            </span>
          </div>

          {hasIndividualPlan && (
            <button
              type="button"
              className="topbar-btn btn-ghost"
              style={{ fontSize: 11, padding: "5px 10px", marginBottom: 4 }}
              onClick={(ev) => {
                ev.stopPropagation();
                togglePlanPanel(s._id);
              }}
            >
              {planPanelStudentId === s._id ? (
                <>
                  <i className="ti ti-chevron-up" />{" "}
                  {openPlan ? "إخفاء سجل الورد" : "إخفاء الخطة الفردية"}
                </>
              ) : openPlan ? (
                <>
                  <i className="ti ti-notebook" /> سجل ورد الطالب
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

          {hasIndividualPlan &&
            linkedPlan &&
            planPanelStudentId === s._id &&
            (openPlan ? (
              <OpenWardLog planId={linkedPlan._id} studentId={s._id} />
            ) : linkedPlan.segments.length > 1 ? (
              linkedPlan.segments.map((seg) => (
                <IndividualPlanPanel
                  key={seg.type}
                  planId={linkedPlan._id}
                  studentId={s._id}
                  studentName={s.name}
                  basePlan={linkedPlan}
                  type={seg.type}
                />
              ))
            ) : (
              <IndividualPlanPanel
                planId={linkedPlan._id}
                studentId={s._id}
                studentName={s.name}
                basePlan={linkedPlan}
              />
            ))}

          <div style={{ display: "flex", justifyContent: "flex-end", marginTop: 10 }}>
            {isFutureDay ? (
              <button className="topbar-btn btn-ghost" style={{ padding: "8px 18px" }} disabled>
                <i className="ti ti-clock" /> اليوم لم يحن بعد
              </button>
            ) : hasSaved && !isUnlocked ? (
              <button
                className="topbar-btn btn-ghost"
                style={{ padding: "8px 18px" }}
                onClick={() => unlockStudent(s._id)}
              >
                <i className="ti ti-edit" /> تعديل
              </button>
            ) : (
              <button
                className="topbar-btn btn-primary"
                style={{ padding: "8px 18px" }}
                onClick={() => saveStudent(s._id, s.name)}
                disabled={bulkEvaluate.isPending}
              >
                {bulkEvaluate.isPending && lastSavedId === s._id ? (
                  <>
                    <i
                      className="ti ti-loader-2"
                      style={{ animation: "spin 1s linear infinite" }}
                    />{" "}
                    جارٍ الحفظ...
                  </>
                ) : isUnlocked ? (
                  <>
                    <i className="ti ti-device-floppy" /> حفظ التعديلات
                  </>
                ) : (
                  <>
                    <i className="ti ti-device-floppy" /> حفظ لهذا الطالب
                  </>
                )}
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
