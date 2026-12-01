import { Alert } from "../../components/common/Alert";
import { SkeletonCard } from "../../components/common/Skeleton";
import { MessageParentsModal } from "../../components/common/MessageParentsModal";
import { toAr } from "../../../lib/format";
import { NdAlert } from "@/redesign/components";
import { STATUS_CFG, fmtDayLabel } from "./track-detail/helpers";
import { PlanTab } from "./track-detail/PlanTab";
import { useTrackDetailData } from "./track-detail/useTrackDetailData";
import { OverviewView } from "./track-detail/OverviewView";
import { SessionView } from "./track-detail/SessionView";

export function TeacherTrackDetail() {
  const d = useTrackDetailData();
  const {
    readOnly,
    isAdmin,
    teacherId,
    trackId,
    loadingTracks,
    track,
    roster,
    messageParentsOpen,
    setMessageParentsOpen,
    tab,
    view,
    selectedId,
    setSelectedId,
    setStudentSheetOpen,
    setAdvanceAfter,
    openPlanSection,
    setOpenPlanSection,
    togglePlanSection,
    dayNotice,
    setDayNotice,
    setSelectedDate,
    linkedPlan,
    rangeReversed,
    openPlan,
    generateSchedule,
    updateScheduleEntry,
    editingDay,
    setEditingDay,
    dayRangeStart,
    setDayRangeStart,
    dayRangeEnd,
    setDayRangeEnd,
    dayPageStart,
    setDayPageStart,
    dayPageEnd,
    setDayPageEnd,
    dayJuz,
    setDayJuz,
    dayError,
    scheduleTypes,
    schedTbl,
    guardDiscardDayEdit,
    handleScheduleToggle,
    startEditDay,
    handleRegenerateSchedule,
    saveEditDay,
    scheduledSet,
    scheduledSorted,
    dayChips,
    effectiveDate,
    trackRef,
    savedById,
    isFutureDay,
    createNewPlan,
    editLinkedPlan,
  } = d;

  if (!trackId) {
    return (
      <Alert tone="warning">
        لم يتم تحديد مسار. عد إلى صفحة المسارات واختر مساراً لعرض تفاصيله.
      </Alert>
    );
  }
  if (loadingTracks) return <SkeletonCard lines={4} />;
  if (!track) return <Alert tone="danger">هذا المسار غير موجود أو لم تعد مُسنَداً إليه.</Alert>;

  const cfg = STATUS_CFG[track.status];
  const enrolled = roster.length;
  const pct = Math.min(100, Math.round((enrolled / track.maxStudents) * 100));
  const barClr = pct >= 90 ? "#ef4444" : pct >= 70 ? "#f59e0b" : "var(--green)";
  // UI-only derived values for the overview / session views.
  const recordedCount = roster.filter((st) => !!savedById[st._id]).length;
  const recordedPct = roster.length ? Math.round((recordedCount / roster.length) * 100) : 0;
  const allRecorded = roster.length > 0 && recordedCount === roster.length;
  const planPct = linkedPlan?.progress ? linkedPlan.progress.percent : null;
  // Session view: selected student (default: first not yet recorded, else first).
  const sessionSelId =
    selectedId && roster.some((st) => st._id === selectedId)
      ? selectedId
      : ((roster.find((st) => !savedById[st._id]) ?? roster[0])?._id ?? null);
  const sessionStatusOf = (sid: string) => {
    const saved = savedById[sid];
    return !saved
      ? {
          label: "لم يُسجَّل",
          icon: "ti-circle",
          chip: "border-2 border-border text-muted-foreground",
        }
      : saved.attendanceStatus === "غائب"
        ? { label: "غائب", icon: "ti-x", chip: "bg-danger-soft text-danger" }
        : saved.attendanceStatus === "مستأذن"
          ? { label: "مستأذن", icon: "ti-user-exclamation", chip: "bg-muted text-muted-foreground" }
          : { label: "سُجّل", icon: "ti-check", chip: "bg-success-soft text-success" };
  };
  const selectSessionStudent = (sid: string) => {
    setSelectedId(sid);
    setAdvanceAfter(null);
    setStudentSheetOpen(false);
  };
  const ctaLabel = readOnly
    ? "عرض سجل اليوم"
    : allRecorded
      ? "مراجعة اليوم"
      : recordedCount > 0
        ? "متابعة التسجيل"
        : "ابدأ تسجيل اليوم";

  // Day switcher — rendered once, in whichever view is showing.
  const dayBar =
    scheduledSorted.length > 0 ? (
      <div
        className="flex items-center gap-2 rounded-2xl border border-border bg-card p-2 shadow-sm"
        role="tablist"
        aria-label="اختر اليوم"
      >
        <button
          type="button"
          className="grid size-11 shrink-0 place-items-center rounded-xl border border-border bg-surface-2 text-xl text-foreground transition-colors hover:bg-primary hover:text-primary-foreground disabled:pointer-events-none disabled:opacity-40"
          onClick={() => {
            const i = scheduledSorted.indexOf(effectiveDate);
            if (i > 0) setSelectedDate(scheduledSorted[i - 1]);
          }}
          disabled={scheduledSorted.indexOf(effectiveDate) <= 0}
          aria-label="اليوم السابق"
        >
          <i className="ti ti-chevron-right" />
        </button>
        <div className="day-slider-track min-w-0" ref={trackRef}>
          {dayChips.map((d) => {
            const enabled = scheduledSet.has(d.iso);
            const isSel = d.iso === effectiveDate;
            return (
              <button
                key={d.iso}
                type="button"
                role="tab"
                aria-selected={isSel}
                aria-disabled={!enabled}
                className={`day-chip ${isSel ? "active" : ""} ${d.isToday ? "is-today" : ""} ${!enabled ? "not-planned" : ""}`}
                onClick={() => {
                  if (!enabled) {
                    setDayNotice(`${fmtDayLabel(d.iso)} — هذا اليوم غير مشمول بخطة الحفظ الحالية`);
                    return;
                  }
                  setDayNotice(null);
                  setSelectedDate(d.iso);
                }}
                title={enabled ? fmtDayLabel(d.iso) : "لا يوجد خطة لهذا اليوم"}
              >
                <span className="day-chip-wd">{d.weekday}</span>
                <span className="day-chip-num">{toAr(d.dayNum)}</span>
                {d.isToday && <span className="day-chip-today-dot" />}
              </button>
            );
          })}
        </div>
        <button
          type="button"
          className="grid size-11 shrink-0 place-items-center rounded-xl border border-border bg-surface-2 text-xl text-foreground transition-colors hover:bg-primary hover:text-primary-foreground disabled:pointer-events-none disabled:opacity-40"
          onClick={() => {
            const i = scheduledSorted.indexOf(effectiveDate);
            if (i >= 0 && i < scheduledSorted.length - 1) setSelectedDate(scheduledSorted[i + 1]);
          }}
          disabled={scheduledSorted.indexOf(effectiveDate) >= scheduledSorted.length - 1}
          aria-label="اليوم التالي"
        >
          <i className="ti ti-chevron-left" />
        </button>
      </div>
    ) : null;

  const banners =
    dayNotice || scheduledSorted.length === 0 || isFutureDay ? (
      <div className="flex flex-col gap-3">
        {dayNotice && (
          <NdAlert tone="warning" icon="ti-calendar-off">
            {dayNotice}
          </NdAlert>
        )}

        {scheduledSorted.length === 0 && (
          <NdAlert tone="warning" icon="ti-calendar-plus" title="أضف خطة أولاً">
            لا يوجد خطة حفظ نشطة لهذا المسار — لا يمكن تسجيل الحضور والتقييم قبل إضافة خطة. أضف خطة
            من تبويب "الخطة" أولاً لتفعيل التسجيل والتقويم.
          </NdAlert>
        )}

        {isFutureDay && (
          <NdAlert tone="warning" icon="ti-clock">
            هذا اليوم لم يحن بعد — لا يمكن تسجيل الحضور والتقييم مسبقًا لجلسة لم تُعقد.
          </NdAlert>
        )}
      </div>
    ) : null;

  return (
    <>
      <MessageParentsModal
        open={messageParentsOpen}
        onClose={() => setMessageParentsOpen(false)}
        trackId={track._id}
        students={roster}
      />

      <OverviewView
        d={d}
        cfg={cfg}
        enrolled={enrolled}
        pct={pct}
        recordedCount={recordedCount}
        recordedPct={recordedPct}
        allRecorded={allRecorded}
        planPct={planPct}
        ctaLabel={ctaLabel}
        dayBar={dayBar}
        banners={banners}
        track={track}
      />

      <SessionView
        d={d}
        recordedCount={recordedCount}
        recordedPct={recordedPct}
        allRecorded={allRecorded}
        sessionSelId={sessionSelId}
        sessionStatusOf={sessionStatusOf}
        selectSessionStudent={selectSessionStudent}
        dayBar={dayBar}
        banners={banners}
        track={track}
      />

      {view === "overview" && tab === "plan" && (
        <PlanTab
          track={track}
          teacherId={teacherId}
          isAdmin={isAdmin}
          linkedPlan={linkedPlan}
          openPlan={openPlan}
          rangeReversed={rangeReversed}
          openPlanSection={openPlanSection}
          setOpenPlanSection={setOpenPlanSection}
          togglePlanSection={togglePlanSection}
          createNewPlan={createNewPlan}
          editLinkedPlan={editLinkedPlan}
          generateSchedule={generateSchedule}
          updateScheduleEntry={updateScheduleEntry}
          handleScheduleToggle={handleScheduleToggle}
          handleRegenerateSchedule={handleRegenerateSchedule}
          guardDiscardDayEdit={guardDiscardDayEdit}
          startEditDay={startEditDay}
          saveEditDay={saveEditDay}
          editingDay={editingDay}
          setEditingDay={setEditingDay}
          dayRangeStart={dayRangeStart}
          setDayRangeStart={setDayRangeStart}
          dayRangeEnd={dayRangeEnd}
          setDayRangeEnd={setDayRangeEnd}
          dayPageStart={dayPageStart}
          setDayPageStart={setDayPageStart}
          dayPageEnd={dayPageEnd}
          setDayPageEnd={setDayPageEnd}
          dayJuz={dayJuz}
          setDayJuz={setDayJuz}
          dayError={dayError}
          schedTbl={schedTbl}
          scheduleTypes={scheduleTypes}
        />
      )}
    </>
  );
}
