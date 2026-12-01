import { type TrackDetailData } from "./useTrackDetailData";

/* ─── session: sticky bottom action bar (presentational) ─── */
export function SessionActionBar({
  d,
  selectSessionStudent,
  selIdx,
  name,
  id,
  hasSaved,
  isUnlocked,
  navBtn,
}: {
  d: TrackDetailData;
  selectSessionStudent: (sid: string) => void;
  selIdx: number;
  name: string;
  id: string;
  hasSaved: boolean;
  isUnlocked: boolean;
  navBtn: string;
}) {
  const {
    roster,
    setAdvanceAfter,
    lastSavedId,
    noActivePlan,
    bulkEvaluate,
    isFutureDay,
    unlockStudent,
    saveStudent,
  } = d;
  return (
    <div className="sticky bottom-0 z-20 -mx-1 mt-4 bg-background/90 px-1 pt-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] backdrop-blur">
      <div className="flex items-center gap-2 rounded-2xl border border-border bg-card p-2 shadow-sm">
        <button
          type="button"
          className={navBtn}
          disabled={selIdx <= 0}
          onClick={() => selectSessionStudent(roster[selIdx - 1]._id)}
        >
          <i className="ti ti-chevron-right" /> السابق
        </button>
        <div className="min-w-0 flex-1">
          {isFutureDay ? (
            <button
              type="button"
              className="inline-flex h-11 w-full items-center justify-center gap-1.5 rounded-xl border border-border bg-surface-2 px-2 text-sm font-bold text-muted-foreground"
              disabled
            >
              <i className="ti ti-clock" /> <span className="truncate">اليوم لم يحن بعد</span>
            </button>
          ) : hasSaved && !isUnlocked ? (
            <button
              type="button"
              className="inline-flex h-11 w-full items-center justify-center gap-1.5 rounded-xl border border-border bg-surface-2 px-2 text-sm font-bold text-foreground transition-colors hover:bg-muted"
              onClick={() => unlockStudent(id)}
            >
              <i className="ti ti-edit" /> <span className="truncate">تعديل</span>
            </button>
          ) : (
            <button
              type="button"
              className="inline-flex h-11 w-full items-center justify-center gap-1.5 rounded-xl bg-primary px-2 text-sm font-extrabold text-primary-foreground transition-opacity hover:opacity-90 disabled:pointer-events-none disabled:opacity-50"
              onClick={() => {
                setAdvanceAfter({ id, at: Date.now() });
                saveStudent(id, name);
              }}
              disabled={bulkEvaluate.isPending || noActivePlan}
              title={noActivePlan ? "أضف خطة أولاً لتفعيل الحفظ" : undefined}
            >
              {bulkEvaluate.isPending && lastSavedId === id ? (
                <>
                  <i className="ti ti-loader-2" style={{ animation: "spin 1s linear infinite" }} />{" "}
                  <span className="truncate">جارٍ الحفظ...</span>
                </>
              ) : isUnlocked ? (
                <>
                  <i className="ti ti-device-floppy" />{" "}
                  <span className="truncate">حفظ التعديلات والتالي</span>
                </>
              ) : (
                <>
                  <i className="ti ti-device-floppy" />{" "}
                  <span className="truncate">حفظ والتالي</span>
                </>
              )}
            </button>
          )}
        </div>
        <button
          type="button"
          className={navBtn}
          disabled={selIdx >= roster.length - 1}
          onClick={() => selectSessionStudent(roster[selIdx + 1]._id)}
        >
          التالي <i className="ti ti-chevron-left" />
        </button>
      </div>
    </div>
  );
}
