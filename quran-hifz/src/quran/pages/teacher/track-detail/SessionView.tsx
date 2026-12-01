import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { planCoversStudent } from "../../../components/common/IndividualPlanPanel";
import { toAr } from "../../../../lib/format";
import { NdCard, NdProgress } from "@/redesign/components";
import { fmtDayLabel } from "./helpers";
import { type Track } from "../../../api/tracks";
import { type ReactNode } from "react";
import { StudentList } from "./StudentList";
import { StudentPanel } from "./StudentPanel";
import { SessionActionBar } from "./SessionActionBar";
import { type TrackDetailData } from "./useTrackDetailData";

/* ─── session mode of TeacherTrackDetail (presentational) ─── */
export function SessionView({
  d,
  recordedCount,
  recordedPct,
  allRecorded,
  sessionSelId,
  sessionStatusOf,
  selectSessionStudent,
  dayBar,
  banners,
  track,
}: {
  d: TrackDetailData;
  recordedCount: number;
  recordedPct: number;
  allRecorded: boolean;
  sessionSelId: string | null;
  sessionStatusOf: (sid: string) => { label: string; icon: string; chip: string };
  selectSessionStudent: (sid: string) => void;
  dayBar: ReactNode;
  banners: ReactNode;
  track: Track;
}) {
  const {
    roster,
    view,
    setView,
    studentSearch,
    studentSheetOpen,
    setStudentSheetOpen,
    unlockedIds,
    linkedPlan,
    effectiveDate,
    savedById,
    isFutureDay,
    evalFor,
    assignmentsForStudent,
  } = d;
  return (
    <>
      {view === "session" && (
        <>
          {/* ── Session top bar: back, day label, progress, day switcher ── */}
          <div className="sticky top-0 z-20 -mx-1 mb-4 bg-background/90 px-1 py-2 backdrop-blur">
            <div className="flex flex-col gap-2 rounded-2xl border border-border bg-card p-2 shadow-sm lg:flex-row lg:items-center">
              <div className="min-w-0 lg:w-80 lg:shrink-0">
                <div className="flex min-w-0 items-center gap-2">
                  <button
                    type="button"
                    className="inline-flex h-11 shrink-0 items-center gap-1.5 rounded-xl border border-border bg-surface-2 px-3 text-sm font-bold text-foreground transition-colors hover:bg-primary hover:text-primary-foreground"
                    onClick={() => setView("overview")}
                  >
                    <i className="ti ti-arrow-right" /> رجوع
                  </button>
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-sm font-extrabold text-foreground">
                      {fmtDayLabel(effectiveDate)}
                    </div>
                    <div className="hidden truncate text-xs text-muted-foreground sm:block">
                      {track.title}
                    </div>
                  </div>
                  {roster.length > 0 && (
                    <span
                      className={`shrink-0 rounded-full bg-surface-2 px-2.5 py-1 text-sm font-extrabold tabular-nums ${allRecorded ? "text-success" : "text-foreground"}`}
                    >
                      {toAr(recordedCount)}/{toAr(roster.length)}
                    </span>
                  )}
                </div>
                {roster.length > 0 && (
                  <NdProgress
                    pct={recordedPct}
                    variant={allRecorded ? "success" : "brand"}
                    className="mt-2 hidden sm:block"
                  />
                )}
              </div>
              {dayBar && (
                <div className="min-w-0 lg:flex-1 [&>div]:border-0 [&>div]:p-0 [&>div]:shadow-none">
                  {dayBar}
                </div>
              )}
            </div>
          </div>

          {banners && <div className="mb-4">{banners}</div>}

          {/* ── Session body: student list + selected student's panel ── */}
          {roster.length === 0 ? (
            <NdCard icon="ti-users" title="طلاب المسار">
              <div className="p-6 text-center text-sm text-muted-foreground">
                لا يوجد طلاب مسجّلون بعد
              </div>
            </NdCard>
          ) : (
            (() => {
              const sel = roster.find((st) => st._id === sessionSelId) ?? roster[0];
              const selIdx = roster.indexOf(sel);
              const q = studentSearch.trim();
              const listed = q ? roster.filter((st) => st.name.includes(q)) : roster;
              const studentList = (
                <StudentList
                  d={d}
                  sessionStatusOf={sessionStatusOf}
                  selectSessionStudent={selectSessionStudent}
                  sel={sel}
                  listed={listed}
                />
              );

              // Per-student body — the same controls the old expandable row showed.
              const name = sel.name;
              const id = sel._id;
              const e = evalFor(id);
              // Absent and excused both mean "not present" — no grades, no ward.
              const isAbsent = e.attendanceStatus !== "حاضر";
              const isExcused = e.attendanceStatus === "مستأذن";
              const hasSaved = !!savedById[id];
              const isUnlocked = unlockedIds.has(id);
              const controlsLocked = isFutureDay || (hasSaved && !isUnlocked);
              const hasIndividualPlan = !!linkedPlan && planCoversStudent(linkedPlan, id);
              const assignments = hasIndividualPlan ? assignmentsForStudent(id) : [];
              const chipBase =
                "inline-flex h-12 min-w-0 flex-1 items-center justify-center gap-1.5 rounded-xl border-2 px-2 text-sm font-extrabold transition-colors disabled:cursor-not-allowed disabled:opacity-60";
              const navBtn =
                "inline-flex h-11 shrink-0 items-center justify-center gap-1 rounded-xl border border-border bg-surface-2 px-3 text-sm font-bold text-foreground transition-colors hover:bg-muted disabled:pointer-events-none disabled:opacity-40";

              return (
                <div className="flex flex-col gap-4 lg:flex-row lg:items-start">
                  {/* Desktop: student list column */}
                  <aside className="hidden lg:sticky lg:top-28 lg:flex lg:max-h-[calc(100vh-8rem)] lg:w-72 lg:shrink-0 lg:flex-col lg:rounded-2xl lg:border lg:border-border lg:bg-card lg:p-3 lg:shadow-sm">
                    <div className="mb-2 text-sm font-extrabold text-foreground">
                      الطلاب ({toAr(recordedCount)}/{toAr(roster.length)})
                    </div>
                    {studentList}
                  </aside>

                  <div className="min-w-0 flex-1">
                    {/* Phone: open the list in a sheet */}
                    <div className="mb-3 lg:hidden">
                      <Sheet open={studentSheetOpen} onOpenChange={setStudentSheetOpen}>
                        <SheetTrigger asChild>
                          <button
                            type="button"
                            className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl border border-border bg-card px-3 text-sm font-bold text-foreground shadow-sm transition-colors hover:bg-surface-2"
                          >
                            <i className="ti ti-users" /> الطلاب ({toAr(recordedCount)}/
                            {toAr(roster.length)})
                          </button>
                        </SheetTrigger>
                        <SheetContent
                          side="bottom"
                          className="flex max-h-[85vh] flex-col rounded-t-2xl bg-card"
                        >
                          <SheetHeader>
                            <SheetTitle>
                              الطلاب ({toAr(recordedCount)}/{toAr(roster.length)})
                            </SheetTitle>
                          </SheetHeader>
                          {studentList}
                        </SheetContent>
                      </Sheet>
                    </div>

                    {allRecorded && (
                      <div className="mb-4 flex flex-col items-center gap-3 rounded-2xl border border-success/30 bg-success/10 p-5 text-center">
                        <div className="grid size-12 place-items-center rounded-full bg-success-soft text-2xl text-success">
                          <i className="ti ti-checks" />
                        </div>
                        <div className="text-base font-extrabold text-foreground">
                          تم تسجيل جميع الطلاب لهذا اليوم
                        </div>
                        <div className="text-sm text-muted-foreground">
                          أحسنت! يمكنك مراجعة أي طالب أو العودة للنظرة العامة.
                        </div>
                        <button
                          type="button"
                          className="inline-flex h-11 items-center gap-1.5 rounded-xl bg-primary px-4 text-sm font-bold text-primary-foreground transition-opacity hover:opacity-90"
                          onClick={() => setView("overview")}
                        >
                          <i className="ti ti-layout-dashboard" /> العودة للنظرة العامة
                        </button>
                      </div>
                    )}

                    <StudentPanel
                      d={d}
                      selIdx={selIdx}
                      name={name}
                      id={id}
                      e={e}
                      isAbsent={isAbsent}
                      isExcused={isExcused}
                      hasSaved={hasSaved}
                      isUnlocked={isUnlocked}
                      controlsLocked={controlsLocked}
                      hasIndividualPlan={hasIndividualPlan}
                      assignments={assignments}
                      chipBase={chipBase}
                    />

                    {/* Sticky bottom action bar */}
                    <SessionActionBar
                      d={d}
                      selectSessionStudent={selectSessionStudent}
                      selIdx={selIdx}
                      name={name}
                      id={id}
                      hasSaved={hasSaved}
                      isUnlocked={isUnlocked}
                      navBtn={navBtn}
                    />
                  </div>
                </div>
              );
            })()
          )}
        </>
      )}
    </>
  );
}
