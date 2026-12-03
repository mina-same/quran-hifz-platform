import { useTopbar } from "../../context/useTopbar";
import { usePortal } from "../../context/PortalContext";
import { useTracks, TRACK_DETAIL_ID_KEY, type Track } from "../../api/tracks";
import { useQuranPlans, segmentReversed, isSlice } from "../../api/quran-plans";
import { SURAHS } from "../../data/surahs";
import { isReversedRange, orientSlice } from "../../lib/quranRange";
import { SkeletonCardGrid } from "../../components/common/Skeleton";
import { NdBadge, NdEmpty, NdHalqaCard, Ti } from "@/redesign/components";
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

  // Small "N+1" fetch just for the at-a-glance today's-target teaser — same
  // trade-off already accepted elsewhere in this file (small per-teacher lists).
  const { data: linkedPlans = [] } = useQuranPlans({ track: track._id });
  const linkedPlan = linkedPlans.find((p) => p.targetType === "track") ?? linkedPlans[0];

  const today = linkedPlan?.todayAssignments ?? [];
  const masjid = track.isOnline ? "أونلاين" : typeof track.masjid === "object" ? track.masjid?.name : undefined;

  return (
    <NdHalqaCard
      title={track.title}
      place={masjid}
      badges={
        <>
          <NdBadge tone={cfg.tone}>{cfg.label}</NdBadge>
          <NdBadge tone="gray" dot={false}>{track.type}</NdBadge>
        </>
      }
      facts={[
        { icon: "ti-clock", label: "الوقت", value: track.timeSlot || "—" },
        { icon: "ti-calendar-repeat", label: "الأيام", value: linkedPlan ? linkedPlan.days.join("، ") || "—" : "لم تُحدَّد خطة بعد" },
      ]}
      students={enrolled}
      maxStudents={track.maxStudents}
      onOpen={() => onOpen(track)}
    >
      {today.length > 0 && linkedPlan && (
        <div className="rounded-xl border border-gold-300/70 bg-secondary/60 px-3.5 py-3">
          <div className="mb-1.5 inline-flex items-center gap-1.5 text-xs font-bold text-gold-ink">
            <Ti name="ti-calendar-star" />الجزء المطلوب اليوم
          </div>
          <ul className="flex flex-col gap-1.5">
            {today.map((entry, idx) => {
              const text = isSlice(entry)
                ? (() => {
                    const a = orientSlice(entry, segmentReversed(linkedPlan, entry.type));
                    return `${surahName(a.surahStart)} : ${a.ayahStart} — ${surahName(a.surahEnd)} : ${a.ayahEnd}`;
                  })()
                : "ورد حر — يُسجَّل في الحلقة";
              return (
                <li key={idx} className="flex flex-wrap items-center gap-2 text-[13px]">
                  <NdBadge tone={entry.type === "حفظ" ? "success" : "info"} dot={false}>{entry.type}</NdBadge>
                  <span className="font-bold text-foreground">{text}</span>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </NdHalqaCard>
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
