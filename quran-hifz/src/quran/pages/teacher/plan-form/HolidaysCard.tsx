import type { PlanForm } from "./usePlanForm";
import { Card } from "../../../components/common/Card";
import { WEEK_DAYS } from "../../../lib/quranRange";
import { fmtDate } from "./helpers";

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
    <>
      {/* ── Holidays card. Days now live per type, above. ── */}
      <Card icon="ti-calendar-off" title="أيام العطلات">
        {/* Holidays — active days the plan pauses on (Eid, exams, travel).
            A holiday consumes no occurrence, so its portion shifts to the
            next working day and the plan's content is never lost. */}
        <div style={{ marginTop: 18, borderTop: "1px solid var(--border)", paddingTop: 16 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 10 }}>
            <i className="ti ti-calendar-off" style={{ fontSize: 15, color: "var(--gold)" }} />
            <span style={{ fontSize: 13, fontWeight: 700, color: "var(--text)" }}>
              أيام العطلات
            </span>
            {form.holidays.length > 0 && (
              <span
                style={{
                  borderRadius: 999,
                  padding: "1px 8px",
                  background: "var(--gold-pale)",
                  color: "var(--brown)",
                  fontSize: 11,
                  fontWeight: 700,
                }}
              >
                {form.holidays.length}
              </span>
            )}
          </div>

          <div
            className="grid-collapse"
            style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}
          >
            <label
              style={{ display: "block", fontSize: 11, color: "var(--text2)", fontWeight: 600 }}
            >
              من
              <input
                className="form-input"
                type="date"
                dir="ltr"
                value={holidayFrom}
                min={holidayBoundMin}
                max={holidayBoundMax}
                onChange={(e) => setHolidayFrom(e.target.value)}
                style={{ width: "100%", marginTop: 4 }}
              />
            </label>
            <label
              style={{ display: "block", fontSize: 11, color: "var(--text2)", fontWeight: 600 }}
            >
              إلى (اختياري)
              <input
                className="form-input"
                type="date"
                dir="ltr"
                value={holidayTo}
                /* Never lets the end fall before the start it is paired with. */
                min={holidayFrom || holidayBoundMin}
                max={holidayBoundMax}
                onChange={(e) => setHolidayTo(e.target.value)}
                style={{ width: "100%", marginTop: 4 }}
              />
            </label>
          </div>
          <button
            type="button"
            className="topbar-btn btn-primary"
            disabled={!holidayFrom}
            onClick={() => {
              addHolidays(holidayFrom, holidayTo);
              setHolidayFrom("");
              setHolidayTo("");
            }}
            style={{
              marginTop: 10,
              width: "100%",
              justifyContent: "center",
              whiteSpace: "nowrap",
              opacity: !holidayFrom ? 0.45 : 1,
              cursor: !holidayFrom ? "not-allowed" : "pointer",
            }}
          >
            <i className="ti ti-plus" />{" "}
            {holidayTo && holidayTo !== holidayFrom ? "إضافة الفترة" : "إضافة يوم"}
          </button>

          {form.holidays.length > 0 && (
            <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginTop: 12 }}>
              {form.holidays.map((h) => {
                // WEEK_DAYS runs Sat..Fri while getDay() runs Sun..Sat, hence the +1 shift.
                const weekday = WEEK_DAYS[(new Date(`${h}T00:00:00`).getDay() + 1) % 7];
                // Only matters if some type actually runs that weekday.
                const active = activeWeekdays.has(weekday);
                return (
                  <span
                    key={h}
                    title={
                      active
                        ? `${weekday} — يوم نشط، سيتم تخطيه`
                        : `${weekday} — ليس من أيام الخطة أصلًا، لا أثر لهذه العطلة`
                    }
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: 8,
                      paddingInlineStart: 12,
                      paddingInlineEnd: 5,
                      paddingBlock: 5,
                      borderRadius: 999,
                      fontSize: 12,
                      fontWeight: 600,
                      background: active ? "var(--gold-pale)" : "var(--cream)",
                      border: `1px solid ${active ? "rgba(201, 149, 42, 0.35)" : "var(--border)"}`,
                      color: active ? "var(--brown)" : "var(--text3)",
                    }}
                  >
                    <i className="ti ti-calendar-off" style={{ fontSize: 13, opacity: 0.65 }} />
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
                      style={{
                        display: "grid",
                        placeItems: "center",
                        width: 20,
                        height: 20,
                        borderRadius: 999,
                        border: "none",
                        cursor: "pointer",
                        background: "rgba(0, 0, 0, 0.06)",
                        color: "inherit",
                        padding: 0,
                      }}
                    >
                      <i className="ti ti-x" style={{ fontSize: 11 }} />
                    </button>
                  </span>
                );
              })}
            </div>
          )}

          <p style={{ margin: "10px 0 0", fontSize: 11, color: "var(--text3)", lineHeight: 1.7 }}>
            اختر "من" وحدها ليوم واحد، أو "من" و"إلى" لإضافة فترة كاملة (إجازة عيد، اختبارات، سفر).
            <br />
            لا يُحتسب يوم العطلة ضمن أيام الخطة حتى لو وافق يومًا نشطًا — ينتقل نصيبه إلى يوم العمل
            التالي.
            <br />
            العطلة التي لا توافق يومًا من أيام الخطة تظهر بلون باهت لأنه لا أثر لها.
          </p>
        </div>
      </Card>
    </>
  );
}
