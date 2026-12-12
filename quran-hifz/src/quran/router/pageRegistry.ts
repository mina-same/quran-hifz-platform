import type { ComponentType } from "react";
import type { PortalKey } from "../config/portals";

import { AdminDashboard }     from "../pages/admin/AdminDashboard";
import { AdminStudents }      from "../pages/admin/AdminStudents";
import { AdminRegister }      from "../pages/admin/AdminRegister";
import { AdminTeachers }      from "../pages/admin/AdminTeachers";
import { AdminMasajid }       from "../pages/admin/AdminMasajid";
import { AdminKpis }          from "../pages/admin/AdminKpis";
import { AdminReports }       from "../pages/admin/AdminReports";
import { AdminTracks }        from "../pages/admin/AdminTracks";
import { AdminTrackForm }     from "../pages/admin/AdminTrackForm";
import { AdminParents }       from "../pages/admin/AdminParents";
import { AdminSupervisors }   from "../pages/admin/AdminSupervisors";
import { AdminDrafts }        from "../pages/admin/AdminDrafts";
import { AdminDailyReports }  from "../pages/admin/AdminDailyReports";
import { AdminGradeChanges } from "../pages/admin/AdminGradeChanges";

import { TeacherDashboard }      from "../pages/teacher/TeacherDashboard";
import { TeacherStudents }       from "../pages/teacher/TeacherStudents";
import { TeacherAttendance }     from "../pages/teacher/TeacherAttendance";
import { TeacherHomework }       from "../pages/teacher/TeacherHomework";
import { TeacherPlans }          from "../pages/teacher/TeacherPlans";
import { TeacherPlanForm }       from "../pages/teacher/TeacherPlanForm";
import { TeacherPlanDetail }     from "../pages/teacher/TeacherPlanDetail";
import { TeacherReports }        from "../pages/teacher/TeacherReports";
import { TeacherRecordLesson }   from "../pages/teacher/TeacherRecordLesson";
import { TeacherGroupHomework }  from "../pages/teacher/TeacherGroupHomework";
import { TeacherTracks }         from "../pages/teacher/TeacherTracks";
import { TeacherTrackDetail }    from "../pages/teacher/TeacherTrackDetail";
import { TeacherDailyReport }    from "../pages/teacher/TeacherDailyReport";

import { StudentDashboard }      from "../pages/student/StudentDashboard";
import { StudentHifz }           from "../pages/student/StudentHifz";
import { StudentHomework }       from "../pages/student/StudentHomework";
import { StudentAttendance }     from "../pages/student/StudentAttendance";
import { StudentSchedule }       from "../pages/student/StudentSchedule";
import { StudentMessages, MessagesInbox } from "../pages/student/StudentMessages";
import { StudentPoints }         from "../pages/student/StudentPoints";
import { StudentLeaderboard } from "../pages/student/StudentLeaderboard";
import { StudentStore }          from "../pages/student/StudentStore";
import { StudentTracks }         from "../pages/student/StudentTracks";

import { AccountSettings }    from "../pages/common/AccountSettings";
import { StudentProfile } from "../pages/common/student-profile/StudentProfile";

import { ParentDashboard }    from "../pages/parent/ParentDashboard";
import { ParentTimeline }     from "../pages/parent/ParentTimeline";
import { ParentRecordings }   from "../pages/parent/ParentRecordings";
import { ParentAttendance }   from "../pages/parent/ParentAttendance";
import { ConversationsPage }  from "../pages/common/ConversationsPage";
import { ParentHomeworkView } from "../pages/parent/ParentHomeworkView";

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
    trackform:   AdminTrackForm,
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
