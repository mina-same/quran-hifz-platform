import type { PlanForm } from "./usePlanForm";
import { Card } from "../../../components/common/Card";
import { WEEK_DAYS } from "../../../lib/quranRange";
import { fmtDate } from "./helpers";
import { toAr } from "../../../../lib/format";
import { NdBadge, NdButton, NdField, NdInput, Ti } from "@/redesign/components";
import { cn } from "@/lib/utils";

export function HolidaysCard({
  form,
  holidayBoundMin,
  holidayBoundMax,
  holidayFrom,
  setHolidayFrom,
  holidayTo,
  setHolidayTo,
  addHolidays,
  sf,
  activeWeekdays,
}: Pick<
  PlanForm,
  | "form"
  | "holidayBoundMin"
  | "holidayBoundMax"
  | "holidayFrom"
  | "setHolidayFrom"
  | "holidayTo"
  | "setHolidayTo"
  | "addHolidays"
  | "sf"
  | "activeWeekdays"
>) {
  return (
    <Card
      icon="ti-calendar-off"
      title="أيام العطلات"
      headerExtra={
        form.holidays.length > 0 ? (
          <NdBadge tone="gold" dot={false}>
            {toAr(form.holidays.length)}
          </NdBadge>
        ) : undefined
      }
    >
      {/* Holidays — active days the plan pauses on (Eid, exams, travel).
          A holiday consumes no occurrence, so its portion shifts to the
          next working day and the plan's content is never lost. */}
      <div className="flex flex-col gap-4">
        <div className="grid grid-cols-1 items-end gap-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto]">
          <NdField label="من">
            {(id) => (
              <NdInput
                id={id}
                type="date"
                ltr
                value={holidayFrom}
                min={holidayBoundMin}
                max={holidayBoundMax}
                onChange={(e) => setHolidayFrom(e.target.value)}
              />
            )}
          </NdField>
          <NdField label={<>إلى <span className="font-normal text-muted-foreground">(اختياري)</span></>}>
            {(id) => (
              <NdInput
                id={id}
                type="date"
                ltr
                value={holidayTo}
                /* Never lets the end fall before the start it is paired with. */
                min={holidayFrom || holidayBoundMin}
                max={holidayBoundMax}
                onChange={(e) => setHolidayTo(e.target.value)}
              />
            )}
          </NdField>
          <NdButton
            variant="outline"
            icon="ti-plus"
            disabled={!holidayFrom}
            onClick={() => {
              addHolidays(holidayFrom, holidayTo);
              setHolidayFrom("");
              setHolidayTo("");
            }}
          >
            {holidayTo && holidayTo !== holidayFrom ? "إضافة الفترة" : "إضافة يوم"}
          </NdButton>
        </div>

        {form.holidays.length > 0 && (
          <ul className="m-0 flex list-none flex-wrap gap-2 p-0">
            {form.holidays.map((h) => {
              // WEEK_DAYS runs Sat..Fri while getDay() runs Sun..Sat, hence the +1 shift.
              const weekday = WEEK_DAYS[(new Date(`${h}T00:00:00`).getDay() + 1) % 7];
              // Only matters if some type actually runs that weekday.
              const active = activeWeekdays.has(weekday);
              return (
                <li
                  key={h}
                  title={
                    active
                      ? `${weekday} — يوم نشط، سيتم تخطيه`
                      : `${weekday} — ليس من أيام الخطة أصلًا، لا أثر لهذه العطلة`
                  }
                  className={cn(
                    "inline-flex items-center gap-2 rounded-full border py-1 pe-1 ps-3 text-xs font-bold",
                    active
                      ? "border-gold-400/40 bg-secondary text-gold-ink"
                      : "border-border bg-surface-2 text-muted-foreground",
                  )}
                >
                  <Ti name="ti-calendar-off" className="opacity-70" />
                  <span>{fmtDate(`${h}T00:00:00`)}</span>
                  <button
                    type="button"
                    onClick={() =>
                      sf(
                        "holidays",
                        form.holidays.filter((d) => d !== h),
                      )
                    }
                    aria-label={`حذف عطلة ${h}`}
                    className="grid size-6 place-items-center rounded-full hover:bg-foreground/10"
                  >
                    <Ti name="ti-x" className="text-xs" />
                  </button>
                </li>
              );
            })}
          </ul>
        )}

        <ul className="m-0 flex list-disc flex-col gap-1 ps-4 text-xs leading-6 text-muted-foreground">
          <li>اختر "من" وحدها ليوم واحد، أو "من" و"إلى" لإضافة فترة كاملة (إجازة عيد، اختبارات، سفر).</li>
          <li>لا يُحتسب يوم العطلة ضمن أيام الخطة حتى لو وافق يومًا نشطًا — ينتقل نصيبه إلى يوم العمل التالي.</li>
          <li>العطلة التي لا توافق يومًا من أيام الخطة تظهر بلون باهت لأنه لا أثر لها.</li>
        </ul>
      </div>
    </Card>
  );
}
