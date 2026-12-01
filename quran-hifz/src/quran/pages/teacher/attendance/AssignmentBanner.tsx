import { Badge } from "../../../components/common/Badge";
import { type ScheduleEntry, type PlanType } from "../../../api/quran-plans";
import { toAr } from "../../../../lib/format";
import { surahName } from "./helpers";
import { type TeacherAttendanceData } from "./useTeacherAttendanceData";

export function AssignmentBanner({
  s,
  assignment,
  assignments,
  reversedForStudent,
}: {
  s: TeacherAttendanceData["students"][number];
  assignment: ScheduleEntry & { type: PlanType };
  assignments: (ScheduleEntry & { type: PlanType })[];
  reversedForStudent: TeacherAttendanceData["reversedForStudent"];
}) {
  // Swap the displayed endpoints for a reverse plan so the
  // banner reads in the plan's own direction (back→front).
  const reversed = reversedForStudent(s._id, assignment.type);
  const from = reversed
    ? {
        surah: assignment.surahEnd,
        ayah: assignment.ayahEnd,
        page: assignment.pageEnd,
      }
    : {
        surah: assignment.surahStart,
        ayah: assignment.ayahStart,
        page: assignment.pageStart,
      };
  const to = reversed
    ? {
        surah: assignment.surahStart,
        ayah: assignment.ayahStart,
        page: assignment.pageStart,
      }
    : {
        surah: assignment.surahEnd,
        ayah: assignment.ayahEnd,
        page: assignment.pageEnd,
      };
  return (
    <div key={assignment.type} className="assignment-banner" style={{ marginBottom: 10 }}>
      <div className="assignment-icon">
        <i className="ti ti-book-2" />
      </div>
      <div className="assignment-body">
        <div className="assignment-label">
          <i className="ti ti-clipboard-text" /> الورد المقرر
          {assignments.length > 1 && (
            <span style={{ marginRight: 6 }}>
              <Badge tone={assignment.type === "حفظ" ? "green" : "gold"}>{assignment.type}</Badge>
            </span>
          )}
          {reversed && <span style={{ fontWeight: 400, color: "var(--text3)" }}> · بالعكس</span>}
        </div>
        <div className="assignment-range">
          <span>
            {surahName(from.surah)} : {toAr(from.ayah)}
          </span>
          <i className="ti ti-arrow-left assignment-arrow" />
          <span>
            {surahName(to.surah)} : {toAr(to.ayah)}
          </span>
        </div>
      </div>
      <div className="assignment-meta">
        <span className="assignment-pill">
          <i className="ti ti-file-text" />
          {from.page !== to.page
            ? `من صفحة ${toAr(from.page)} إلى صفحة ${toAr(to.page)}`
            : `صفحة ${toAr(from.page)}`}
        </span>
        <span className="assignment-pill">
          <i className="ti ti-bookmark" />
          الجزء {toAr(assignment.juz)}
        </span>
      </div>
    </div>
  );
}
