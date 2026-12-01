import { planScheduleRangeLabel } from "../../../api/quran-plans";
import { StudentNameLink } from "../../common/student-profile/StudentNameLink";
import { DailyReportPrompt } from "../../../components/common/DailyReportPrompt";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { TrackStudentsPanel } from "../../../components/common/TrackStudentsPanel";
import { toAr } from "../../../../lib/format";
import { NdAvatar, NdBadge, NdCard, NdProgress, NdSegmented } from "@/redesign/components";
import {
  getTeacherName,
  fmtTrackDate,
  STATUS_CFG,
  fmtDayLabel,
  type TabKey,
  TABS,
} from "./helpers";
import { TeachersTab } from "./TeachersTab";
import { type Track } from "../../../api/tracks";
import { type ReactNode } from "react";
import { type TrackDetailData } from "./useTrackDetailData";

/* ─── overview mode of TeacherTrackDetail: hero, stat tiles, CTA, tabs, roster (presentational) ─── */
export function OverviewView({
  d,
  cfg,
  enrolled,
  pct,
  recordedCount,
  recordedPct,
  allRecorded,
  planPct,
  ctaLabel,
  dayBar,
  banners,
  track,
}: {
  d: TrackDetailData;
  cfg: (typeof STATUS_CFG)[keyof typeof STATUS_CFG];
  enrolled: number;
  pct: number;
  recordedCount: number;
  recordedPct: number;
  allRecorded: boolean;
  planPct: number | null;
  ctaLabel: string;
  dayBar: ReactNode;
  banners: ReactNode;
  track: Track;
}) {
  const {
    readOnly,
    isAdmin,
    allTeachers,
    addTeacherToTrack,
    addTeacherId,
    setAddTeacherId,
    roster,
    setMessageParentsOpen,
    tab,
    setTab,
    view,
    setView,
    manageStudentsOpen,
    setManageStudentsOpen,
    linkedPlan,
    guardDiscardDayEdit,
    effectiveDate,
    savedForDayReady,
    savedById,
    isFutureDay,
  } = d;
  return (
    <>
      {view === "overview" && (
        <>
          {/* ── Hero header ── */}
          <section className="overflow-hidden rounded-2xl border border-border bg-card">
            <div className="flex flex-col gap-3 p-4 sm:p-5 lg:flex-row lg:items-start lg:justify-between">
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <NdBadge tone={cfg.tone}>{cfg.label}</NdBadge>
                  <span className="rounded-full bg-surface-2 px-2.5 py-0.5 text-xs font-bold text-muted-foreground">
                    {track.type}
                  </span>
                  {track.isOnline && (
                    <NdBadge tone="info" dot={false}>
                      <i className="ti ti-wifi" /> أونلاين
                    </NdBadge>
                  )}
                </div>
                <h1 className="mt-2 break-words text-xl font-extrabold leading-snug text-foreground sm:text-2xl">
                  {track.title}
                </h1>
                <p className="mt-1.5 flex min-w-0 items-center gap-1.5 text-sm text-muted-foreground">
                  <i
                    className={`ti ${track.isOnline ? "ti-video" : "ti-map-pin"} shrink-0 text-brand`}
                  />
                  <span className="truncate">
                    {track.isOnline
                      ? "أونلاين"
                      : typeof track.masjid === "object"
                        ? track.masjid.name
                        : track.masjid}
                  </span>
                </p>

                {track.teachers.length > 0 && (
                  <div className="mt-3 flex min-w-0 items-center gap-3">
                    <div className="flex shrink-0 -space-x-2 space-x-reverse">
                      {track.teachers.slice(0, 4).map((tc, i) => (
                        <NdAvatar
                          key={getTeacherName(tc) + i}
                          name={getTeacherName(tc)}
                          className="size-8 ring-2 ring-card"
                        />
                      ))}
                    </div>
                    <span className="min-w-0 truncate text-sm font-bold text-foreground">
                      {track.teachers.map((tc) => getTeacherName(tc)).join("، ")}
                    </span>
                  </div>
                )}

                <div className="mt-3 flex flex-wrap gap-2">
                  {[
                    { icon: "ti-clock", label: "الوقت", val: track.timeSlot },
                    {
                      icon: "ti-calendar-repeat",
                      label: "الأيام",
                      val: linkedPlan ? linkedPlan.days.join("، ") || "—" : "لم تُحدَّد خطة بعد",
                    },
                    {
                      icon: "ti-calendar",
                      label: "مدة الخطة",
                      val: linkedPlan
                        ? planScheduleRangeLabel(linkedPlan, fmtTrackDate)
                        : "لم تُحدَّد خطة بعد",
                    },
                  ].map(({ icon, label, val }) => (
                    <div
                      key={label}
                      className="flex min-w-0 max-w-full items-center gap-2.5 rounded-xl border border-border bg-surface-2 px-3 py-2"
                    >
                      <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-brand-soft text-brand">
                        <i className={`ti ${icon}`} />
                      </span>
                      <div className="min-w-0">
                        <div className="text-[11px] leading-none text-muted-foreground">
                          {label}
                        </div>
                        <div className="mt-1 break-words text-sm font-bold text-foreground">
                          {val}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {track.isOnline && track.meetLink && (
                <div className="w-full shrink-0 lg:w-56">
                  {track.isOnline && track.meetLink && (
                    <a
                      href={track.meetLink}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-primary px-4 text-sm font-bold text-primary-foreground no-underline"
                    >
                      <i className="ti ti-video" /> انضم للجلسة
                    </a>
                  )}
                </div>
              )}
            </div>
          </section>

          {dayBar && <div className="mt-4">{dayBar}</div>}

          {/* ── Stat tiles ── */}
          <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
            <div className="min-w-0 rounded-2xl border border-border bg-card p-3 sm:p-4">
              <div className="flex items-center gap-1.5 text-xs font-bold text-muted-foreground">
                <i className="ti ti-users shrink-0" />{" "}
                <span className="truncate">الطلاب المسجّلون</span>
              </div>
              <div className="mt-1.5 text-lg font-extrabold tabular-nums text-foreground">
                {toAr(enrolled)} / {toAr(track.maxStudents)}
              </div>
              <NdProgress
                pct={pct}
                variant={pct >= 90 ? "danger" : pct >= 70 ? "gold" : "success"}
                className="mt-2"
              />
            </div>
            <div className="min-w-0 rounded-2xl border border-border bg-card p-3 sm:p-4">
              <div className="flex items-center gap-1.5 text-xs font-bold text-muted-foreground">
                <i className="ti ti-calendar-event shrink-0 text-gold-ink" />{" "}
                <span className="truncate">{fmtDayLabel(effectiveDate)}</span>
              </div>
              <div
                className={`mt-1.5 truncate text-lg font-extrabold ${allRecorded ? "text-success" : "text-foreground"}`}
              >
                سُجّل {toAr(recordedCount)} من {toAr(roster.length)}
              </div>
              <NdProgress
                pct={recordedPct}
                variant={allRecorded ? "success" : "brand"}
                className="mt-2"
              />
            </div>
            {planPct !== null && (
              <div className="col-span-2 min-w-0 rounded-2xl border border-border bg-card p-3 sm:col-span-1 sm:p-4">
                <div className="flex items-center gap-1.5 text-xs font-bold text-muted-foreground">
                  <i className="ti ti-target shrink-0" />{" "}
                  <span className="truncate">تقدّم الخطة</span>
                </div>
                <div className="mt-1.5 text-lg font-extrabold tabular-nums text-foreground">
                  {toAr(planPct)}٪
                </div>
                <NdProgress pct={planPct} variant="gold" className="mt-2" />
              </div>
            )}
          </div>

          {/* ── Primary CTA → session mode ── */}
          <button
            type="button"
            className="mt-4 inline-flex min-h-14 w-full items-center justify-center gap-2 rounded-2xl bg-primary px-5 py-3 text-base font-extrabold text-primary-foreground shadow-sm transition-opacity hover:opacity-90"
            onClick={() => {
              if (guardDiscardDayEdit()) setView("session");
            }}
          >
            <i
              className={`ti ${readOnly ? "ti-eye" : allRecorded ? "ti-checks" : "ti-player-play"}`}
            />
            <span>{ctaLabel}</span>
            {roster.length > 0 && (
              <span className="tabular-nums">
                ({toAr(recordedCount)}/{toAr(roster.length)})
              </span>
            )}
          </button>

          {banners && <div className="mt-4">{banners}</div>}

          {!readOnly && track && (
            <div className="mt-4">
              <DailyReportPrompt
                trackId={track._id}
                date={effectiveDate}
                total={roster.length}
                recorded={roster.filter((st) => !!savedById[st._id]).length}
                ready={savedForDayReady}
                disabled={isFutureDay}
              />
            </div>
          )}

          {/* ── Tabs (sticky) ── */}
          <div className="sticky top-0 z-20 -mx-1 my-4 bg-background/90 px-1 py-2 backdrop-blur [&_[role=tab]]:h-11 [&_[role=tab]]:flex-1 [&_[role=tablist]]:flex [&_[role=tablist]]:w-full">
            <NdSegmented
              options={TABS}
              value={tab}
              onChange={(v) => {
                if (guardDiscardDayEdit()) setTab(v as TabKey);
              }}
            />
          </div>
        </>
      )}

      {view === "overview" && tab === "teachers" && (
        <TeachersTab
          track={track}
          allTeachers={allTeachers}
          addTeacherId={addTeacherId}
          setAddTeacherId={setAddTeacherId}
          addTeacherToTrack={addTeacherToTrack}
        />
      )}

      {view === "overview" && tab === "students" && (
        <>
          <NdCard
            icon="ti-users"
            title="طلاب المسار"
            className="mb-4"
            headerExtra={
              <span className="flex flex-wrap items-center justify-end gap-2">
                <span className="text-sm text-muted-foreground">{fmtDayLabel(effectiveDate)}</span>
                <span
                  className={`rounded-full bg-surface-2 px-2.5 py-1 text-xs font-bold ${pct >= 90 ? "text-danger" : pct >= 70 ? "text-gold-ink" : "text-success"}`}
                >
                  {enrolled} / {track.maxStudents}
                </span>
                {!readOnly && roster.length > 0 && (
                  <button
                    type="button"
                    className="inline-flex h-11 items-center gap-1.5 rounded-xl border border-border bg-surface-2 px-3 text-sm font-bold text-foreground transition-colors hover:bg-primary hover:text-primary-foreground"
                    onClick={() => setMessageParentsOpen(true)}
                  >
                    <i className="ti ti-message-2" /> مراسلة أولياء الأمور
                  </button>
                )}
                {isAdmin && (
                  <Sheet open={manageStudentsOpen} onOpenChange={setManageStudentsOpen}>
                    <SheetTrigger asChild>
                      <button
                        type="button"
                        className="inline-flex h-11 items-center gap-1.5 rounded-xl bg-primary px-3 text-sm font-bold text-primary-foreground transition-opacity hover:opacity-90"
                      >
                        <i className="ti ti-arrows-exchange" /> نقل / إضافة طالب
                      </button>
                    </SheetTrigger>
                    <SheetContent side="left" className="w-full overflow-y-auto sm:max-w-md">
                      <SheetHeader>
                        <SheetTitle>نقل / إضافة طالب</SheetTitle>
                      </SheetHeader>
                      <div className="px-4 pb-6">
                        <TrackStudentsPanel track={track} canTransfer={isAdmin} />
                      </div>
                    </SheetContent>
                  </Sheet>
                )}
              </span>
            }
          >
            {roster.length === 0 ? (
              <div className="p-6 text-center text-sm text-muted-foreground">
                لا يوجد طلاب مسجّلون بعد
              </div>
            ) : (
              <ul className="flex flex-col divide-y divide-border">
                {roster.map((s) => {
                  const saved = savedById[s._id];
                  const st = !saved
                    ? {
                        label: "لم يُسجَّل",
                        text: "text-muted-foreground",
                        dot: "border-2 border-border",
                      }
                    : saved.attendanceStatus === "غائب"
                      ? { label: "غائب", text: "text-danger", dot: "bg-danger" }
                      : saved.attendanceStatus === "مستأذن"
                        ? {
                            label: "مستأذن",
                            text: "text-muted-foreground",
                            dot: "bg-muted-foreground",
                          }
                        : { label: "سُجّل", text: "text-success", dot: "bg-success" };
                  return (
                    <li key={s._id} className="flex min-h-11 min-w-0 items-center gap-3 py-2">
                      <NdAvatar name={s.name} className="size-9 shrink-0" />
                      <StudentNameLink id={s._id} className="min-w-0 flex-1 text-sm">
                        <span className="min-w-0 truncate">{s.name}</span>
                      </StudentNameLink>
                      <span
                        className={`inline-flex shrink-0 items-center gap-1.5 text-xs font-bold ${st.text}`}
                      >
                        <span className={`size-2.5 rounded-full ${st.dot}`} />
                        {st.label}
                      </span>
                    </li>
                  );
                })}
              </ul>
            )}
          </NdCard>
        </>
      )}
    </>
  );
}
