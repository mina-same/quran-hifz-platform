import { usePlanForm } from "./plan-form/usePlanForm";
import { PlanSection } from "./plan-form/PlanSection";
import { BasicsCard } from "./plan-form/BasicsCard";
import { TypePickerCard } from "./plan-form/TypePickerCard";
import { SegmentCards } from "./plan-form/SegmentCards";
import { TargetCard } from "./plan-form/TargetCard";
import { RosterCard } from "./plan-form/RosterCard";
import { HolidaysCard } from "./plan-form/HolidaysCard";
import { DurationCard } from "./plan-form/DurationCard";
import { RubricCard } from "./plan-form/RubricCard";
import { SchedulePreviewCard } from "./plan-form/SchedulePreviewCard";
import { PlanSaveBar, PlanSummary } from "./plan-form/PlanSummary";

export function TeacherPlanForm() {
  const { showPage, teacherId, tracks, allStudents, allTeachers, planRecord, planPanelStudentId, setPlanPanelStudentId, form, setForm, formError, holidayBoundMin, holidayBoundMax, holidayFrom, setHolidayFrom, holidayTo, setHolidayTo, addHolidays, sf, toggleType, setOpenWard, updateSegment, activeWeekdays, rosterStudents, progressByStudentId, handleSubmit, isPending, schedulePreview, openPreview, previewTbl, openPreviewTbl, previewShortfall, previewDayCount } = usePlanForm();

  return (
    <div className="flex flex-wrap items-start gap-6">
      <div className="flex min-w-0 flex-[999_1_560px] flex-col gap-8">
        <PlanSection n={1} id="plan-sec-1" title="الأساسيات" desc="اسم الخطة وطريقة متابعة الورد">
          <BasicsCard planRecord={planRecord} form={form} sf={sf} setOpenWard={setOpenWard} />
        </PlanSection>

        <PlanSection
          n={2}
          id="plan-sec-2"
          title="المحتوى"
          desc={form.openWard ? "لكل نوع أيامه — المقطع يُسجَّل في كل حلقة" : "لكل نوع أيامه ونطاقه"}
        >
          <TypePickerCard form={form} toggleType={toggleType} />
          <SegmentCards form={form} updateSegment={updateSegment} />
        </PlanSection>

        <PlanSection n={3} id="plan-sec-3" title="لمن ومتى" desc="المسار والمدة والعطلات — المدة واحدة لكل الأنواع">
          <TargetCard teacherId={teacherId} tracks={tracks} allStudents={allStudents} allTeachers={allTeachers} form={form} setForm={setForm} sf={sf} />
          <RosterCard planRecord={planRecord} planPanelStudentId={planPanelStudentId} setPlanPanelStudentId={setPlanPanelStudentId} rosterStudents={rosterStudents} progressByStudentId={progressByStudentId} />
          <DurationCard form={form} sf={sf} />
          <HolidaysCard form={form} holidayBoundMin={holidayBoundMin} holidayBoundMax={holidayBoundMax} holidayFrom={holidayFrom} setHolidayFrom={setHolidayFrom} holidayTo={holidayTo} setHolidayTo={setHolidayTo} addHolidays={addHolidays} sf={sf} activeWeekdays={activeWeekdays} />
        </PlanSection>

        <PlanSection n={4} id="plan-sec-4" title="التقييم" desc="تقسيمة الدرجات اليومية">
          <RubricCard form={form} sf={sf} />
        </PlanSection>

        <div id="plan-preview" className="scroll-mt-4">
          <SchedulePreviewCard form={form} schedulePreview={schedulePreview} openPreview={openPreview} previewTbl={previewTbl} openPreviewTbl={openPreviewTbl} previewShortfall={previewShortfall} previewDayCount={previewDayCount} />
        </div>

        <PlanSaveBar handleSubmit={handleSubmit} isPending={isPending} showPage={showPage} previewDayCount={previewDayCount} previewShortfall={previewShortfall} formError={formError} />
      </div>

      <aside aria-label="ملخص الخطة" className="w-full lg:sticky lg:top-4 lg:max-w-[340px] lg:flex-[1_1_300px]">
        <PlanSummary form={form} teacherId={teacherId} formError={formError} handleSubmit={handleSubmit} isPending={isPending} showPage={showPage} previewShortfall={previewShortfall} previewDayCount={previewDayCount} />
      </aside>
    </div>
  );
}
