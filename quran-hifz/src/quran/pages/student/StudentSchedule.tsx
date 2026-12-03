import { useMemo } from "react";
import { cn } from "@/lib/utils";
import { NdEmpty, NdInfoRow, Ti, splitHalqaTitle } from "@/redesign/components";
import { usePortal } from "../../context/PortalContext";
import { useTopbar } from "../../context/useTopbar";
import { Card } from "../../components/common/Card";
import { SkeletonCard } from "../../components/common/Skeleton";
import { useStudent } from "../../api/students";
import { useTrack, type TrackTeacher } from "../../api/tracks";
import { useQuranPlans, type QuranPlan } from "../../api/quran-plans";
import { WEEK_DAYS, dateKey, dateOnly, dayLabel } from "../../lib/quranRange/schedule";
import { activeDays, inDays, relativeDay, upcomingSessions } from "../../lib/sessions";
import { toAr, AR_LOCALE } from "../../../lib/format";

function getId(v: unknown): string | undefined {
  if (v && typeof v === "object" && "_id" in v) return (v as { _id: string })._id;
  return typeof v === "string" ? v : undefined;
}
function getName(v: unknown): string | undefined {
  if (v && typeof v === "object" && "name" in v) return (v as { name: string }).name;
  return undefined;
}
function teacherNames(teachers: (TrackTeacher | string)[] | undefined): string | undefined {
  if (!teachers?.length) return undefined;
  return teachers.map((t) => (typeof t === "object" ? t.name : t)).join(" · ");
}

/** Upcoming holidays (from today) declared on the student's active plans. */
function upcomingHolidays(plans: QuranPlan[]): string[] {
  const today = dateKey(new Date());
  const all = plans.filter((p) => p.status === "نشطة").flatMap((p) => p.holidays ?? []);
  return [...new Set(all)]
    .filter((d) => d >= today)
    .sort()
    .slice(0, 6);
}

export function StudentSchedule() {
  const { user } = usePortal();
  const { data: student } = useStudent(user?.profileId);
  const trackId = getId(student?.track);
  const { data: track, isLoading } = useTrack(trackId);
  const { data: trackPlans = [] } = useQuranPlans({ track: trackId ?? "__none__" });
  const { data: ownPlans = [] } = useQuranPlans({ student: user?.profileId ?? "__none__" });

  useTopbar("ti-clock", "مواعيد حلقتي");

  const plans = useMemo(() => {
    const byId = new Map<string, QuranPlan>();
    for (const p of [...ownPlans, ...trackPlans]) byId.set(p._id, p);
    return [...byId.values()];
  }, [ownPlans, trackPlans]);

  if (isLoading) return <SkeletonCard lines={4} />;

  const days = activeDays(plans);
  const upcoming = upcomingSessions(plans, 6);
  const holidays = upcomingHolidays(plans);
  const todayLabel = dayLabel(dateOnly(new Date()));
  const masjid = getName(track?.masjid);
  const time = track?.timeSlot;
  const [next, ...later] = upcoming;

  if (!trackId) {
    return (
      <Card icon="ti-clock" title="مواعيد حلقتي">
        <NdEmpty icon="ti-calendar">لم تُسجَّل في حلقة بعد. تظهر هنا مواعيدك بعد تسجيلك.</NdEmpty>
      </Card>
    );
  }

  return (
    <div className="flex flex-col gap-5">
      {/* Next session hero */}
      <section className="relative overflow-hidden rounded-3xl bg-deep p-6 text-gold-50 sm:p-8">
        <div
          aria-hidden
          className="pointer-events-none absolute -top-24 -left-16 size-72 rounded-full bg-gold-400/10 blur-3xl"
        />
        <div className="relative flex flex-wrap items-center justify-between gap-6">
          <div>
            <p className="text-sm text-gold-50/70">حلقتك القادمة</p>
            <p className="mt-1 text-4xl font-extrabold sm:text-5xl">
              {next ? relativeDay(next) : "لا يوجد موعد مجدول"}
            </p>
            {next && (
              <p className="mt-2 text-sm text-gold-300">
                {next.toLocaleDateString(AR_LOCALE, {
                  weekday: "long",
                  day: "numeric",
                  month: "long",
                })}
                {time ? ` · ${time}` : ""}
              </p>
            )}
          </div>
          <span className="grid size-20 place-items-center rounded-2xl bg-gradient-to-br from-gold-200 to-gold-500 text-4xl text-burgundy-950 sm:size-24 sm:text-5xl">
            <Ti name="ti-calendar-event" />
          </span>
        </div>
      </section>

      {/* Week strip */}
      <Card icon="ti-calendar-week" title="أيام حلقتي في الأسبوع">
        {days.length === 0 ? (
          <NdEmpty icon="ti-calendar">لم يحدد أستاذك أيام الحلقة بعد.</NdEmpty>
        ) : (
          <ol className="grid grid-cols-7 gap-1.5 sm:gap-3">
            {WEEK_DAYS.map((d) => {
              const on = days.includes(d);
              const isToday = d === todayLabel;
              return (
                <li
                  key={d}
                  className={cn(
                    "relative flex flex-col items-center gap-1.5 rounded-2xl px-1 py-3 text-center sm:py-4",
                    on
                      ? "bg-primary text-primary-foreground"
                      : "bg-surface-2 text-muted-foreground",
                    isToday && "ring-2 ring-gold-400 ring-offset-2 ring-offset-card",
                  )}
                >
                  <Ti
                    name={on ? "ti-book" : "ti-moon-stars"}
                    className={cn("text-lg sm:text-xl", on ? "text-gold-300" : "opacity-50")}
                  />
                  <b className="text-[11px] font-extrabold sm:text-sm">{d}</b>
                  <span className="hidden text-[11px] sm:block">
                    {on ? (time ?? "حلقة") : "راحة"}
                  </span>
                  {isToday && (
                    <span className="absolute -top-2 rounded-full bg-gold-400 px-1.5 text-[10px] font-extrabold text-burgundy-950">
                      اليوم
                    </span>
                  )}
                </li>
              );
            })}
          </ol>
        )}
      </Card>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        {/* Upcoming sessions */}
        <Card icon="ti-list-check" title="المواعيد القادمة">
          {later.length === 0 && !next ? (
            <NdEmpty icon="ti-calendar">لا توجد مواعيد قادمة مجدولة.</NdEmpty>
          ) : (
            <ul className="flex flex-col gap-2">
              {upcoming.map((d, i) => (
                <li
                  key={d.toISOString()}
                  className={cn(
                    "flex items-center gap-3 rounded-xl px-3 py-2.5",
                    i === 0 ? "bg-secondary ring-1 ring-gold-400/60" : "bg-surface-2",
                  )}
                >
                  <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-card text-center leading-none">
                    <span>
                      <b className="block text-base font-extrabold tabular-nums">
                        {toAr(d.getDate())}
                      </b>
                      <small className="text-[10px] text-muted-foreground">
                        {d.toLocaleDateString(AR_LOCALE, { month: "short" })}
                      </small>
                    </span>
                  </span>
                  <span className="flex-1">
                    <b className="block text-sm font-bold">{dayLabel(d)}</b>
                    {time && <small className="text-xs text-muted-foreground">{time}</small>}
                  </span>
                  <span
                    className={cn(
                      "text-xs font-bold",
                      i === 0 ? "text-gold-ink" : "text-muted-foreground",
                    )}
                  >
                    {inDays(d)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Card>

        {/* Halqa details + holidays */}
        <Card icon="ti-building-mosque" title="تفاصيل الحلقة">
          <div className="flex flex-col">
            {track?.title && (
              <NdInfoRow
                icon="ti-route"
                label="الحلقة"
                value={splitHalqaTitle(track.title, masjid).name}
                valueClassName="text-brand"
              />
            )}
            {masjid && <NdInfoRow icon="ti-map-pin" label="المسجد" value={masjid} />}
            {teacherNames(track?.teachers) && (
              <NdInfoRow icon="ti-user" label="المعلم" value={teacherNames(track?.teachers)} />
            )}
            {time && <NdInfoRow icon="ti-clock" label="الوقت" value={time} />}
          </div>
          {holidays.length > 0 && (
            <div className="mt-4 rounded-xl bg-surface-2 p-3">
              <p className="mb-2 flex items-center gap-1.5 text-xs font-bold text-muted-foreground">
                <Ti name="ti-beach" /> إجازات قادمة لا حلقة فيها
              </p>
              <div className="flex flex-wrap gap-1.5">
                {holidays.map((h) => (
                  <span key={h} className="rounded-full bg-card px-2.5 py-1 text-xs font-bold">
                    {new Date(`${h}T00:00:00`).toLocaleDateString(AR_LOCALE, {
                      weekday: "short",
                      day: "numeric",
                      month: "short",
                    })}
                  </span>
                ))}
              </div>
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
