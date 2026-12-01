import { type Dispatch, type SetStateAction } from "react";
import { Card } from "../../../components/common/Card";
import { Badge } from "../../../components/common/Badge";
import { OpenWardLog } from "../../../components/common/OpenWardLog";
import { Pagination } from "../../../components/common/Pagination";
import { SortTh, TableToolbar, TableFilter } from "../../../components/common/TableTools";
import { type useTableControls } from "../../../lib/useTableControls";
import { type Track } from "../../../api/tracks";
import {
  type useGenerateSchedule,
  type useUpdateScheduleEntry,
  type QuranPlan,
  type RangePoint,
  type ScheduleEntry,
  type PlanType,
  segmentReversed,
  isSlice,
} from "../../../api/quran-plans";
import { orientSlice } from "../../../lib/quranRange";
import { toAr } from "../../../../lib/format";
import { pageLabel, compactInputStyle, surahName, toDateOnly, fmtDayLabel } from "./helpers";
import { CompactSurahAyah } from "./CompactSurahAyah";
import { LinkPlanPanel } from "./LinkPlanPanel";

/* ─── "plan" tab of TeacherTrackDetail (presentational) ─── */
export function PlanTab({
  track,
  teacherId,
  isAdmin,
  linkedPlan,
  openPlan,
  rangeReversed,
  openPlanSection,
  setOpenPlanSection,
  togglePlanSection,
  createNewPlan,
  editLinkedPlan,
  generateSchedule,
  updateScheduleEntry,
  handleScheduleToggle,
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
  track: Track;
  teacherId: string | undefined;
  isAdmin: boolean;
  linkedPlan: QuranPlan | undefined;
  openPlan: boolean;
  rangeReversed: boolean;
  openPlanSection: "link" | "schedule" | null;
  setOpenPlanSection: Dispatch<SetStateAction<"link" | "schedule" | null>>;
  togglePlanSection: (section: "link" | "schedule") => void;
  createNewPlan: () => void;
  editLinkedPlan: () => void;
  generateSchedule: ReturnType<typeof useGenerateSchedule>;
  updateScheduleEntry: ReturnType<typeof useUpdateScheduleEntry>;
  handleScheduleToggle: () => void;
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
    <Card
      icon="ti-target"
      title="الخطة القرآنية"
      headerExtra={
        linkedPlan?.progress ? (
          <Badge tone="green">{linkedPlan.progress.percent}%</Badge>
        ) : undefined
      }
    >
      {linkedPlan ? (
        <div>
          <div style={{ fontSize: 14, fontWeight: 700, color: "var(--text)", marginBottom: 8 }}>
            {linkedPlan.name}
          </div>
          {linkedPlan.progress && (
            <div style={{ margin: "6px 0 12px" }}>
              <div className="progress-bar">
                <div
                  className="progress-fill"
                  style={{ width: `${linkedPlan.progress.percent}%` }}
                />
              </div>
              <div style={{ fontSize: 11, color: "var(--text3)", marginTop: 4 }}>
                {linkedPlan.juzProgress
                  ? `${linkedPlan.juzProgress.completed} / ${linkedPlan.juzProgress.total} جزء`
                  : ""}
                {" · "}
                {linkedPlan.progress.completed} / {linkedPlan.progress.total} يوم
              </div>
            </div>
          )}
          <div
            style={{
              borderRadius: 10,
              padding: "10px 12px",
              background:
                linkedPlan.todayAssignments.length > 0 ? "var(--green-pale)" : "var(--cream)",
              marginBottom: 14,
            }}
          >
            <div
              style={{
                fontSize: 11,
                fontWeight: 700,
                color: linkedPlan.todayAssignments.length > 0 ? "var(--green)" : "var(--text3)",
                marginBottom: linkedPlan.todayAssignments.length > 0 ? 4 : 0,
              }}
            >
              <i className="ti ti-calendar-star" style={{ marginLeft: 4 }} />
              الجزء المطلوب اليوم
            </div>
            {linkedPlan.todayAssignments.length > 0 ? (
              linkedPlan.todayAssignments.map((entry, idx) => {
                if (!isSlice(entry)) {
                  return (
                    <div
                      key={idx}
                      style={{
                        fontSize: 12,
                        color: "var(--text)",
                        fontWeight: 600,
                        marginTop: idx > 0 ? 4 : 0,
                      }}
                    >
                      {linkedPlan.todayAssignments.length > 1 && (
                        <span style={{ fontWeight: 400, color: "var(--text2)" }}>
                          {entry.type} ·{" "}
                        </span>
                      )}
                      ورد حر — يُسجَّل في الحلقة
                    </div>
                  );
                }
                const a = orientSlice(entry, segmentReversed(linkedPlan, entry.type));
                return (
                  <div
                    key={idx}
                    style={{
                      fontSize: 12,
                      color: "var(--text)",
                      fontWeight: 600,
                      marginTop: idx > 0 ? 4 : 0,
                    }}
                  >
                    {linkedPlan.todayAssignments.length > 1 && (
                      <span style={{ fontWeight: 400, color: "var(--text2)" }}>
                        {entry.type} ·{" "}
                      </span>
                    )}
                    {surahName(a.surahStart)} : {a.ayahStart}
                    {" — "}
                    {surahName(a.surahEnd)} : {a.ayahEnd} (صفحة {a.pageStart}
                    {a.pageEnd !== a.pageStart ? ` - ${a.pageEnd}` : ""})
                  </div>
                );
              })
            ) : (
              <div style={{ fontSize: 11, color: "var(--text3)" }}>لا يوجد جزء مخصص لليوم</div>
            )}
          </div>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            {isAdmin && (
              <>
                <button className="topbar-btn btn-primary" onClick={editLinkedPlan}>
                  <i className="ti ti-pencil" /> تعديل الخطة
                </button>
                <button className="topbar-btn btn-ghost" onClick={() => togglePlanSection("link")}>
                  <i className={`ti ${openPlanSection === "link" ? "ti-x" : "ti-refresh"}`} />{" "}
                  {openPlanSection === "link" ? "إلغاء" : "ربط خطة أخرى"}
                </button>
              </>
            )}
            {!openPlan && linkedPlan.schedule.length > 0 && (
              <button className="topbar-btn btn-ghost" onClick={handleScheduleToggle}>
                <i
                  className={`ti ${openPlanSection === "schedule" ? "ti-chevron-up" : "ti-calendar-stats"}`}
                />{" "}
                {openPlanSection === "schedule"
                  ? "إخفاء توزيع الأيام"
                  : "عرض توزيع الأيام والصفحات"}
              </button>
            )}
          </div>

          {openPlan && (
            <div style={{ marginTop: 14 }}>
              <div
                style={{
                  fontSize: 12,
                  fontWeight: 700,
                  color: "var(--text2)",
                  marginBottom: 8,
                }}
              >
                <i className="ti ti-notebook" style={{ marginLeft: 4 }} />
                سجل الورد
              </div>
              <OpenWardLog planId={linkedPlan._id} />
            </div>
          )}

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
                                  {pageLabel(
                                    { surahNumber: s.surahStart, ayah: s.ayahStart },
                                    "start",
                                  )}
                                </>
                              ) : (
                                <>
                                  {pageLabel(
                                    { surahNumber: s.surahStart, ayah: s.ayahStart },
                                    "start",
                                  )}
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
                                  setDayPageEnd(
                                    Math.max(1, Math.min(604, Number(e.target.value) || 1)),
                                  )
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
        </div>
      ) : (
        <div style={{ textAlign: "center", padding: "28px 0" }}>
          <div
            style={{
              width: 56,
              height: 56,
              borderRadius: 14,
              background: "var(--cream)",
              color: "var(--text3)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: 24,
              margin: "0 auto 14px",
            }}
          >
            <i className="ti ti-target-off" />
          </div>
          <p style={{ margin: "0 0 4px", fontSize: 13, fontWeight: 700, color: "var(--text)" }}>
            لا توجد خطة حفظ مرتبطة بهذا المسار بعد
          </p>
          <p style={{ margin: "0 0 16px", fontSize: 12, color: "var(--text3)" }}>
            اربط خطة موجودة أو أنشئ خطة جديدة لتفعيل التقويم والتقييم
          </p>
          <button className="topbar-btn btn-primary" onClick={() => togglePlanSection("link")}>
            <i className={`ti ${openPlanSection === "link" ? "ti-x" : "ti-plus"}`} />{" "}
            {openPlanSection === "link" ? "إلغاء" : "ربط خطة"}
          </button>
        </div>
      )}

      {openPlanSection === "link" && (
        <LinkPlanPanel
          track={track}
          teacherId={teacherId}
          onLinked={() => setOpenPlanSection(null)}
          onCreateNew={() => {
            setOpenPlanSection(null);
            createNewPlan();
          }}
        />
      )}
    </Card>
  );
}
