import { useTopbar } from "../../context/useTopbar";
import { Card } from "../../components/common/Card";
import { Alert } from "../../components/common/Alert";
import { ContextPicker } from "../../components/common/ContextPicker";
import { SkeletonCard, SkeletonTable } from "../../components/common/Skeleton";
import { Leaderboard } from "../../components/common/Leaderboard";
import { DailyReportPrompt } from "../../components/common/DailyReportPrompt";
import { fmtDate } from "./attendance/helpers";
import { SessionHistoryTable } from "./attendance/SessionHistoryTable";
import { DaySlider } from "./attendance/DaySlider";
import { StudentRow } from "./attendance/StudentRow";
import { useTeacherAttendanceData } from "./attendance/useTeacherAttendanceData";

export function TeacherAttendance() {
  const {
    contexts,
    dayNotice,
    effectiveDate,
    isFutureDay,
    loadingPlans,
    loadingStudents,
    loadingTracks,
    readOnly,
    savedById,
    savedTodayReady,
    scheduledSorted,
    selected,
    setOverrides,
    setSelected,
    setSelectedDate,
    students,
    topAttendanceRows,
    topScoreRows,
    history,
    dayChips,
    scheduledSet,
    setDayNotice,
    trackRef,
    assignmentsForStudent,
    bulkEvaluate,
    evalFor,
    expandedStudentId,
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
  } = useTeacherAttendanceData();

  useTopbar(
    "ti-calendar-check",
    selected ? `الحضور والتقييم — ${selected.title}` : "الحضور والتقييم",
    selected ? (
      <button
        className="topbar-btn btn-ghost"
        onClick={() => {
          setSelected(null);
          setOverrides({});
          setSelectedDate("");
        }}
      >
        <i className="ti ti-arrow-right" /> المسارات
      </button>
    ) : undefined,
  );

  // ── View 1: context selector ──────────────────────────────────────
  if (!selected) {
    if (loadingTracks) {
      return <SkeletonCard lines={2} />;
    }
    return (
      <ContextPicker
        contexts={contexts}
        onSelect={setSelected}
        emptyLabel="لا توجد حلقات أو مسارات مسجلة لهذا المعلم"
        heading="اختر الحلقة أو المسار لتسجيل حضور وتقييم اليوم"
        actionLabel="أخذ الحضور والتقييم"
        actionIcon="ti-calendar-check"
      />
    );
  }

  // ── View 2: day slider + per-student attendance/evaluation/plan roster ──
  return (
    <>
      {/* Day slider — only when there are scheduled days for this context */}
      {loadingPlans ? (
        <SkeletonCard lines={1} />
      ) : scheduledSorted.length > 0 ? (
        <DaySlider
          dayChips={dayChips}
          effectiveDate={effectiveDate}
          scheduledSet={scheduledSet}
          scheduledSorted={scheduledSorted}
          setDayNotice={setDayNotice}
          setSelectedDate={setSelectedDate}
          trackRef={trackRef}
        />
      ) : null}

      {dayNotice && (
        <Alert tone="warning" icon="ti-calendar-off">
          {dayNotice}
        </Alert>
      )}

      {!loadingPlans && scheduledSorted.length === 0 && (
        <Alert tone="warning">
          لا يوجد خطة حفظ نشطة لهذا المسار — لا يمكن تحديد يوم محدد لتسجيل الحضور والتقييم، لكن
          يمكنك تسجيل حضور اليوم مباشرة أدناه. أضف خطة من صفحة "الخطط القرآنية" أولاً لتفعيل
          التقويم.
        </Alert>
      )}

      {isFutureDay && (
        <Alert tone="warning" icon="ti-clock">
          هذا اليوم لم يحن بعد — لا يمكن تسجيل الحضور والتقييم مسبقًا لجلسة لم تُعقد.
        </Alert>
      )}

      {!readOnly && scheduledSorted.length > 0 && (
        <DailyReportPrompt
          trackId={selected.id}
          date={effectiveDate}
          total={students.length}
          recorded={students.filter((st) => !!savedById[st._id]).length}
          ready={savedTodayReady}
          disabled={isFutureDay}
        />
      )}

      {(loadingPlans || scheduledSorted.length > 0) && (
        <Card
          icon="ti-calendar-event"
          title={selected.title}
          headerExtra={
            <span style={{ fontSize: 12, color: "var(--text2)" }}>{fmtDate(effectiveDate)}</span>
          }
        >
          {loadingStudents ? (
            <SkeletonTable cols={3} rows={5} />
          ) : students.length === 0 ? (
            <div style={{ textAlign: "center", color: "var(--text3)", padding: 24 }}>
              لا يوجد طلاب
            </div>
          ) : (
            <div className="att-list">
              {students.map((s) => (
                <StudentRow
                  key={s._id}
                  s={s}
                  assignmentsForStudent={assignmentsForStudent}
                  bulkEvaluate={bulkEvaluate}
                  evalFor={evalFor}
                  expandedStudentId={expandedStudentId}
                  isFutureDay={isFutureDay}
                  lastSavedId={lastSavedId}
                  linkedPlan={linkedPlan}
                  openPlan={openPlan}
                  openTypes={openTypes}
                  openWardFor={openWardFor}
                  planPanelStudentId={planPanelStudentId}
                  progressByStudentId={progressByStudentId}
                  rubric={rubric}
                  rubricTotalMax={rubricTotalMax}
                  saveStudent={saveStudent}
                  savedById={savedById}
                  setAttendance={setAttendance}
                  setOpenWardEdits={setOpenWardEdits}
                  setScore={setScore}
                  setWardDirEdits={setWardDirEdits}
                  suggestedFromFor={suggestedFromFor}
                  togglePlanPanel={togglePlanPanel}
                  toggleStudent={toggleStudent}
                  unlockStudent={unlockStudent}
                  unlockedIds={unlockedIds}
                  wardDirectionFor={wardDirectionFor}
                  clampReached={clampReached}
                  completedPointFor={completedPointFor}
                  reachedBounds={reachedBounds}
                  reversedForStudent={reversedForStudent}
                  setCompletedPoint={setCompletedPoint}
                />
              ))}
            </div>
          )}
        </Card>
      )}

      {history.length > 0 && (
        <Card icon="ti-history" title="سجل الجلسات">
          <SessionHistoryTable history={history} />
        </Card>
      )}

      {(topScoreRows.length > 0 || topAttendanceRows.length > 0) && (
        <Card icon="ti-medal" title="أبرز الطلاب">
          <div className="reports-grid grid-collapse">
            <div className="spotlight-col">
              <div className="spotlight-col-title">
                <i className="ti ti-trophy" /> الأعلى تقييمًا
              </div>
              <Leaderboard rows={topScoreRows} emptyText="لا يوجد بيانات كافية بعد" />
            </div>
            <div className="spotlight-col">
              <div className="spotlight-col-title">
                <i className="ti ti-calendar-check" /> الأعلى حضورًا
              </div>
              <Leaderboard rows={topAttendanceRows} emptyText="لا يوجد بيانات كافية بعد" />
            </div>
          </div>
        </Card>
      )}
    </>
  );
}
