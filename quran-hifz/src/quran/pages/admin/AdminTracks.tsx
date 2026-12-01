import { useMemo, useState } from "react";
import { useTopbar } from "../../context/useTopbar";
import { usePortal } from "../../context/PortalContext";
import {
  useTracks, useDeleteTrack,
  TRACK_DETAIL_ID_KEY, TRACK_FORM_HANDOFF_KEY,
  type Track, type TrackTeacher, type TrackFormHandoff,
} from "../../api/tracks";
import { useQuranPlans, segmentReversed, planScheduleRangeLabel, isSlice } from "../../api/quran-plans";
import { SURAHS } from "../../data/surahs";
import { isReversedRange, orientSlice } from "../../lib/quranRange";
import { matchesGenderScope } from "../../lib/genderScope";
import { Pagination } from "../../components/common/Pagination";
import { SkeletonCardGrid } from "../../components/common/Skeleton";
import { TrackStudentsPanel } from "../../components/common/TrackStudentsPanel";
import {
  NdBadge, NdButton, NdCard, NdCombobox, NdEmpty, NdIconInput, NdInput, NdModal, NdProgress, NdSelect, Ti,
} from "@/redesign/components";
import { cn } from "@/lib/utils";
import { AR_LOCALE } from "@/lib/format";
import { toast } from "sonner";

function surahName(n: number) {
  return SURAHS.find((s) => s.number === n)?.name ?? "";
}

/* ─── helpers ─────────────────────────────────────────────── */
function getTeacherId(v: TrackTeacher | string)      { return typeof v === "object" ? v._id  : v; }
function getTeacherName(v: TrackTeacher | string)    { return typeof v === "object" ? v.name : v; }
function fmtDate(d: string) {
  return new Date(d).toLocaleDateString(AR_LOCALE, { year: "numeric", month: "short", day: "numeric" });
}
function avatarInitials(name: string) {
  return name.trim().split(/\s+/).slice(0, 2).map((w) => w[0] ?? "").join("");
}

/* Teacher chips rotate through these tones (was AVATAR_COLORS). */
const AVATAR_TONES = [
  { chip: "bg-success-soft text-success", dot: "bg-success" },
  { chip: "bg-secondary text-gold-ink",   dot: "bg-gold-ink" },
  { chip: "bg-info-soft text-info",       dot: "bg-info" },
  { chip: "bg-brand-soft text-brand",     dot: "bg-brand" },
];

type Modal =
  | null
  | { mode: "students"; item: Track };

/* ─── status config ──────────────────────────────────────── */
const STATUS_CFG = {
  active:   { label: "نشط",    tone: "green" as const, typeTone: "success" as const, bar: "bg-success" },
  upcoming: { label: "قادم",   tone: "gold"  as const, typeTone: "warning" as const, bar: "bg-warning" },
  ended:    { label: "منتهي",  tone: "gray"  as const, typeTone: "neutral" as const, bar: "bg-border" },
};

/* Filter selects use "" for «all»; Radix Select can't hold an empty value, so
 * NdSelect gets this sentinel and maps it back to "" on change. */
const ALL = "__all";
const GRID = "grid grid-cols-[repeat(auto-fill,minmax(min(270px,100%),1fr))] items-start gap-3";
/* ════════════════════════════════════════════════════════════ */
const PAGE_SIZE = 12;

export function AdminTracks() {
  const { data: allTracks = [], isLoading } = useTracks();
  const { showPage, genderScope, readOnly } = usePortal();
  const tracks = allTracks.filter((t) => matchesGenderScope(t.masjid, genderScope));

  const deleteTrack    = useDeleteTrack();

  function openDetail(track: Track) {
    sessionStorage.setItem(TRACK_DETAIL_ID_KEY, track._id);
    showPage("trackdetail");
  }

  const [modal,        setModal]        = useState<Modal>(null);
  const [deleteId,     setDeleteId]     = useState<string | null>(null);
  const [needsArchive, setNeedsArchive] = useState(false);
  const [archiveConfirmText, setArchiveConfirmText] = useState("");

  function closeDeleteDialog() {
    setDeleteId(null);
    setNeedsArchive(false);
    setArchiveConfirmText("");
  }

  /* ── open helpers ── */
  function openAdd() {
    const handoff: TrackFormHandoff = { mode: "create" };
    sessionStorage.setItem(TRACK_FORM_HANDOFF_KEY, JSON.stringify(handoff));
    showPage("trackform");
  }
  function openEdit(item: Track) {
    const handoff: TrackFormHandoff = { mode: "edit", track: item };
    sessionStorage.setItem(TRACK_FORM_HANDOFF_KEY, JSON.stringify(handoff));
    showPage("trackform");
  }
  function openStudents(item: Track) {
    setModal({ mode: "students", item });
  }

  useTopbar("ti-calendar-event", "المسارات",
    !readOnly && (
      <button className="topbar-btn btn-primary" onClick={openAdd}>
        <i className="ti ti-plus" /> مسار جديد
      </button>
    ),
  );

  /* ── search + filters ── */
  const [search,        setSearch]        = useState("");
  const [masjidFilter,  setMasjidFilter]  = useState("");
  const [teacherFilter, setTeacherFilter] = useState("");
  const [typeFilter,    setTypeFilter]    = useState("");
  const [modeFilter,    setModeFilter]    = useState<"" | "online" | "onsite">("");
  const [statusFilter,  setStatusFilter]  = useState<"" | Track["status"]>("");

  const masjidNameOf = (t: Track) => (typeof t.masjid === "object" && t.masjid ? t.masjid.name : "");
  const options = useMemo(() => {
    const masajid = new Set<string>(), teachers = new Map<string, string>(), types = new Set<string>();
    for (const t of tracks) {
      const m = masjidNameOf(t);
      if (m) masajid.add(m);
      if (t.type) types.add(t.type);
      for (const tc of t.teachers) teachers.set(getTeacherId(tc), getTeacherName(tc));
    }
    const ar = (a: string, b: string) => a.localeCompare(b, "ar");
    return {
      masajid: [...masajid].sort(ar),
      teachers: [...teachers].sort((a, b) => ar(a[1], b[1])),
      types: [...types].sort(ar),
    };
  }, [tracks]);

  const q = search.trim();
  const filtered = tracks.filter((t) =>
    (!q || [t.title, masjidNameOf(t), ...t.teachers.map(getTeacherName)].some((v) => v?.includes(q)))
    && (!masjidFilter  || masjidNameOf(t) === masjidFilter)
    && (!teacherFilter || t.teachers.some((tc) => getTeacherId(tc) === teacherFilter))
    && (!typeFilter    || t.type === typeFilter)
    && (!modeFilter    || (modeFilter === "online") === !!t.isOnline)
    && (!statusFilter  || t.status === statusFilter));
  const isFiltered = !!(q || masjidFilter || teacherFilter || typeFilter || modeFilter || statusFilter);
  function clearFilters() {
    setSearch(""); setMasjidFilter(""); setTeacherFilter(""); setTypeFilter(""); setModeFilter(""); setStatusFilter("");
  }

  /* ── pagination — over the status-ordered list, then grouped ── */
  const [page, setPage] = useState(1);
  const filterKey = [q, masjidFilter, teacherFilter, typeFilter, modeFilter, statusFilter].join("|");
  const [lastFilterKey, setLastFilterKey] = useState(filterKey);
  if (filterKey !== lastFilterKey) { setLastFilterKey(filterKey); setPage(1); }

  const STATUS_ORDER: Track["status"][] = ["active", "upcoming", "ended"];
  const ordered  = STATUS_ORDER.flatMap((st) => filtered.filter((t) => t.status === st));
  const pageCount = Math.max(1, Math.ceil(ordered.length / PAGE_SIZE));
  const curPage  = Math.min(page, pageCount);
  const pageRows = ordered.slice((curPage - 1) * PAGE_SIZE, curPage * PAGE_SIZE);
  function goToPage(p: number) {
    setPage(p);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  /* ── group by status (section headers keep the full filtered counts) ── */
  const countOf  = (st: Track["status"]) => filtered.filter((t) => t.status === st).length;
  const active   = pageRows.filter((t) => t.status === "active");
  const upcoming = pageRows.filter((t) => t.status === "upcoming");
  const ended    = pageRows.filter((t) => t.status === "ended");

  /* ════════════════════ RENDER ════════════════════════════ */
  return (
    <>
      {isLoading && <SkeletonCardGrid count={3} lines={4} />}

      {!isLoading && tracks.length === 0 && (
        <div className="rounded-2xl border border-border bg-card">
          <NdEmpty
            icon="ti-calendar-event"
            action={!readOnly && (
              <NdButton icon="ti-plus" onClick={openAdd}>مسار جديد</NdButton>
            )}
          >
            <b className="block text-[15px] font-bold text-foreground">لا توجد مسارات بعد</b>
            <span className="mt-1 block">أضف أول مسار</span>
          </NdEmpty>
        </div>
      )}

      {!isLoading && tracks.length > 0 && (
        <NdCard>
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="min-w-0 flex-[1_1_240px]">
              <NdIconInput
                icon="ti-search"
                className="w-full"
                placeholder="ابحث باسم المسار أو المسجد أو المعلم..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                aria-label="بحث في المسارات"
              />
            </div>
            <div className="w-full min-w-0 sm:w-[170px]" aria-label="تصفية حسب المسجد">
              <NdCombobox
                value={masjidFilter}
                onChange={setMasjidFilter}
                placeholder="كل المساجد"
                options={[{ value: "", label: "كل المساجد" }, ...options.masajid.map((m) => ({ value: m, label: m }))]}
              />
            </div>
            <div className="w-full min-w-0 sm:w-[170px]" aria-label="تصفية حسب المعلم">
              <NdCombobox
                value={teacherFilter}
                onChange={setTeacherFilter}
                placeholder="كل المعلمين"
                options={[{ value: "", label: "كل المعلمين" }, ...options.teachers.map(([id, name]) => ({ value: id, label: name }))]}
              />
            </div>
            <div className="w-full min-w-0 sm:w-[150px]" aria-label="تصفية حسب النوع">
              <NdCombobox
                value={typeFilter}
                onChange={setTypeFilter}
                placeholder="كل الأنواع"
                options={[{ value: "", label: "كل الأنواع" }, ...options.types.map((ty) => ({ value: ty, label: ty }))]}
              />
            </div>
            <div className="w-full min-w-0 sm:w-[150px]" aria-label="حضوري أو أونلاين">
              <NdSelect
                value={modeFilter || ALL}
                onChange={(v) => setModeFilter((v === ALL ? "" : v) as typeof modeFilter)}
                options={[
                  { value: ALL, label: "حضوري وأونلاين" },
                  { value: "onsite", label: "حضوري" },
                  { value: "online", label: "أونلاين" },
                ]}
              />
            </div>
            <div className="w-full min-w-0 sm:w-[140px]" aria-label="تصفية حسب الحالة">
              <NdSelect
                value={statusFilter || ALL}
                onChange={(v) => setStatusFilter((v === ALL ? "" : v) as typeof statusFilter)}
                options={[
                  { value: ALL, label: "كل الحالات" },
                  { value: "active", label: "نشط" },
                  { value: "upcoming", label: "قادم" },
                  { value: "ended", label: "منتهي" },
                ]}
              />
            </div>
            {isFiltered && (
              <NdButton variant="ghost" icon="ti-x" onClick={clearFilters}>
                مسح ({filtered.length} من {tracks.length})
              </NdButton>
            )}
          </div>
        </NdCard>
      )}

      {!isLoading && tracks.length > 0 && filtered.length === 0 && (
        <div className="mt-4 rounded-2xl border border-border bg-card">
          <NdEmpty icon="ti-search-off">لا توجد مسارات مطابقة للبحث</NdEmpty>
        </div>
      )}

      {!isLoading && tracks.length > 0 && (
        <div className="mt-4 flex flex-col gap-8">
          {active.length > 0 && (
            <section>
              <SectionHeader label="المسارات النشطة" count={countOf("active")} tone="success" />
              <div className={GRID}>
                {active.map((t) => (
                  <TrackCard key={t._id} t={t} onManageStudents={openStudents} onEdit={openEdit} onDelete={setDeleteId} onOpen={openDetail} readOnly={readOnly} />
                ))}
              </div>
            </section>
          )}
          {upcoming.length > 0 && (
            <section>
              <SectionHeader label="المسارات القادمة" count={countOf("upcoming")} tone="warning" />
              <div className={GRID}>
                {upcoming.map((t) => (
                  <TrackCard key={t._id} t={t} onManageStudents={openStudents} onEdit={openEdit} onDelete={setDeleteId} onOpen={openDetail} readOnly={readOnly} />
                ))}
              </div>
            </section>
          )}
          {ended.length > 0 && (
            <section>
              <SectionHeader label="المسارات المنتهية" count={countOf("ended")} tone="neutral" />
              <div className={cn(GRID, "opacity-75")}>
                {ended.map((t) => (
                  <TrackCard key={t._id} t={t} onManageStudents={openStudents} onEdit={openEdit} onDelete={setDeleteId} onOpen={openDetail} readOnly={readOnly} />
                ))}
              </div>
            </section>
          )}
          <Pagination page={curPage} pageSize={PAGE_SIZE} total={ordered.length} onChange={goToPage} />
        </div>
      )}

      {/* ════════ STUDENTS MODAL — quick roster access from the list; the
          create/edit page (AdminTrackForm) offers the same panel once a track
          exists, for adding students in the same flow. ════════ */}
      {modal?.mode === "students" && (() => {
        const track = tracks.find((t) => t._id === modal.item._id) ?? modal.item;
        return (
          <NdModal
            open
            onClose={() => setModal(null)}
            maxWidth={500}
            title={
              <span className="flex min-w-0 items-center gap-2.5">
                <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-brand-soft text-brand">
                  <Ti name="ti-users" className="text-base" />
                </span>
                <span className="min-w-0">
                  <span className="block text-sm font-extrabold">إدارة طلاب المسار</span>
                  <span className="block truncate text-xs font-normal text-muted-foreground">{track.title}</span>
                </span>
              </span>
            }
            footer={
              <NdButton variant="ghost" className="w-full" onClick={() => setModal(null)}>إغلاق</NdButton>
            }
          >
            <TrackStudentsPanel track={track} />
          </NdModal>
        );
      })()}

      {/* ════════ DELETE CONFIRM ════════ */}
      {deleteId && (() => {
        const target = tracks.find((t) => t._id === deleteId);
        const confirmMatches = archiveConfirmText.trim() === (target?.title ?? "").trim() && !!target?.title;
        return (
          <NdModal
            open
            onClose={closeDeleteDialog}
            maxWidth={380}
            title={!needsArchive ? (
              <span className="flex items-center gap-2.5">
                <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-danger-soft text-danger">
                  <Ti name="ti-trash" className="text-xl" />
                </span>
                حذف المسار
              </span>
            ) : (
              <span className="flex items-center gap-2.5">
                <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-warning-soft text-warning">
                  <Ti name="ti-archive" className="text-xl" />
                </span>
                لا يمكن حذف هذا المسار نهائياً
              </span>
            )}
            footer={!needsArchive ? (
              <>
                <NdButton
                  icon="ti-trash"
                  className="flex-1 bg-danger text-white hover:bg-danger/90"
                  onClick={async () => {
                    try {
                      await deleteTrack.mutateAsync({ id: deleteId });
                      closeDeleteDialog();
                    } catch (e) {
                      const message = (e as Error).message;
                      if (message === "لا يمكن حذف مسار به سجلات تاريخية مرتبطة به") {
                        setNeedsArchive(true);
                      } else {
                        toast.error(message);
                      }
                    }
                  }}
                  disabled={deleteTrack.isPending}
                >
                  {deleteTrack.isPending ? "جارٍ الحذف..." : "حذف"}
                </NdButton>
                <NdButton variant="ghost" onClick={closeDeleteDialog}>إلغاء</NdButton>
              </>
            ) : (
              <>
                <NdButton
                  icon="ti-archive"
                  className="flex-1 bg-warning text-white hover:bg-warning/90"
                  onClick={async () => {
                    try {
                      await deleteTrack.mutateAsync({ id: deleteId, archive: true });
                      closeDeleteDialog();
                    } catch (e) {
                      toast.error((e as Error).message);
                    }
                  }}
                  disabled={!confirmMatches || deleteTrack.isPending}
                >
                  {deleteTrack.isPending ? "جارٍ الأرشفة..." : "أرشفة نهائياً"}
                </NdButton>
                <NdButton variant="ghost" onClick={closeDeleteDialog}>إلغاء</NdButton>
              </>
            )}
          >
            {!needsArchive ? (
              <p className="m-0 text-sm text-muted-foreground">سيُحذف المسار نهائياً ولا يمكن التراجع.</p>
            ) : (
              <>
                <p className="m-0 mb-2.5 text-sm leading-relaxed text-muted-foreground">
                  يوجد سجلات تاريخية مرتبطة به (حضور، تقييمات، واجبات...). يمكنك بدلاً من ذلك <b className="text-foreground">أرشفته</b>: يختفي من كل مكان في التطبيق نهائياً، لكن سجلاته التاريخية تبقى محفوظة. لا يمكن التراجع عن هذا الإجراء.
                </p>
                <p className="m-0 mb-3.5 text-[12.5px] text-muted-foreground">
                  للتأكيد، اكتب اسم المسار: <b className="break-words text-foreground">{target?.title}</b>
                </p>
                <NdInput
                  className="text-center"
                  value={archiveConfirmText}
                  onChange={(e) => setArchiveConfirmText(e.target.value)}
                  placeholder={target?.title}
                />
              </>
            )}
          </NdModal>
        );
      })()}
    </>
  );
}

/* ── track card ── */
function TrackCard({
  t, onManageStudents, onEdit, onDelete, onOpen, readOnly,
}: {
  t: Track;
  onManageStudents: (t: Track) => void;
  onEdit: (t: Track) => void;
  onDelete: (id: string) => void;
  onOpen: (t: Track) => void;
  readOnly?: boolean;
}) {
  const cfg      = STATUS_CFG[t.status];
  const enrolled = t.studentCount ?? 0;
  const pct      = Math.min(100, Math.round((enrolled / t.maxStudents) * 100));
  const barVariant = pct >= 90 ? "danger" : pct >= 70 ? "gold" : "success";
  const barText    = pct >= 90 ? "text-danger" : pct >= 70 ? "text-gold-ink" : "text-success";

  const { data: linkedPlans = [] } = useQuranPlans({ track: t._id });
  const linkedPlan = linkedPlans[0];
  const [planOpen, setPlanOpen] = useState(false);
  const [expanded, setExpanded] = useState(false);

  function getName(v: unknown): string {
    if (v && typeof v === "object" && "name" in v) return (v as { name: string }).name;
    return typeof v === "string" ? v : "";
  }

  const hasToday = !!(linkedPlan?.todayAssignments && linkedPlan.todayAssignments.length > 0);

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={() => onOpen(t)}
      onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onOpen(t); } }}
      className="relative min-w-0 cursor-pointer overflow-hidden rounded-2xl border border-border bg-card px-4 pt-4 pb-3.5 transition-colors hover:border-gold-400 focus-visible:border-gold-400 focus-visible:outline-none"
    >
      <span className={cn("absolute inset-x-0 top-0 h-1", cfg.bar)} />

      <div className="flex items-start justify-between gap-2">
        <div className="flex min-w-0 flex-1 flex-wrap gap-1.5">
          <NdBadge tone={cfg.tone}>{cfg.label}</NdBadge>
          <NdBadge tone={cfg.typeTone} dot={false}>{t.type}</NdBadge>
          {t.isOnline
            ? <NdBadge tone="info" dot={false}><Ti name="ti-wifi" />أونلاين</NdBadge>
            : <NdBadge tone="neutral" dot={false}><Ti name="ti-building-arch" />حضوري</NdBadge>
          }
        </div>
        {!readOnly && (
          <div className="flex shrink-0 gap-1">
            <NdButton
              variant="ghost"
              size="sm"
              className="h-8 gap-1 px-2 text-success hover:bg-success-soft hover:text-success"
              onClick={(e) => { e.stopPropagation(); onManageStudents(t); }}
            >
              <Ti name="ti-users" className="text-base" />
              {enrolled > 0 && (
                <span className="rounded-full bg-success px-1.5 text-[10px] font-bold leading-4 text-white tabular-nums">
                  {enrolled}
                </span>
              )}
            </NdButton>
            <NdButton variant="ghost" size="sm" iconOnly icon="ti-pencil" onClick={(e) => { e.stopPropagation(); onEdit(t); }} />
            <NdButton
              variant="ghost"
              size="sm"
              iconOnly
              icon="ti-trash"
              className="text-danger hover:bg-danger-soft hover:text-danger"
              onClick={(e) => { e.stopPropagation(); onDelete(t._id); }}
            />
          </div>
        )}
      </div>

      <h3 className="mt-2.5 mb-1.5 line-clamp-2 break-words text-[15px] font-extrabold">{t.title}</h3>

      {/* Compact summary — the full card is one click on «التفاصيل» away. */}
      <div className="flex flex-wrap gap-x-3 gap-y-1 text-xs text-muted-foreground">
        <span className="min-w-0 break-words"><Ti name={t.isOnline ? "ti-video" : "ti-map-pin"} className="ml-1 text-gold-ink" />{t.isOnline ? "أونلاين" : getName(t.masjid) || "—"}</span>
        {t.timeSlot && <span className="min-w-0"><Ti name="ti-clock" className="ml-1 text-gold-ink" />{t.timeSlot}</span>}
        <span className="min-w-0 break-words">
          <Ti name="ti-user" className="ml-1 text-gold-ink" />
          {t.teachers.length ? t.teachers.map(getTeacherName).join("، ") : "لا يوجد معلم"}
        </span>
      </div>

      <div className="mt-3 flex items-center gap-2">
        <NdProgress pct={pct} variant={barVariant} className="flex-1" />
        <span className={cn("whitespace-nowrap text-[11px] font-bold tabular-nums", barText)}>{enrolled} / {t.maxStudents} طالب</span>
        {linkedPlan?.progress && (
          <span className="rounded-full bg-success px-2 text-[10px] font-bold leading-4 text-white tabular-nums">
            {linkedPlan.progress.percent}%
          </span>
        )}
      </div>

      <NdButton
        variant="ghost"
        size="sm"
        aria-expanded={expanded}
        onClick={(e) => { e.stopPropagation(); setExpanded((o) => !o); }}
        className="mt-2.5 h-8 w-full justify-center border border-border text-xs"
      >
        {expanded ? "إخفاء التفاصيل" : "التفاصيل"}
        <Ti name={`ti-chevron-${expanded ? "up" : "down"}`} />
      </NdButton>

      {expanded && (<div className="mt-3">
        <div className="mb-3 grid grid-cols-2 gap-x-4 gap-y-2 text-xs">
          <InfoRow icon="ti-clock"    label="الوقت"    val={t.timeSlot} />
          <InfoRow icon="ti-calendar-repeat" label="الأيام" val={linkedPlan ? (linkedPlan.days.join("، ") || "—") : "لم تُحدَّد خطة بعد"} />
          <InfoRow icon="ti-calendar" label="مدة الخطة" val={linkedPlan ? planScheduleRangeLabel(linkedPlan, fmtDate) : "لم تُحدَّد خطة بعد"} span />
          <InfoRow
            icon={t.isOnline ? "ti-video" : "ti-map-pin"}
            label="المسجد"
            val={t.isOnline ? "أونلاين" : getName(t.masjid)}
            span
          />
        </div>

        <div className="mb-3">
          <div className="mb-1.5 text-[11px] font-semibold text-muted-foreground">المعلمون</div>
          <div className="flex flex-wrap gap-1.5">
            {t.teachers.map((tc, i) => {
              const c = AVATAR_TONES[i % AVATAR_TONES.length];
              return (
                <div key={getTeacherId(tc)} className={cn("flex min-w-0 max-w-full items-center gap-1.5 rounded-full py-1 ps-1 pe-2.5 text-xs font-semibold", c.chip)}>
                  <span className={cn("grid size-[22px] shrink-0 place-items-center rounded-full text-[9px] font-extrabold text-white", c.dot)}>
                    {avatarInitials(getTeacherName(tc))}
                  </span>
                  <span className="truncate">{getTeacherName(tc)}</span>
                </div>
              );
            })}
            {t.teachers.length === 0 && (
              <span className="text-xs text-muted-foreground">— لا يوجد معلم —</span>
            )}
          </div>
        </div>

        <div className={cn("mt-3 rounded-xl px-3 py-2.5", hasToday ? "bg-success-soft" : "bg-surface-2")}>
          <div
            onClick={(e) => { e.stopPropagation(); linkedPlan && setPlanOpen((o) => !o); }}
            className={cn("flex flex-wrap items-center justify-between gap-2", linkedPlan ? "cursor-pointer" : "cursor-default")}
          >
            <span className={cn("flex items-center gap-2 text-[11px] font-bold", hasToday ? "text-success" : "text-muted-foreground")}>
              <Ti name="ti-target" />الخطة القرآنية
              {linkedPlan?.progress && (
                <span className="rounded-full bg-success px-2 text-[10px] leading-4 text-white tabular-nums">
                  {linkedPlan.progress.percent}%
                </span>
              )}
            </span>
            {linkedPlan && <Ti name={`ti-chevron-${planOpen ? "up" : "down"}`} className="text-[13px] text-muted-foreground" />}
          </div>

          {linkedPlan && planOpen && (
            <div className="mt-2">
              <div className="break-words text-xs font-bold text-foreground">{linkedPlan.name}</div>

              {linkedPlan.progress && (
                <div className="my-1.5">
                  <NdProgress pct={linkedPlan.progress.percent} variant="success" />
                  <div className="mt-1 text-[10px] text-muted-foreground">
                    {linkedPlan.juzProgress
                      ? `${linkedPlan.juzProgress.completed} / ${linkedPlan.juzProgress.total} جزء`
                      : ""}
                    {" · "}{linkedPlan.progress.completed} / {linkedPlan.progress.total} يوم
                  </div>
                </div>
              )}

              <div className="mt-0.5 text-[11px] text-muted-foreground">
                {linkedPlan.todayAssignments.length > 0 ? linkedPlan.todayAssignments.map((entry, idx) => {
                  if (!isSlice(entry)) {
                    return (
                      <div key={idx} className={cn(idx > 0 && "mt-1")}>
                        مقرَّر اليوم{linkedPlan.todayAssignments.length > 1 ? ` (${entry.type})` : ""}: ورد حر — يُسجَّل في الحلقة
                      </div>
                    );
                  }
                  const a = orientSlice(entry, segmentReversed(linkedPlan, entry.type));
                  return (
                  <div key={idx} className={cn(idx > 0 && "mt-1")}>
                    مقرَّر اليوم{linkedPlan.todayAssignments.length > 1 ? ` (${entry.type})` : ""}: {surahName(a.surahStart)} : {a.ayahStart}
                    {" — "}
                    {surahName(a.surahEnd)} : {a.ayahEnd}
                    {" "}(صفحة {a.pageStart}
                    {a.pageEnd !== a.pageStart ? ` - ${a.pageEnd}` : ""})
                  </div>
                  );
                }) : "لا يوجد جزء مخصص لليوم"}
              </div>
            </div>
          )}

          {!linkedPlan && (
            <p className="mt-1.5 mb-0 text-[11px] text-muted-foreground">لا توجد خطة حفظ مرتبطة بهذا المسار</p>
          )}
        </div>

        {t.isOnline && t.meetLink && (
          <a
            href={t.meetLink} target="_blank" rel="noreferrer"
            onClick={(e) => e.stopPropagation()}
            className="mt-2.5 inline-flex items-center gap-1.5 rounded-lg border border-info/20 bg-info-soft px-3 py-1.5 text-xs font-semibold text-info no-underline"
          >
            <Ti name="ti-video" /> انضم للجلسة
          </a>
        )}
      </div>)}
    </div>
  );
}

function InfoRow({ icon, label, val, span }: { icon: string; label: string; val: string; span?: boolean }) {
  return (
    <div className={cn("flex min-w-0 items-start gap-1.5", span && "col-span-full")}>
      <Ti name={icon} className="mt-0.5 shrink-0 text-gold-ink" />
      <div className="min-w-0">
        <div className="text-[10px] leading-none text-muted-foreground">{label}</div>
        <div className="mt-1 break-words font-semibold text-foreground">{val}</div>
      </div>
    </div>
  );
}

const SECTION_TONE = {
  success: { bar: "bg-success", pill: "bg-success-soft text-success" },
  warning: { bar: "bg-warning", pill: "bg-warning-soft text-warning" },
  neutral: { bar: "bg-muted-foreground/40", pill: "bg-surface-2 text-muted-foreground" },
};

function SectionHeader({ label, count, tone }: { label: string; count: number; tone: keyof typeof SECTION_TONE }) {
  const s = SECTION_TONE[tone];
  return (
    <div className="mb-3.5 flex items-center gap-2.5">
      <span className={cn("h-[18px] w-1 rounded-full", s.bar)} />
      <span className="text-[13px] font-extrabold">{label}</span>
      <span className={cn("rounded-full px-2 py-0.5 text-[11px] font-bold tabular-nums", s.pill)}>{count}</span>
    </div>
  );
}
