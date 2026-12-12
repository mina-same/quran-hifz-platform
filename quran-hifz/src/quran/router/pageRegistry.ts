import { lazy, type ComponentType } from "react";
import type { PortalKey } from "../config/portals";

// Every page is code-split: its JS downloads only when the page is first
// opened, instead of every portal's pages shipping in one bundle.
// PageOutlet wraps the page in <Suspense>.

const AdminDashboard = lazy(() => import("../pages/admin/AdminDashboard").then((m) => ({ default: m.AdminDashboard })));
const AdminStudents = lazy(() => import("../pages/admin/AdminStudents").then((m) => ({ default: m.AdminStudents })));
const AdminRegister = lazy(() => import("../pages/admin/AdminRegister").then((m) => ({ default: m.AdminRegister })));
const AdminTeachers = lazy(() => import("../pages/admin/AdminTeachers").then((m) => ({ default: m.AdminTeachers })));
const AdminMasajid = lazy(() => import("../pages/admin/AdminMasajid").then((m) => ({ default: m.AdminMasajid })));
const AdminKpis = lazy(() => import("../pages/admin/AdminKpis").then((m) => ({ default: m.AdminKpis })));
const AdminReports = lazy(() => import("../pages/admin/AdminReports").then((m) => ({ default: m.AdminReports })));
const AdminTracks = lazy(() => import("../pages/admin/AdminTracks").then((m) => ({ default: m.AdminTracks })));
const AdminParents = lazy(() => import("../pages/admin/AdminParents").then((m) => ({ default: m.AdminParents })));
const AdminSupervisors = lazy(() => import("../pages/admin/AdminSupervisors").then((m) => ({ default: m.AdminSupervisors })));
const AdminDrafts = lazy(() => import("../pages/admin/AdminDrafts").then((m) => ({ default: m.AdminDrafts })));
const AdminDailyReports = lazy(() => import("../pages/admin/AdminDailyReports").then((m) => ({ default: m.AdminDailyReports })));
const AdminGradeChanges = lazy(() => import("../pages/admin/AdminGradeChanges").then((m) => ({ default: m.AdminGradeChanges })));

const TeacherDashboard = lazy(() => import("../pages/teacher/TeacherDashboard").then((m) => ({ default: m.TeacherDashboard })));
const TeacherStudents = lazy(() => import("../pages/teacher/TeacherStudents").then((m) => ({ default: m.TeacherStudents })));
const TeacherAttendance = lazy(() => import("../pages/teacher/TeacherAttendance").then((m) => ({ default: m.TeacherAttendance })));
const TeacherHomework = lazy(() => import("../pages/teacher/TeacherHomework").then((m) => ({ default: m.TeacherHomework })));
const TeacherPlans = lazy(() => import("../pages/teacher/TeacherPlans").then((m) => ({ default: m.TeacherPlans })));
const TeacherPlanForm = lazy(() => import("../pages/teacher/TeacherPlanForm").then((m) => ({ default: m.TeacherPlanForm })));
const TeacherPlanDetail = lazy(() => import("../pages/teacher/TeacherPlanDetail").then((m) => ({ default: m.TeacherPlanDetail })));
const TeacherReports = lazy(() => import("../pages/teacher/TeacherReports").then((m) => ({ default: m.TeacherReports })));
const TeacherRecordLesson = lazy(() => import("../pages/teacher/TeacherRecordLesson").then((m) => ({ default: m.TeacherRecordLesson })));
const TeacherGroupHomework = lazy(() => import("../pages/teacher/TeacherGroupHomework").then((m) => ({ default: m.TeacherGroupHomework })));
const TeacherTracks = lazy(() => import("../pages/teacher/TeacherTracks").then((m) => ({ default: m.TeacherTracks })));
const TeacherTrackDetail = lazy(() => import("../pages/teacher/TeacherTrackDetail").then((m) => ({ default: m.TeacherTrackDetail })));
const TeacherDailyReport = lazy(() => import("../pages/teacher/TeacherDailyReport").then((m) => ({ default: m.TeacherDailyReport })));

const StudentDashboard = lazy(() => import("../pages/student/StudentDashboard").then((m) => ({ default: m.StudentDashboard })));
const StudentHifz = lazy(() => import("../pages/student/StudentHifz").then((m) => ({ default: m.StudentHifz })));
const StudentHomework = lazy(() => import("../pages/student/StudentHomework").then((m) => ({ default: m.StudentHomework })));
const StudentAttendance = lazy(() => import("../pages/student/StudentAttendance").then((m) => ({ default: m.StudentAttendance })));
const StudentSchedule = lazy(() => import("../pages/student/StudentSchedule").then((m) => ({ default: m.StudentSchedule })));
const StudentMessages = lazy(() => import("../pages/student/StudentMessages").then((m) => ({ default: m.StudentMessages })));
const MessagesInbox = lazy(() => import("../pages/student/StudentMessages").then((m) => ({ default: m.MessagesInbox })));
const StudentPoints = lazy(() => import("../pages/student/StudentPoints").then((m) => ({ default: m.StudentPoints })));
const StudentLeaderboard = lazy(() => import("../pages/student/StudentLeaderboard").then((m) => ({ default: m.StudentLeaderboard })));
const StudentStore = lazy(() => import("../pages/student/StudentStore").then((m) => ({ default: m.StudentStore })));
const StudentTracks = lazy(() => import("../pages/student/StudentTracks").then((m) => ({ default: m.StudentTracks })));

const AccountSettings = lazy(() => import("../pages/common/AccountSettings").then((m) => ({ default: m.AccountSettings })));
const StudentProfile = lazy(() => import("../pages/common/student-profile/StudentProfile").then((m) => ({ default: m.StudentProfile })));

const ParentDashboard = lazy(() => import("../pages/parent/ParentDashboard").then((m) => ({ default: m.ParentDashboard })));
const ParentTimeline = lazy(() => import("../pages/parent/ParentTimeline").then((m) => ({ default: m.ParentTimeline })));
const ParentRecordings = lazy(() => import("../pages/parent/ParentRecordings").then((m) => ({ default: m.ParentRecordings })));
const ParentAttendance = lazy(() => import("../pages/parent/ParentAttendance").then((m) => ({ default: m.ParentAttendance })));
const ConversationsPage = lazy(() => import("../pages/common/ConversationsPage").then((m) => ({ default: m.ConversationsPage })));
const ParentHomeworkView = lazy(() => import("../pages/parent/ParentHomeworkView").then((m) => ({ default: m.ParentHomeworkView })));

export const PAGE_REGISTRY: Record<PortalKey, Record<string, ComponentType>> = {
  admin: {
    dashboard:   AdminDashboard,
    students:    AdminStudents,
    register:    AdminRegister,
    teachers:    AdminTeachers,
    masajid:     AdminMasajid,
    kpis:        AdminKpis,
    reports:     AdminReports,
    tracks:      AdminTracks,
    parents:     AdminParents,
    supervisors: AdminSupervisors,
    dailyreports: AdminDailyReports,
    gradechanges: AdminGradeChanges,
    drafts:      AdminDrafts,
    // Admin reuses the teacher's track detail (and the pages it navigates to).
    trackdetail: TeacherTrackDetail,
    planform:    TeacherPlanForm,
    attendance:  TeacherAttendance,
    messages:    MessagesInbox,
    studentprofile: StudentProfile,
  },
  teacher: {
    dashboard:     TeacherDashboard,
    tracks:        TeacherTracks,
    students:      TeacherStudents,
    attendance:    TeacherAttendance,
    dailyreport:   TeacherDailyReport,
    homework:      TeacherHomework,
    plans:         TeacherPlans,
    planform:      TeacherPlanForm,
    plandetail:    TeacherPlanDetail,
    reports:       TeacherReports,
    recordlesson:  TeacherRecordLesson,
    grouphomework: TeacherGroupHomework,
    trackdetail:   TeacherTrackDetail,
    account:       AccountSettings,
    messages:      ConversationsPage,
    studentprofile: StudentProfile,
  },
  student: {
    dashboard: StudentDashboard,
    myhifz:    StudentHifz,
    homework:  StudentHomework,
    attendance: StudentAttendance,
    schedule:  StudentSchedule,
    messages:  StudentMessages,
    points:    StudentPoints,
    leaderboard: StudentLeaderboard,
    store:     StudentStore,
    tracks:    StudentTracks,
    account:   AccountSettings,
  },
  supervisor: {
    dashboard: AdminDashboard,
    students:  AdminStudents,
    teachers:  AdminTeachers,
    parents:   AdminParents,
    masajid:   AdminMasajid,
    kpis:      AdminKpis,
    reports:   AdminReports,
    dailyreports: AdminDailyReports,
    gradechanges: AdminGradeChanges,
    tracks:    AdminTracks,
    // Reused for viewing a track's detail if a supervisor drills in from AdminTracks.
    trackdetail: TeacherTrackDetail,
    messages:  MessagesInbox,
    account:   AccountSettings,
    studentprofile: StudentProfile,
  },
  parent: {
    dashboard:    ParentDashboard,
    timeline:     ParentTimeline,
    recordings:   ParentRecordings,
    attendance:   ParentAttendance,
    messages:     ConversationsPage,
    homework_view: ParentHomeworkView,
  },
};
