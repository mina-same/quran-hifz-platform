import { toAr } from "../../../../lib/format";
import { fmtDate } from "./helpers";
import { type TeacherAttendanceData } from "./useTeacherAttendanceData";

export function DaySlider({
  dayChips,
  effectiveDate,
  scheduledSet,
  scheduledSorted,
  setDayNotice,
  setSelectedDate,
  trackRef,
}: {
  dayChips: TeacherAttendanceData["dayChips"];
  effectiveDate: TeacherAttendanceData["effectiveDate"];
  scheduledSet: TeacherAttendanceData["scheduledSet"];
  scheduledSorted: TeacherAttendanceData["scheduledSorted"];
  setDayNotice: TeacherAttendanceData["setDayNotice"];
  setSelectedDate: TeacherAttendanceData["setSelectedDate"];
  trackRef: TeacherAttendanceData["trackRef"];
}) {
  return (
    <div className="day-slider" role="tablist" aria-label="اختر اليوم">
      <button
        type="button"
        className="day-slider-arrow"
        onClick={() => {
          const i = scheduledSorted.indexOf(effectiveDate);
          if (i > 0) setSelectedDate(scheduledSorted[i - 1]);
        }}
        disabled={scheduledSorted.indexOf(effectiveDate) <= 0}
        aria-label="اليوم السابق"
      >
        <i className="ti ti-chevron-right" />
      </button>
      <div className="day-slider-track" ref={trackRef}>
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
                  setDayNotice(`${fmtDate(d.iso)} — هذا اليوم غير مشمول بخطة الحفظ الحالية`);
                  return;
                }
                setDayNotice(null);
                setSelectedDate(d.iso);
              }}
              title={enabled ? fmtDate(d.iso) : "لا يوجد خطة لهذا اليوم"}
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
        className="day-slider-arrow"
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
  );
}
