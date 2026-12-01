import { useTopbar } from "../../../context/useTopbar";
import { PLAN_FORM_HANDOFF_KEY } from "../../../api/quran-plans";
import { ATTENDANCE_PREFILL_TRACK_KEY } from "../../../api/attendance";
import { useTrackDetailState } from "./useTrackDetailState";
import { createSessionHelpers } from "./sessionHelpers";
import { createSaveStudent } from "./saveStudent";

/* ─── TeacherTrackDetail data hook: state + handlers + topbar ─── */
export function useTrackDetailData() {
  const s = useTrackDetailState();
  const { showPage, trackId, track, setPlanPanelStudentId, linkedPlan, guardDiscardDayEdit } = s;
  const helpers = createSessionHelpers(s);
  const saveStudent = createSaveStudent({ ...s, ...helpers });

  function togglePlanPanel(studentId: string) {
    setPlanPanelStudentId((cur) => (cur === studentId ? null : studentId));
  }

  function takeAttendance() {
    if (!track) return;
    sessionStorage.setItem(ATTENDANCE_PREFILL_TRACK_KEY, track._id);
    showPage("attendance");
  }
  function createNewPlan() {
    if (!track) return;
    sessionStorage.setItem(
      PLAN_FORM_HANDOFF_KEY,
      JSON.stringify({ mode: "create", trackId: track._id }),
    );
    showPage("planform");
  }
  // A track's students are always exactly its own roster now (single-track-
  // per-student), so there's no per-student ambiguity to resolve — the
  // handoff is identical to createNewPlan's.
  function editLinkedPlan() {
    if (!linkedPlan) return;
    sessionStorage.setItem(
      PLAN_FORM_HANDOFF_KEY,
      JSON.stringify({ mode: "edit", plan: linkedPlan }),
    );
    showPage("planform");
  }
  function createPlanForStudent(_studentId: string) {
    if (!track) return;
    sessionStorage.setItem(
      PLAN_FORM_HANDOFF_KEY,
      JSON.stringify({ mode: "create", trackId: track._id }),
    );
    showPage("planform");
  }

  useTopbar(
    "ti-calendar-event",
    track?.title ?? "تفاصيل المسار",
    <div style={{ display: "flex", gap: 8 }}>
      <button
        className="topbar-btn btn-ghost"
        onClick={() => {
          if (guardDiscardDayEdit()) showPage("tracks");
        }}
      >
        <i className="ti ti-arrow-right" /> المسارات
      </button>
      {track && (
        <button
          className="topbar-btn btn-primary"
          onClick={() => {
            if (guardDiscardDayEdit()) takeAttendance();
          }}
        >
          <i className="ti ti-calendar-check" /> تسجيل الحضور
        </button>
      )}
    </div>,
  );

  return {
    ...s,
    ...helpers,
    saveStudent,
    togglePlanPanel,
    takeAttendance,
    createNewPlan,
    editLinkedPlan,
    createPlanForStudent,
  };
}

export type TrackDetailData = ReturnType<typeof useTrackDetailData>;
