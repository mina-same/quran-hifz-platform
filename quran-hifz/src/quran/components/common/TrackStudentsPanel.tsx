import { useState } from "react";
import { toast } from "sonner";
import { useAssignStudent, type Track } from "../../api/tracks";
import { useStudents } from "../../api/students";
import { NdAvatar, NdEmpty } from "@/redesign/components";

/** Track roster management — transfer-only, since a student's track is
 * exclusive: shows who's currently on the track (a live query, not a stored
 * array) and offers "نقل طالب" (moves a student's `track` field here), never
 * "add" alongside an existing track. Self-contained (fetches its own students
 * list and owns its own picker/search state) so it can be embedded both in
 * the quick roster modal and the full track form page. `canTransfer={false}`
 * makes it a read-only roster (the teacher's halqa page). */
export function TrackStudentsPanel({ track, canTransfer = true }: { track: Track; canTransfer?: boolean }) {
  const { data: allStudents = [] } = useStudents();
  const assignStudent = useAssignStudent();
  const [addStudentId, setAddStudentId] = useState("");
  const [studentsSearch, setStudentsSearch] = useState("");
  const [transferQuery, setTransferQuery] = useState("");

  const enrolledStudents = allStudents.filter((s) => {
    const tId = typeof s.track === "object" ? s.track._id : s.track;
    return tId === track._id;
  });
  const enrolledCnt = enrolledStudents.length;
  const capPct = Math.min(100, Math.round((enrolledCnt / track.maxStudents) * 100));
  const barClr = capPct >= 90 ? "var(--nd-danger)" : capPct >= 70 ? "var(--nd-warning)" : "var(--green)";
  const isFull = enrolledCnt >= track.maxStudents;
  // Students in other halqas, searchable by name or by their current halqa.
  const available = allStudents.filter((s) => {
    const tId = typeof s.track === "object" ? s.track._id : s.track;
    const from = typeof s.track === "object" ? s.track.title : "";
    const q = transferQuery.trim();
    return tId !== track._id && (!q || s.name.includes(q) || from.includes(q));
  });

  return (
    <>
      <div style={{ background: "var(--cream)", borderRadius: 12, padding: "12px 14px", marginBottom: 16 }}>
        <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 8 }}>
          <span style={{ fontSize: 12, color: "var(--text2)", fontWeight: 600 }}>
            <i className="ti ti-user-check" style={{ marginLeft: 4 }} />طاقة المسار
          </span>
          <span style={{ fontSize: 12, fontWeight: 700, color: barClr }}>{enrolledCnt} / {track.maxStudents}</span>
        </div>
        <div style={{ height: 8, background: "var(--border)", borderRadius: 99, overflow: "hidden" }}>
          <div style={{ height: "100%", width: `${capPct}%`, background: barClr, borderRadius: 99, transition: "width .4s" }} />
        </div>
        {isFull && <p className="mt-2 mb-0 text-[11px] font-semibold text-danger"><i className="ti ti-alert-circle" style={{ marginLeft: 4 }} />وصل المسار للحد الأقصى</p>}
      </div>

      {canTransfer && !isFull && (
        <div style={{ border: "1.5px dashed var(--border2)", borderRadius: 10, padding: 14, marginBottom: 16 }}>
          <p style={{ margin: "0 0 10px", fontSize: 12, fontWeight: 700, color: "var(--text2)" }}>
            <i className="ti ti-user-plus" style={{ marginLeft: 5, color: "var(--green)" }} />نقل طالب إلى هذا المسار
          </p>
          <input
            className="form-input"
            style={{ fontSize: 13 }}
            placeholder="ابحث باسم الطالب أو حلقته الحالية…"
            value={transferQuery}
            onChange={(e) => setTransferQuery(e.target.value)}
            aria-label="بحث عن طالب لنقله"
          />
          <div className="link-pick" role="listbox" aria-label="الطلاب" style={{ marginBottom: 10 }}>
            {available.length === 0 ? (
              <p className="link-pick-empty">لا يوجد طالب بهذا الاسم</p>
            ) : (
              available.slice(0, 50).map((s) => (
                <button
                  key={s._id}
                  type="button"
                  role="option"
                  aria-selected={addStudentId === s._id}
                  className={`link-pick-row ${addStudentId === s._id ? "on" : ""}`}
                  onClick={() => setAddStudentId(s._id)}
                >
                  <b>{s.name}</b>
                  {typeof s.track === "object" && s.track.title && <span>حالياً في: {s.track.title}</span>}
                </button>
              ))
            )}
          </div>
          <div style={{ display: "flex", justifyContent: "flex-end" }}>
            <button
              className="topbar-btn btn-primary"
              style={{ padding: "8px 18px", whiteSpace: "nowrap", fontSize: 13 }}
              disabled={!addStudentId || assignStudent.isPending}
              onClick={async () => {
                if (!addStudentId) return;
                try {
                  await assignStudent.mutateAsync({ id: track._id, studentId: addStudentId });
                  setAddStudentId("");
                  setTransferQuery("");
                } catch (e) {
                  toast.error((e as Error).message);
                }
              }}
            >
              {assignStudent.isPending
                ? <i className="ti ti-loader-2" style={{ animation: "spin 1s linear infinite" }} />
                : <><i className="ti ti-plus" /> نقل</>}
            </button>
          </div>
        </div>
      )}

      <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
        <span style={{ fontSize: 12, fontWeight: 700, color: "var(--text2)" }}>الطلاب المسجّلون</span>
        {enrolledCnt > 0 && (
          <input className="form-input w-full min-w-0 sm:w-[140px]" style={{ fontSize: 12, padding: "5px 10px" }} placeholder="بحث..." value={studentsSearch} onChange={(e) => setStudentsSearch(e.target.value)} />
        )}
      </div>

      {enrolledCnt === 0 ? (
        <div className="rounded-xl bg-surface-2">
          <NdEmpty icon="ti-user-off">لا يوجد طلاب مسجّلون بعد</NdEmpty>
        </div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 6, maxHeight: 260, overflowY: "auto" }}>
          {enrolledStudents
            .filter((s) => !studentsSearch.trim() || s.name.includes(studentsSearch.trim()))
            .map((s, idx) => {
              return (
                <div key={s._id} className="flex items-center justify-between rounded-xl border border-border bg-card px-3 py-2 transition-colors hover:bg-surface-2">
                  <div className="flex min-w-0 items-center gap-2.5">
                    <NdAvatar name={s.name} className="size-[34px] shrink-0" />
                    <div className="min-w-0">
                      <div className="truncate text-[13px] font-bold text-foreground">{s.name}</div>
                      <div className="text-[10px] text-muted-foreground">#{idx + 1}</div>
                    </div>
                  </div>
                </div>
              );
            })}
        </div>
      )}

      {canTransfer && (
        <p style={{ margin: "12px 0 0", fontSize: 11, color: "var(--text3)" }}>
          <i className="ti ti-info-circle" style={{ marginLeft: 4 }} />
          لإزالة طالب من المسار، انقله إلى مسار آخر من صفحة إدارة الطلاب.
        </p>
      )}
    </>
  );
}
