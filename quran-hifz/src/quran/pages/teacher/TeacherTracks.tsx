import { useTopbar } from "../../context/useTopbar";
import { usePortal } from "../../context/PortalContext";
import { useTracks, TRACK_DETAIL_ID_KEY, type Track } from "../../api/tracks";
import { useQuranPlans, segmentReversed, isSlice } from "../../api/quran-plans";
import { SURAHS } from "../../data/surahs";
import { isReversedRange, orientSlice } from "../../lib/quranRange";
import { SkeletonCardGrid } from "../../components/common/Skeleton";
import { NdBadge, NdEmpty, NdProgress, Ti } from "@/redesign/components";
import { cn } from "@/lib/utils";

function surahName(n: number) {
  return SURAHS.find((s) => s.number === n)?.name ?? "";
}

const STATUS_CFG = {
  active:   { label: "نشط",   tone: "green" as const, bar: "bg-success" },
  upcoming: { label: "قادم",  tone: "gold"  as const, bar: "bg-warning" },
  ended:    { label: "منتهي", tone: "gray"  as const, bar: "bg-border" },
};

/* ─── simple, click-to-open summary card ─── */
function TrackCard({ track, onOpen }: { track: Track; onOpen: (t: Track) => void }) {
  const cfg = STATUS_CFG[track.status];
  const enrolled = track.studentCount ?? 0;
  const pct = Math.min(100, Math.round((enrolled / track.maxStudents) * 100));
  const barVariant = pct >= 90 ? "danger" : pct >= 70 ? "gold" : "success";
  const barText = pct >= 90 ? "text-danger" : pct >= 70 ? "text-gold-ink" : "text-success";

  // Small "N+1" fetch just for the at-a-glance today's-target teaser — same
  // trade-off already accepted elsewhere in this file (small per-teacher lists).
  const { data: linkedPlans = [] } = useQuranPlans({ track: track._id });
  const linkedPlan = linkedPlans.find((p) => p.targetType === "track") ?? linkedPlans[0];

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={() => onOpen(track)}
      onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onOpen(track); } }}
      className="group relative min-w-0 cursor-pointer overflow-hidden rounded-2xl border border-border bg-card p-5 transition-colors hover:border-gold-400 focus-visible:border-gold-400 focus-visible:outline-none"
    >
      <span className={cn("absolute inset-x-0 top-0 h-1", cfg.bar)} />
      <div className="mb-4 flex items-start justify-between gap-2">
        <div className="flex min-w-0 flex-1 items-center gap-3">
          <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-brand-soft text-brand">
            <Ti name="ti-calendar-event" className="text-lg" />
          </span>
          <div className="min-w-0">
            <h3 className="truncate text-[15px] font-extrabold">{track.title}</h3>
            <div className="mt-1 flex flex-wrap gap-1.5">
              <NdBadge tone={cfg.tone}>{cfg.label}</NdBadge>
              <NdBadge tone="gray" dot={false}>{track.type}</NdBadge>
              {track.isOnline && (
                <NdBadge tone="blue" dot={false}>
                  <Ti name="ti-wifi" />أونلاين
                </NdBadge>
              )}
            </div>
          </div>
        </div>
        <Ti name="ti-chevron-left" className="mt-2 shrink-0 text-base text-muted-foreground transition-colors group-hover:text-gold-ink" />
      </div>

      <div className="mb-4 grid grid-cols-1 gap-x-4 gap-y-2 text-xs sm:grid-cols-2">
        <div className="flex min-w-0 items-start gap-1.5">
          <Ti name="ti-clock" className="mt-0.5 shrink-0 text-gold-ink" />
          <div className="min-w-0">
            <div className="text-[10px] leading-none text-muted-foreground">الوقت</div>
            <div className="mt-1 font-semibold">{track.timeSlot}</div>
          </div>
        </div>
        <div className="flex min-w-0 items-start gap-1.5">
          <Ti name="ti-calendar-repeat" className="mt-0.5 shrink-0 text-gold-ink" />
          <div className="min-w-0">
            <div className="text-[10px] leading-none text-muted-foreground">الأيام</div>
            <div className="mt-1 font-semibold">
              {linkedPlan ? (linkedPlan.days.join("، ") || "—") : "لم تُحدَّد خطة بعد"}
            </div>
          </div>
        </div>
      </div>

      <div className={linkedPlan?.todayAssignments && linkedPlan.todayAssignments.length > 0 ? "mb-3" : undefined}>
        <div className="mb-1.5 flex justify-between gap-2 text-[11px]">
          <span className="inline-flex items-center gap-1 font-semibold text-muted-foreground">
            <Ti name="ti-user-check" />الطلاب
          </span>
          <span className={cn("font-bold tabular-nums", barText)}>{enrolled} / {track.maxStudents}</span>
        </div>
        <NdProgress pct={pct} variant={barVariant} />
      </div>

      {linkedPlan?.todayAssignments && linkedPlan.todayAssignments.length > 0 && (
        <div className="rounded-xl bg-success-soft px-3 py-2.5">
          <div className="mb-1 inline-flex items-center gap-1 text-[11px] font-bold text-success">
            <Ti name="ti-calendar-star" />الجزء المطلوب اليوم
          </div>
          {linkedPlan.todayAssignments.map((entry, idx) => {
            if (!isSlice(entry)) {
              return (
                <div key={idx} className={cn("text-xs font-semibold", idx > 0 && "mt-1")}>
                  {linkedPlan.todayAssignments.length > 1 && (
                    <span className="font-normal text-muted-foreground">{entry.type} · </span>
                  )}
                  ورد حر — يُسجَّل في الحلقة
                </div>
              );
            }
            const a = orientSlice(entry, segmentReversed(linkedPlan, entry.type));
            return (
              <div key={idx} className={cn("text-xs font-semibold", idx > 0 && "mt-1")}>
                {linkedPlan.todayAssignments.length > 1 && (
                  <span className="font-normal text-muted-foreground">{entry.type} · </span>
                )}
                {surahName(a.surahStart)} : {a.ayahStart}{" — "}{surahName(a.surahEnd)} : {a.ayahEnd}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

const SECTION_TONE = {
  success: { bar: "bg-success", pill: "bg-success-soft text-success" },
  warning: { bar: "bg-warning", pill: "bg-warning-soft text-warning" },
  neutral: { bar: "bg-muted-foreground/40", pill: "bg-surface-2 text-muted-foreground" },
};

/* ════════════════════════════════════════════════ */
export function TeacherTracks() {
  useTopbar("ti-calendar-event", "مساراتي");
  const { user, showPage } = usePortal();
  const teacherId = user?.profileId as string | undefined;

  const { data: tracks = [], isLoading } = useTracks(undefined, teacherId);

  const active = tracks.filter((t) => t.status === "active");
  const upcoming = tracks.filter((t) => t.status === "upcoming");
  const ended = tracks.filter((t) => t.status === "ended");

  function openDetail(track: Track) {
    sessionStorage.setItem(TRACK_DETAIL_ID_KEY, track._id);
    showPage("trackdetail");
  }

  function Section({ title, tone, items }: { title: string; tone: keyof typeof SECTION_TONE; items: Track[] }) {
    if (!items.length) return null;
    const t = SECTION_TONE[tone];
    return (
      <section className="flex flex-col gap-3.5">
        <div className="flex items-center gap-2">
          <span className={cn("h-[18px] w-1 rounded-full", t.bar)} />
          <h2 className="text-sm font-extrabold">{title}</h2>
          <span className={cn("rounded-full px-2 py-0.5 text-[11px] font-bold tabular-nums", t.pill)}>
            {items.length}
          </span>
        </div>
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
          {items.map((t) => (
            <TrackCard key={t._id} track={t} onOpen={openDetail} />
          ))}
        </div>
      </section>
    );
  }

  return (
    <>
      {isLoading && <SkeletonCardGrid count={3} lines={4} />}

      {!isLoading && tracks.length === 0 && (
        <div className="rounded-2xl border border-border bg-card">
          <NdEmpty icon="ti-calendar-event">
            <b className="block text-[15px] font-bold text-foreground">لا توجد مسارات مُسنَدة إليك</b>
            <span className="mt-1 block">عندما تُعيّنك الإدارة لمسار سيظهر هنا تلقائياً</span>
          </NdEmpty>
        </div>
      )}

      {!isLoading && tracks.length > 0 && (
        <div className="flex flex-col gap-7">
          <Section title="المسارات النشطة" tone="success" items={active} />
          <Section title="المسارات القادمة" tone="warning" items={upcoming} />
          <Section title="المسارات المنتهية" tone="neutral" items={ended} />
        </div>
      )}
    </>
  );
}
