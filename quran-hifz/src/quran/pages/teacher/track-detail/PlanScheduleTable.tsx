import { type Dispatch, type SetStateAction } from "react";
import { Badge } from "../../../components/common/Badge";
import { Pagination } from "../../../components/common/Pagination";
import { SortTh, TableToolbar, TableFilter } from "../../../components/common/TableTools";
import { type useTableControls } from "../../../lib/useTableControls";
import {
  type useGenerateSchedule,
  type useUpdateScheduleEntry,
  type QuranPlan,
  type RangePoint,
  type ScheduleEntry,
  type PlanType,
} from "../../../api/quran-plans";
import { toAr } from "../../../../lib/format";
import { pageLabel, compactInputStyle, surahName, toDateOnly, fmtDayLabel } from "./helpers";
import { CompactSurahAyah } from "./CompactSurahAyah";

/* ─── "plan" tab: schedule table (presentational) ─── */
export function PlanScheduleTable({
  linkedPlan,
  openPlan,
  rangeReversed,
  openPlanSection,
  generateSchedule,
  updateScheduleEntry,
  handleRegenerateSchedule,
  guardDiscardDayEdit,
  startEditDay,
  saveEditDay,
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
  schedTbl,
  scheduleTypes,
}: {
  linkedPlan: QuranPlan;
  openPlan: boolean;
  rangeReversed: boolean;
  openPlanSection: "link" | "schedule" | null;
  generateSchedule: ReturnType<typeof useGenerateSchedule>;
  updateScheduleEntry: ReturnType<typeof useUpdateScheduleEntry>;
  handleRegenerateSchedule: () => void;
  guardDiscardDayEdit: () => boolean;
  startEditDay: (entry: ScheduleEntry) => void;
  saveEditDay: () => Promise<void>;
  editingDay: ScheduleEntry | null;
  setEditingDay: Dispatch<SetStateAction<ScheduleEntry | null>>;
  dayRangeStart: RangePoint;
  setDayRangeStart: Dispatch<SetStateAction<RangePoint>>;
  dayRangeEnd: RangePoint;
  setDayRangeEnd: Dispatch<SetStateAction<RangePoint>>;
  dayPageStart: number;
  setDayPageStart: Dispatch<SetStateAction<number>>;
  dayPageEnd: number;
  setDayPageEnd: Dispatch<SetStateAction<number>>;
  dayJuz: number;
  setDayJuz: Dispatch<SetStateAction<number>>;
  dayError: string;
  schedTbl: ReturnType<typeof useTableControls<QuranPlan["schedule"][number]>>;
  scheduleTypes: PlanType[];
}) {
  return (
    <>
      {!openPlan && openPlanSection === "schedule" && (
        <div style={{ marginTop: 14 }}>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              flexWrap: "wrap",
              gap: 8,
              marginBottom: 8,
            }}
          >
            <span style={{ fontSize: 11, color: "var(--text3)" }}>
              {generateSchedule.isPending ? (
                <>
                  <i
                    className="ti ti-loader-2"
                    style={{ animation: "spin 1s linear infinite", marginLeft: 4 }}
                  />
                  جارٍ حفظ التوزيع...
                </>
              ) : linkedPlan.scheduleIsPersisted ? (
                <>
                  <i
                    className="ti ti-database-check"
                    style={{ marginLeft: 4, color: "var(--green)" }}
                  />
                  توزيع محفوظ في قاعدة البيانات
                </>
              ) : (
                <>
                  <i className="ti ti-refresh" style={{ marginLeft: 4 }} />
                  توزيع محسوب مؤقتًا (غير محفوظ)
                </>
              )}
            </span>
            <button
              className="topbar-btn btn-ghost"
              style={{ fontSize: 11, padding: "5px 10px" }}
              onClick={handleRegenerateSchedule}
              disabled={generateSchedule.isPending}
            >
              <i className="ti ti-device-floppy" />{" "}
              {linkedPlan.scheduleIsPersisted
                ? "إعادة الحفظ من الإعدادات الحالية"
                : "حفظ التوزيع في قاعدة البيانات"}
            </button>
          </div>
          <TableToolbar
            t={schedTbl}
            placeholder="البحث باسم السورة أو رقم الجزء..."
            noun="يوم"
            sortOptions={[
              { key: "idx", label: "#" },
              { key: "date", label: "التاريخ" },
              { key: "juz", label: "الجزء" },
              { key: "pages", label: "الصفحات" },
            ]}
          >
            <TableFilter
              t={schedTbl}
              k="when"
              label="كل الأيام"
              options={[
                { value: "past", label: "أيام سابقة" },
                { value: "today", label: "اليوم" },
                { value: "upcoming", label: "قادمة" },
              ]}
            />
            {scheduleTypes.length > 1 && (
              <TableFilter
                t={schedTbl}
                k="type"
                label="كل الأنواع"
                options={scheduleTypes.map((ty) => ({ value: ty, label: ty }))}
              />
            )}
          </TableToolbar>
          <div className="tbl-wrap" style={{ maxHeight: "50vh" }}>
            <table className="tbl">
              <thead>
                <tr>
                  <SortTh t={schedTbl} k="idx">
                    #
                  </SortTh>
                  <SortTh t={schedTbl} k="date">
                    التاريخ
                  </SortTh>
                  <SortTh t={schedTbl} k="juz">
                    الجزء
                  </SortTh>
                  <th>من</th>
                  <th>إلى</th>
                  <SortTh t={schedTbl} k="pages">
                    الصفحات
                  </SortTh>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {schedTbl.pageRows.map((s) => {
                  const isEditingRow = editingDay?.occurrenceIndex === s.occurrenceIndex;
                  if (!isEditingRow) {
                    return (
                      <tr key={s.occurrenceIndex}>
                        <td>{toAr(s.occurrenceIndex)}</td>
                        <td>{fmtDayLabel(toDateOnly(s.date))}</td>
                        <td>
                          <Badge tone="green">جزء {toAr(s.juz)}</Badge>
                        </td>
                        <td>
                          {surahName(rangeReversed ? s.surahEnd : s.surahStart)} :{" "}
                          {toAr(rangeReversed ? s.ayahEnd : s.ayahStart)}
                        </td>
                        <td>
                          {surahName(rangeReversed ? s.surahStart : s.surahEnd)} :{" "}
                          {toAr(rangeReversed ? s.ayahStart : s.ayahEnd)}
                        </td>
                        <td>
                          {rangeReversed ? (
                            <>
                              {pageLabel({ surahNumber: s.surahEnd, ayah: s.ayahEnd }, "end")}
                              {" - "}
                              {pageLabel({ surahNumber: s.surahStart, ayah: s.ayahStart }, "start")}
                            </>
                          ) : (
                            <>
                              {pageLabel({ surahNumber: s.surahStart, ayah: s.ayahStart }, "start")}
                              {" - "}
                              {pageLabel({ surahNumber: s.surahEnd, ayah: s.ayahEnd }, "end")}
                            </>
                          )}
                        </td>
                        <td>
                          {linkedPlan.scheduleIsPersisted && (
                            <button
                              className="topbar-btn btn-ghost"
                              style={{ padding: "4px 9px", fontSize: 11 }}
                              onClick={() => startEditDay(s)}
                            >
                              <i className="ti ti-pencil" />
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  }
                  return (
                    <tr key={s.occurrenceIndex} style={{ background: "var(--green-pale)" }}>
                      <td>{toAr(s.occurrenceIndex)}</td>
                      <td>{fmtDayLabel(toDateOnly(s.date))}</td>
                      <td>
                        <input
                          type="number"
                          min={1}
                          max={30}
                          className="form-input"
                          style={{ ...compactInputStyle, width: 52 }}
                          value={dayJuz}
                          onChange={(e) =>
                            setDayJuz(Math.max(1, Math.min(30, Number(e.target.value) || 1)))
                          }
                        />
                      </td>
                      <td style={{ minWidth: 170 }}>
                        <CompactSurahAyah value={dayRangeStart} onChange={setDayRangeStart} />
                      </td>
                      <td style={{ minWidth: 170 }}>
                        <CompactSurahAyah value={dayRangeEnd} onChange={setDayRangeEnd} />
                      </td>
                      <td>
                        <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
                          <input
                            type="number"
                            min={1}
                            max={604}
                            className="form-input"
                            style={{ ...compactInputStyle, width: 56 }}
                            value={dayPageStart}
                            onChange={(e) =>
                              setDayPageStart(
                                Math.max(1, Math.min(604, Number(e.target.value) || 1)),
                              )
                            }
                          />
                          <span style={{ color: "var(--text3)" }}>-</span>
                          <input
                            type="number"
                            min={1}
                            max={604}
                            className="form-input"
                            style={{ ...compactInputStyle, width: 56 }}
                            value={dayPageEnd}
                            onChange={(e) =>
                              setDayPageEnd(Math.max(1, Math.min(604, Number(e.target.value) || 1)))
                            }
                          />
                        </div>
                      </td>
                      <td>
                        <div style={{ display: "flex", gap: 6 }}>
                          <button
                            className="topbar-btn btn-primary"
                            style={{ padding: "6px 10px", fontSize: 11 }}
                            onClick={saveEditDay}
                            disabled={updateScheduleEntry.isPending}
                            title="حفظ"
                          >
                            {updateScheduleEntry.isPending ? (
                              <i
                                className="ti ti-loader-2"
                                style={{ animation: "spin 1s linear infinite" }}
                              />
                            ) : (
                              <i className="ti ti-check" />
                            )}
                          </button>
                          <button
                            className="topbar-btn btn-ghost"
                            style={{ padding: "6px 10px", fontSize: 11 }}
                            onClick={() => {
                              if (guardDiscardDayEdit()) setEditingDay(null);
                            }}
                            title="إلغاء"
                          >
                            <i className="ti ti-x" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <div className="tbl-pager">
            <Pagination
              page={schedTbl.page}
              pageSize={schedTbl.pageSize}
              total={schedTbl.total}
              onChange={schedTbl.setPage}
            />
          </div>

          {editingDay && dayError && (
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 8,
                color: "#ef4444",
                fontSize: 13,
                marginTop: 10,
                padding: "10px 14px",
                background: "#fef2f2",
                borderRadius: 10,
                border: "1px solid rgba(239,68,68,0.2)",
              }}
            >
              <i className="ti ti-alert-circle" style={{ flexShrink: 0 }} /> {dayError}
            </div>
          )}
        </div>
      )}
    </>
  );
}
