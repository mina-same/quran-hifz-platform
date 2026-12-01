import { usePlanForm } from "./plan-form/usePlanForm";
import { HeaderCard } from "./plan-form/HeaderCard";
import { SegmentCards } from "./plan-form/SegmentCards";
import { TargetCard } from "./plan-form/TargetCard";
import { RosterCard } from "./plan-form/RosterCard";
import { HolidaysCard } from "./plan-form/HolidaysCard";
import { DurationCard } from "./plan-form/DurationCard";
import { RubricCard } from "./plan-form/RubricCard";
import { SchedulePreviewCard } from "./plan-form/SchedulePreviewCard";

export function TeacherPlanForm() {
  const { showPage, teacherId, tracks, allStudents, allTeachers, planRecord, planPanelStudentId, setPlanPanelStudentId, form, setForm, formError, holidayBoundMin, holidayBoundMax, holidayFrom, setHolidayFrom, holidayTo, setHolidayTo, addHolidays, sf, toggleType, setOpenWard, updateSegment, activeWeekdays, rosterStudents, progressByStudentId, handleSubmit, isPending, schedulePreview, openPreview, previewTbl, openPreviewTbl, headerTypeCfg, previewShortfall, previewDayCount } = usePlanForm();

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      <HeaderCard showPage={showPage} planRecord={planRecord} form={form} formError={formError} sf={sf} toggleType={toggleType} setOpenWard={setOpenWard} handleSubmit={handleSubmit} isPending={isPending} headerTypeCfg={headerTypeCfg} />

      <SegmentCards form={form} updateSegment={updateSegment} />

      <TargetCard teacherId={teacherId} tracks={tracks} allStudents={allStudents} allTeachers={allTeachers} form={form} setForm={setForm} sf={sf} />

      <RosterCard planRecord={planRecord} planPanelStudentId={planPanelStudentId} setPlanPanelStudentId={setPlanPanelStudentId} rosterStudents={rosterStudents} progressByStudentId={progressByStudentId} />

      <HolidaysCard form={form} holidayBoundMin={holidayBoundMin} holidayBoundMax={holidayBoundMax} holidayFrom={holidayFrom} setHolidayFrom={setHolidayFrom} holidayTo={holidayTo} setHolidayTo={setHolidayTo} addHolidays={addHolidays} sf={sf} activeWeekdays={activeWeekdays} />


      <DurationCard form={form} sf={sf} />

      <RubricCard form={form} sf={sf} />

      <SchedulePreviewCard form={form} schedulePreview={schedulePreview} openPreview={openPreview} previewTbl={previewTbl} openPreviewTbl={openPreviewTbl} previewShortfall={previewShortfall} previewDayCount={previewDayCount} />

      <div style={{ display: "flex", gap: 10 }}>
        <button
          className="topbar-btn btn-primary"
          style={{ flex: 1, justifyContent: "center", padding: "11px 0" }}
          onClick={handleSubmit} disabled={isPending}
        >
          {isPending
            ? <><i className="ti ti-loader-2" style={{ animation: "spin 1s linear infinite" }} /> جارٍ الحفظ...</>
            : <><i className="ti ti-check" /> حفظ الخطة</>
          }
        </button>
        <button className="topbar-btn btn-ghost" style={{ padding: "11px 20px" }} onClick={() => showPage("plans")}>إلغاء</button>
      </div>
    </div>
  );
}
