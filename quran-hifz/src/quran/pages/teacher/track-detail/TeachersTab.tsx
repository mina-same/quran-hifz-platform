import { toast } from "sonner";
import { type Track, type useAddTeacherToTrack } from "../../../api/tracks";
import { type Teacher } from "../../../api/teachers";
import { NdAvatar, NdCard } from "@/redesign/components";
import { getTeacherName, getTeacherId } from "./helpers";

/* ─── "teachers" tab of TeacherTrackDetail (presentational) ─── */
export function TeachersTab({
  track,
  allTeachers,
  addTeacherId,
  setAddTeacherId,
  addTeacherToTrack,
}: {
  track: Track;
  allTeachers: Teacher[];
  addTeacherId: string;
  setAddTeacherId: (id: string) => void;
  addTeacherToTrack: ReturnType<typeof useAddTeacherToTrack>;
}) {
  return (
    <NdCard
      icon="ti-users-group"
      title="المعلمون"
      headerExtra={
        <span className="text-sm text-muted-foreground">{track.teachers.length} معلم</span>
      }
    >
      {track.teachers.length === 0 ? (
        <div className="p-6 text-center text-sm text-muted-foreground">
          لا يوجد معلمون مُسنَدون لهذا المسار
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {track.teachers.map((tc, i) => (
            <div
              key={getTeacherName(tc) + i}
              className="flex min-w-0 items-center gap-3 rounded-xl border border-border bg-surface-2 p-3"
            >
              <NdAvatar name={getTeacherName(tc)} className="size-11 shrink-0" />
              <div className="min-w-0">
                <div className="truncate text-base font-bold text-foreground">
                  {getTeacherName(tc)}
                </div>
                <div className="text-xs text-muted-foreground">معلم المسار</div>
              </div>
            </div>
          ))}
        </div>
      )}
      {(() => {
        const availableTeachers = allTeachers.filter(
          (t) => !track.teachers.some((tc) => getTeacherId(tc) === t._id),
        );
        return (
          <div className="mt-5 border-t border-border pt-5">
            <p className="mb-2.5 text-sm font-bold text-muted-foreground">
              <i className="ti ti-user-plus ml-1.5 text-brand" />
              إضافة معلم إلى هذا المسار
            </p>
            <div className="flex flex-col gap-2 sm:flex-row">
              <select
                className="form-input h-11 min-w-0 flex-1 text-sm"
                value={addTeacherId}
                onChange={(e) => setAddTeacherId(e.target.value)}
              >
                <option value="">— اختر معلماً —</option>
                {availableTeachers.map((t) => (
                  <option key={t._id} value={t._id}>
                    {t.name}
                  </option>
                ))}
              </select>
              <button
                className="topbar-btn btn-primary h-11 justify-center whitespace-nowrap px-5 text-sm"
                disabled={!addTeacherId || addTeacherToTrack.isPending}
                onClick={async () => {
                  if (!addTeacherId) return;
                  try {
                    await addTeacherToTrack.mutateAsync({
                      id: track._id,
                      teacherId: addTeacherId,
                    });
                    setAddTeacherId("");
                    toast.success("تمت إضافة المعلم");
                  } catch (e) {
                    toast.error((e as Error).message);
                  }
                }}
              >
                {addTeacherToTrack.isPending ? (
                  <i className="ti ti-loader-2" style={{ animation: "spin 1s linear infinite" }} />
                ) : (
                  <>
                    <i className="ti ti-plus" /> إضافة
                  </>
                )}
              </button>
            </div>
            {availableTeachers.length === 0 && (
              <p className="mt-2 text-xs text-muted-foreground">
                كل المعلمين المسجّلين مُسنَدون بالفعل لهذا المسار.
              </p>
            )}
          </div>
        );
      })()}
    </NdCard>
  );
}
