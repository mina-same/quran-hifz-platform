import { useState } from "react";
import { useTopbar } from "../../context/useTopbar";
import { usePortal } from "../../context/PortalContext";
import { Card } from "../../components/common/Card";
import { Badge } from "../../components/common/Badge";
import { SkeletonCardGrid } from "../../components/common/Skeleton";
import { useTracks, type Track, type TrackTeacher } from "../../api/tracks";
import { useStudent } from "../../api/students";
import { useQuranPlans, segmentReversed, planScheduleRangeLabel, isSlice } from "../../api/quran-plans";
import { SURAHS } from "../../data/surahs";
import { isReversedRange, orientSlice } from "../../lib/quranRange";
import { AR_LOCALE, pct, toAr } from "@/lib/format";
import { cn } from "@/lib/utils";
import { NdBadge, NdEmpty, NdProgress, Ti, splitHalqaTitle } from "@/redesign/components";

function surahName(n: number) {
  return SURAHS.find((s) => s.number === n)?.name ?? "";
}

const STATUS_LABEL: Record<string, string> = {
  active:   "نشط الآن",
  upcoming: "قادم",
  ended:    "منتهي",
};
const STATUS_TONE: Record<string, "green" | "gold" | "red"> = {
  active:   "green",
  upcoming: "gold",
  ended:    "red",
};

const TYPE_LABEL: Record<string, string> = {
  "مراجعة مكثّفة": "مراجعة مكثّفة", "تجويد": "تجويد",
  "إجازة": "إجازة", "ختمة مسرّعة": "ختمة مسرّعة",
  "برنامج رمضاني": "برنامج رمضاني", "تحضير مسابقة": "تحضير مسابقة", "أخرى": "أخرى",
};
function teacherName(t: TrackTeacher | string): string {
  return typeof t === "object" ? t.name : t;
}
function fmtDate(d: string) {
  return new Date(d).toLocaleDateString(AR_LOCALE, { year: "numeric", month: "long", day: "numeric" });
}
function daysLeft(endDate: string): number {
  return Math.max(0, Math.ceil((new Date(endDate).getTime() - Date.now()) / 86400000));
}
function getName(v: unknown): string {
  if (v && typeof v === "object" && "name" in v) return (v as { name: string }).name;
  return typeof v === "string" ? v : "";
}

function TrackCard({ track }: { track: Track }) {
  const { data: linkedPlans = [] } = useQuranPlans({ track: track._id });
  const linkedPlan = linkedPlans[0];
  const [planOpen, setPlanOpen] = useState(false);
  // Only a fixed end date gives a meaningful countdown — an activeDays plan
  // has no fixed end date to count down to.
  const days = linkedPlan && linkedPlan.endType === "date" && linkedPlan.endDate
    ? daysLeft(linkedPlan.endDate)
    : null;

  const infoItems: { icon: string; label: string; value: string }[] = [
    { icon: "ti-user", label: "المعلمون", value: track.teachers.map(teacherName).join(" · ") || "—" },
    { icon: "ti-clock", label: "الوقت", value: track.timeSlot },
    { icon: "ti-calendar-repeat", label: "الجدول", value: linkedPlan ? (linkedPlan.days.join("، ") || "—") : "لم تُحدَّد خطة بعد" },
    { icon: track.isOnline ? "ti-video" : "ti-map-pin", label: "المكان", value: track.isOnline ? "أونلاين" : getName(track.masjid) },
  ];
  const hasToday = !!linkedPlan && linkedPlan.todayAssignments.length > 0;

  return (
    <article className="flex min-w-0 flex-col overflow-hidden rounded-2xl border border-border bg-card transition-shadow hover:border-gold-400/60 hover:shadow-[0_12px_30px_-18px_rgb(46_20_25/0.45)]">

      <div className="flex flex-col gap-3 p-5">
        {/* Badges row */}
        <div className="flex flex-wrap gap-1.5">
          <Badge tone={STATUS_TONE[track.status] ?? "gold"}>
            {STATUS_LABEL[track.status] ?? track.status}
          </Badge>
          <NdBadge tone="neutral" dot={false}>{TYPE_LABEL[track.type] ?? track.type}</NdBadge>
          {track.isOnline && (
            <NdBadge tone="info" dot={false}>
              <Ti name="ti-wifi" />أونلاين
            </NdBadge>
          )}
        </div>

        {/* Title */}
        <div className="flex items-start gap-3">
          <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-brand-soft text-brand">
            <Ti name="ti-building-mosque" className="text-lg" />
          </span>
          <h3 className="text-base font-extrabold break-words">
            {splitHalqaTitle(track.title, track.isOnline ? undefined : getName(track.masjid)).name}
          </h3>
        </div>

        {/* Info grid */}
        <dl className="grid grid-cols-1 gap-x-4 gap-y-2.5 text-[13px] sm:grid-cols-2">
          {infoItems.map((it) => (
            <div key={it.label} className="flex min-w-0 items-center gap-2.5">
              <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-secondary text-gold-ink">
                <Ti name={it.icon} className="text-[15px]" />
              </span>
              <div className="min-w-0">
                <dt className="text-[11px] leading-none text-muted-foreground">{it.label}</dt>
                <dd className="mt-1 font-bold break-words">{it.value}</dd>
              </div>
            </div>
          ))}
        </dl>

        {/* Date range */}
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-surface-2 px-3 py-2.5 text-xs text-muted-foreground">
          <span className="inline-flex min-w-0 items-center gap-1.5">
            <Ti name="ti-calendar-event" className="text-sm text-gold-ink" />
            {linkedPlan ? planScheduleRangeLabel(linkedPlan, fmtDate) : "لم تُحدَّد خطة بعد"}
          </span>
          {track.status !== "ended" && days !== null && (
            <span className={cn("font-bold tabular-nums", days <= 7 ? "text-danger" : "text-foreground")}>
              {days > 0 ? `متبقٍ ${toAr(days)} يوماً` : "ينتهي اليوم"}
            </span>
          )}
        </div>

        {/* Linked Quran plan (collapsible) */}
        {linkedPlan && (
          <div className={cn("rounded-xl px-3 py-2.5", hasToday ? "bg-brand-soft" : "bg-surface-2")}>
            <div
              onClick={() => setPlanOpen((o) => !o)}
              className="flex cursor-pointer flex-wrap items-center justify-between gap-2"
            >
              <span className={cn("flex min-w-0 items-center gap-2 text-xs font-bold", hasToday ? "text-brand" : "text-muted-foreground")}>
                <Ti name="ti-target" />{linkedPlan.name}
                {linkedPlan.progress && (
                  <span className="rounded-full bg-primary px-2 py-px text-[10px] text-primary-foreground tabular-nums">
                    {pct(linkedPlan.progress.percent)}
                  </span>
                )}
              </span>
              <Ti name={`ti-chevron-${planOpen ? "up" : "down"}`} className="text-sm text-muted-foreground" />
            </div>

            {planOpen && (
              <div className="mt-2.5">
                {linkedPlan.progress && (
                  <div className="mb-2">
                    <NdProgress pct={linkedPlan.progress.percent} className="h-1.5" />
                    <div className="mt-1 text-[11px] text-muted-foreground tabular-nums">
                      {linkedPlan.juzProgress
                        ? `${linkedPlan.juzProgress.completed} / ${linkedPlan.juzProgress.total} جزء`
                        : ""}
                      {" · "}{linkedPlan.progress.completed} / {linkedPlan.progress.total} يوم
                    </div>
                  </div>
                )}
                <div className="flex flex-col gap-1 text-xs leading-6 font-bold">
                  {linkedPlan.todayAssignments.length > 0 ? linkedPlan.todayAssignments.map((entry, idx) => {
                    if (!isSlice(entry)) {
                      return (
                        <div key={idx}>
                          مقرَّر اليوم{linkedPlan.todayAssignments.length > 1 ? ` (${entry.type})` : ""}: ورد حر — يُسجَّل في الحلقة
                        </div>
                      );
                    }
                    const a = orientSlice(entry, segmentReversed(linkedPlan, entry.type));
                    return (
                    <div key={idx}>
                      مقرَّر اليوم{linkedPlan.todayAssignments.length > 1 ? ` (${entry.type})` : ""}: {surahName(a.surahStart)} : {a.ayahStart}
                      {" — "}
                      {surahName(a.surahEnd)} : {a.ayahEnd}
                      <span className="font-normal text-muted-foreground">
                        {" "}(صفحة {a.pageStart}
                        {a.pageEnd !== a.pageStart ? ` - ${a.pageEnd}` : ""})
                      </span>
                    </div>
                    );
                  }) : (
                    <span className="font-normal text-muted-foreground">لا يوجد جزء مخصص لليوم</span>
                  )}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Meet link */}
        {track.isOnline && track.meetLink && track.status === "active" && (
          <a
            href={track.meetLink}
            target="_blank"
            rel="noreferrer"
            className="flex h-11 items-center justify-center gap-2 rounded-xl bg-primary px-4 text-sm font-bold text-primary-foreground no-underline transition-colors hover:bg-primary/90"
          >
            <Ti name="ti-video" className="text-lg" />
            انضم للجلسة الآن
          </a>
        )}

        {/* Notes */}
        {track.notes && (
          <div className="flex gap-2 rounded-xl bg-secondary px-3 py-2.5 text-xs leading-6 text-gold-ink">
            <Ti name="ti-info-circle" className="mt-1 text-sm" />
            <span className="min-w-0 break-words">{track.notes}</span>
          </div>
        )}
      </div>
    </article>
  );
}

function TrackGroup({ icon, iconCls, label, countCls, tracks, dim }: { icon: string; iconCls: string; label: string; countCls: string; tracks: Track[]; dim?: boolean }) {
  return (
    <section className="flex flex-col gap-3">
      <h4 className="flex items-center gap-2 text-[13px] font-bold text-muted-foreground">
        <Ti name={icon} className={cn("text-base", iconCls)} />
        {label}
        <span className={cn("rounded-full px-2 py-px text-[11px] tabular-nums", countCls)}>{tracks.length}</span>
      </h4>
      <div className={cn("grid grid-cols-1 gap-4 lg:grid-cols-2", dim && "opacity-70")}>
        {tracks.map((t) => <TrackCard key={t._id} track={t} />)}
      </div>
    </section>
  );
}

export function StudentTracks() {
  useTopbar("ti-star", "مساري");
  const { user } = usePortal();
  const { data: student } = useStudent(user?.profileId as string | undefined);
  const studentTrackId = typeof student?.track === "object" ? student.track._id : student?.track;

  const { data: allTracks = [], isLoading } = useTracks();
  const tracks = allTracks.filter((t) => t._id === studentTrackId);

  const active   = tracks.filter((t) => t.status === "active");
  const upcoming = tracks.filter((t) => t.status === "upcoming");
  const ended    = tracks.filter((t) => t.status === "ended");

  return (
    <Card>
      {isLoading && <SkeletonCardGrid count={3} lines={4} />}

      {!isLoading && tracks.length === 0 && (
        <NdEmpty icon="ti-star">
          <b className="block text-[15px] font-bold text-foreground">لم تُسجَّل في أي مسار</b>
          <span className="mx-auto mt-1 block max-w-[280px]">تواصل مع معلمك أو الإدارة للانضمام إلى أحد البرامج الاستثنائية</span>
        </NdEmpty>
      )}

      {!isLoading && tracks.length > 0 && (
        <div className="flex flex-col gap-7">
          {active.length > 0 && (
            <TrackGroup icon="ti-circle-check" iconCls="text-success" label="المسارات النشطة" countCls="bg-success-soft text-success" tracks={active} />
          )}

          {upcoming.length > 0 && (
            <TrackGroup icon="ti-clock" iconCls="text-gold-ink" label="المسارات القادمة" countCls="bg-secondary text-gold-ink" tracks={upcoming} />
          )}

          {ended.length > 0 && (
            <TrackGroup icon="ti-circle-x" iconCls="text-muted-foreground" label="المسارات المنتهية" countCls="bg-surface-2 text-muted-foreground" tracks={ended} dim />
          )}
        </div>
      )}
    </Card>
  );
}
