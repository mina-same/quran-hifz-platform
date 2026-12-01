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
import { PlanScheduleTable } from "./PlanScheduleTable";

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

          <PlanScheduleTable
            linkedPlan={linkedPlan}
            openPlan={openPlan}
            rangeReversed={rangeReversed}
            openPlanSection={openPlanSection}
            generateSchedule={generateSchedule}
            updateScheduleEntry={updateScheduleEntry}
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
