import { useState } from "react";
import { usePortal } from "../../../context/PortalContext";
import { useTopbar } from "../../../context/useTopbar";
import { STUDENT_PROFILE_ID_KEY } from "../../../api/students";
import {
  NdButton,
  NdEmpty,
  NdLoader,
  NdSegmented,
  NdStatsRow,
  type NdStat,
} from "@/redesign/components";
import { toAr } from "@/lib/format";
import { useStudentProfileData } from "./useStudentProfileData";
import { ProfileHeader } from "./ProfileHeader";
import { OverviewTab } from "./OverviewTab";
import { HifzTab } from "./HifzTab";
import { AttendanceTab } from "./AttendanceTab";
import { EvaluationsTab } from "./EvaluationsTab";
import { HomeworkTab } from "./HomeworkTab";
import { TransfersTab } from "./TransfersTab";
import { num } from "./profileStats";

const TABS = [
  { value: "overview", label: "نظرة عامة", icon: "ti-layout-dashboard" },
  { value: "hifz", label: "الحفظ", icon: "ti-book-2" },
  { value: "attendance", label: "الحضور", icon: "ti-calendar-check" },
  { value: "evaluations", label: "التقييمات", icon: "ti-clipboard-list" },
  { value: "homework", label: "الواجبات", icon: "ti-checklist" },
];
/** «سجل المسارات» is served to staff only (admin / supervisor / teacher). */
const TRANSFERS_TAB = { value: "transfers", label: "سجل المسارات", icon: "ti-arrows-exchange" };
const STAFF = ["admin", "supervisor", "teacher"];

function readProfileId(): string | null {
  if (typeof window === "undefined") return null;
  try {
    return sessionStorage.getItem(STUDENT_PROFILE_ID_KEY);
  } catch {
    return null;
  }
}

export function StudentProfile() {
  const { user, showPage, readOnly } = usePortal();
  const [id] = useState(readProfileId);
  const [tab, setTab] = useState("overview");
  const d = useStudentProfileData(id);

  useTopbar("ti-user", d.student?.name ?? "ملف الطالب");

  const back = (
    <NdButton
      variant="outline"
      icon="ti-arrow-right"
      className="h-11"
      onClick={() => showPage("students")}
    >
      العودة إلى الطلاب
    </NdButton>
  );

  if (!id)
    return (
      <NdEmpty icon="ti-user-question" action={back}>
        لم يتم اختيار طالب
      </NdEmpty>
    );
  if (d.isLoading)
    return (
      <div className="grid place-items-center py-16">
        <NdLoader />
      </div>
    );
  if (d.isError || !d.student) {
    return (
      <NdEmpty icon="ti-user-off" action={back}>
        تعذّر العثور على الطالب أو لا تملك صلاحية عرضه
      </NdEmpty>
    );
  }

  const { student, stats, juzRows } = d;
  const done = juzRows.filter((r) => r.status === "مكتمل").length;
  const inProgress = juzRows.filter((r) => r.status === "قيد الحفظ").length;
  const masjid =
    d.track?.masjid && typeof d.track.masjid === "object" ? d.track.masjid.name : undefined;

  const kpis: NdStat[] = [
    {
      num: toAr(done),
      label: "أجزاء محفوظة",
      icon: "ti-book",
      trend: inProgress ? { text: `${toAr(inProgress)} قيد الحفظ`, up: true } : undefined,
    },
    {
      num: stats.attendancePct === null ? "—" : `${toAr(stats.attendancePct)}٪`,
      label: "نسبة الحضور",
      icon: "ti-calendar-check",
      variant: "success",
    },
    {
      num: stats.avg10 === null ? "—" : `${num(stats.avg10)}/١٠`,
      label: "متوسط الدرجة",
      icon: "ti-star",
      variant: "gold",
    },
    {
      num: num(d.pointsNow),
      label: "النقاط",
      icon: "ti-trophy",
      variant: "info",
      // After a move «من جديد», old points no longer count — show the lifetime total too.
      trend: d.pointsNow !== stats.points ? { text: `${num(stats.points)} منذ البداية`, up: true } : undefined,
    },
  ];
  if (d.rank) {
    kpis.push({
      num: `${toAr(d.rank.rank)}/${toAr(d.rank.of)}`,
      label: "الترتيب في الحلقة",
      icon: "ti-medal",
      variant: "gold",
    });
  }

  return (
    <div className="mx-auto w-full max-w-6xl min-w-0">
      <ProfileHeader
        student={student}
        trackTitle={d.track?.title}
        masjidName={masjid}
        teacherNames={d.teacherNames}
        parentName={d.parent?.name}
        // Editing lives in AdminStudents' modal — link back there, admin only.
        onEdit={user?.role === "admin" && !readOnly ? () => showPage("students") : undefined}
      />
      <div className="mb-4">
        <NdStatsRow items={kpis} />
      </div>
      <div className="mb-4 max-w-full overflow-x-auto">
        <NdSegmented options={STAFF.includes(user?.role ?? "") ? [...TABS, TRANSFERS_TAB] : TABS} value={tab} onChange={setTab} />
      </div>
      {d.evalsLoading && ["overview", "attendance", "evaluations"].includes(tab) ? (
        <div className="grid place-items-center py-10">
          <NdLoader />
        </div>
      ) : null}
      {!d.evalsLoading && tab === "overview" && (
        <OverviewTab juzRows={juzRows} evaluations={d.evaluations} />
      )}
      {tab === "hifz" && (
        <HifzTab
          plans={d.plans}
          studentId={student._id}
          studentName={student.name}
          readOnly={readOnly}
        />
      )}
      {!d.evalsLoading && tab === "attendance" && <AttendanceTab evaluations={d.evaluations} />}
      {!d.evalsLoading && tab === "evaluations" && <EvaluationsTab evaluations={d.evaluations} />}
      {tab === "homework" && <HomeworkTab studentId={student._id} />}
      {tab === "transfers" && <TransfersTab studentId={student._id} />}
    </div>
  );
}
