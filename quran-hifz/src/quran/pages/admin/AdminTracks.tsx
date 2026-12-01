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
import { TrackStudentsPanel } from "../../components/common/TrackStudentsPanel";
import {
  NdBadge, NdButton, NdCombobox, NdEmpty, NdIconInput, NdInput, NdModal, NdProgress, NdSelect, NdSkeleton, NdStatsRow, Ti,
  type NdStat,
} from "@/redesign/components";
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet";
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
const GRID = "grid grid-cols-[repeat(auto-fill,minmax(min(260px,100%),1fr))] gap-3";
/* Compact filter bar: 2-up grid on phones, one wrapping row from sm. */
const FILTER_CELL = "min-w-0 sm:w-[150px]";
const ONLINE_GROUP = "__online";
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

  /* ── summary (over all loaded tracks in scope) ── */
  const fullCount = tracks.filter((t) => (t.studentCount ?? 0) >= t.maxStudents).length;
  const stats: NdStat[] = [
    { num: String(tracks.length),                                       label: "إجمالي المسارات", icon: "ti-calendar-event" },
    { num: String(tracks.filter((t) => t.status === "active").length),  label: "نشط",              icon: "ti-player-play",  variant: "success" },
    { num: String(fullCount),                                           label: "مكتمل العدد",      icon: "ti-users",        variant: "danger" },
    { num: String(tracks.filter((t) => t.status === "ended").length),   label: "منتهي",            icon: "ti-flag",   variant: "gold" },
  ];

  /* ── group the current page by masjid (online tracks get their own group);
       header counts use the full filtered list ── */
  const groupKey = (t: Track) => (t.isOnline ? ONLINE_GROUP : masjidNameOf(t) || "—");
  const groupTotals = new Map<string, number>();
  for (const t of filtered) groupTotals.set(groupKey(t), (groupTotals.get(groupKey(t)) ?? 0) + 1);
  const groups = new Map<string, Track[]>();
  for (const t of pageRows) {
    const k = groupKey(t);
    groups.set(k, [...(groups.get(k) ?? []), t]);
  }
  const groupList = [...groups].sort(([a], [b]) =>
    a === ONLINE_GROUP ? 1 : b === ONLINE_GROUP ? -1 : a.localeCompare(b, "ar"));

  /* ── side panel (UI-only state) ── */
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const selected = selectedId ? tracks.find((t) => t._id === selectedId) ?? null : null;

  /* ════════════════════ RENDER ════════════════════════════ */
  return (
    <>
      {isLoading && (
        <div className="flex flex-col gap-4" aria-busy="true">
          <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
            {[0, 1, 2, 3].map((i) => <NdSkeleton key={i} className="h-[118px] rounded-2xl" />)}
          </div>
          <NdSkeleton className="h-14 rounded-2xl" />
          <NdSkeleton className="h-5 w-40" />
          <div className={GRID}>
            {[0, 1, 2].map((i) => <NdSkeleton key={i} className="h-[150px] rounded-2xl" />)}
          </div>
        </div>
      )}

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
        <div className="flex flex-col gap-4">
          <NdStatsRow items={stats} />

          <div className="grid grid-cols-2 items-center gap-2 rounded-2xl border border-border bg-card p-2.5 sm:flex sm:flex-wrap">
            <div className="col-span-2 min-w-0 sm:flex-[1_1_220px]">
              <NdIconInput
                icon="ti-search"
                className="w-full"
                placeholder="ابحث باسم المسار أو المسجد أو المعلم..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                aria-label="بحث في المسارات"
              />
            </div>
            <div className={FILTER_CELL} aria-label="تصفية حسب المسجد">
              <NdCombobox
                value={masjidFilter}
                onChange={setMasjidFilter}
                placeholder="كل المساجد"
                options={[{ value: "", label: "كل المساجد" }, ...options.masajid.map((m) => ({ value: m, label: m }))]}
              />
            </div>
            <div className={FILTER_CELL} aria-label="تصفية حسب المعلم">
              <NdCombobox
                value={teacherFilter}
                onChange={setTeacherFilter}
                placeholder="كل المعلمين"
                options={[{ value: "", label: "كل المعلمين" }, ...options.teachers.map(([id, name]) => ({ value: id, label: name }))]}
              />
            </div>
            <div className={FILTER_CELL} aria-label="تصفية حسب النوع">
              <NdCombobox
                value={typeFilter}
                onChange={setTypeFilter}
                placeholder="كل الأنواع"
                options={[{ value: "", label: "كل الأنواع" }, ...options.types.map((ty) => ({ value: ty, label: ty }))]}
              />
            </div>
            <div className={FILTER_CELL} aria-label="حضوري أو أونلاين">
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
            <div className={FILTER_CELL} aria-label="تصفية حسب الحالة">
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
              <NdButton variant="ghost" icon="ti-x" className="col-span-2 sm:col-span-1" onClick={clearFilters}>
                مسح ({filtered.length} من {tracks.length})
              </NdButton>
            )}
          </div>

          {filtered.length === 0 ? (
            <div className="rounded-2xl border border-border bg-card">
              <NdEmpty icon="ti-search-off">لا توجد مسارات مطابقة للبحث</NdEmpty>
            </div>
          ) : (
            <div className="flex flex-col gap-7">
              {groupList.map(([key, rows]) => (
                <section key={key} className="min-w-0">
                  <GroupHeader
                    online={key === ONLINE_GROUP}
                    label={key === ONLINE_GROUP ? "مسارات أونلاين" : key}
                    count={groupTotals.get(key) ?? rows.length}
                  />
                  <div className={GRID}>
                    {rows.map((t) => (
                      <TrackCard key={t._id} t={t} onOpen={openDetail} onDetails={(x) => setSelectedId(x._id)} />
                    ))}
                  </div>
                </section>
              ))}
              <Pagination page={curPage} pageSize={PAGE_SIZE} total={ordered.length} onChange={goToPage} />
            </div>
          )}
        </div>
      )}

      {/* ════════ DETAILS PANEL ════════ */}
      <Sheet open={!!selected} onOpenChange={(o) => !o && setSelectedId(null)}>
        <SheetContent
          side="left"
          dir="rtl"
          className="flex w-full max-w-[420px] flex-col gap-0 overflow-y-auto border-border bg-card p-0 sm:max-w-[420px] [&>button:first-child]:hidden"
        >
          {selected && (
            <TrackPanel
              t={selected}
              readOnly={readOnly}
              onClose={() => setSelectedId(null)}
              onOpen={(t) => { setSelectedId(null); openDetail(t); }}
              onManageStudents={(t) => { setSelectedId(null); openStudents(t); }}
              onEdit={(t) => { setSelectedId(null); openEdit(t); }}
              onDelete={(id) => { setSelectedId(null); setDeleteId(id); }}
            />
          )}
        </SheetContent>
      </Sheet>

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

/* ── track card (simple: title, teachers, status, enrolment) ── */
function enrolmentOf(t: Track) {
  const enrolled = t.studentCount ?? 0;
  const pct      = Math.min(100, Math.round((enrolled / t.maxStudents) * 100));
  const barVariant = pct >= 90 ? "danger" : pct >= 70 ? "gold" : "success";
  const barText    = pct >= 90 ? "text-danger" : pct >= 70 ? "text-gold-ink" : "text-success";
  return { enrolled, pct, barVariant, barText } as const;
}

function TrackCard({ t, onOpen, onDetails }: {
  t: Track;
  onOpen: (t: Track) => void;
  onDetails: (t: Track) => void;
}) {
  const cfg = STATUS_CFG[t.status];
  const { enrolled, pct, barVariant, barText } = enrolmentOf(t);

  return (
    <div
      className={cn(
        "group relative flex min-w-0 flex-col overflow-hidden rounded-2xl border border-border bg-card transition-colors hover:border-gold-400 focus-within:border-gold-400",
        t.status === "ended" && "opacity-75",
      )}
    >
      <span className={cn("absolute inset-y-0 start-0 w-1", cfg.bar)} />
      <div
        role="button"
        tabIndex={0}
        onClick={() => onOpen(t)}
        onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onOpen(t); } }}
        className="flex min-w-0 flex-1 cursor-pointer flex-col gap-2 ps-5 pe-4 pt-4 pb-3 focus-visible:outline-none"
      >
        <div className="flex min-w-0 items-start justify-between gap-2">
          <h3 className="m-0 line-clamp-2 min-w-0 break-words text-[15px] leading-snug font-extrabold">{t.title}</h3>
          <span className="shrink-0"><NdBadge tone={cfg.tone}>{cfg.label}</NdBadge></span>
        </div>
        <div className="flex min-w-0 items-center gap-1.5 text-xs text-muted-foreground">
          <Ti name="ti-user" className="shrink-0 text-gold-ink" />
          <span className="truncate">
            {t.teachers.length ? t.teachers.map(getTeacherName).join("، ") : "لا يوجد معلم"}
          </span>
        </div>
        <div className="mt-auto flex items-center gap-2 pt-1">
          <NdProgress pct={pct} variant={barVariant} className="flex-1" />
          <span className={cn("whitespace-nowrap text-[11px] font-bold tabular-nums", barText)}>{enrolled} / {t.maxStudents} طالب</span>
        </div>
      </div>
      <button
        type="button"
        onClick={() => onDetails(t)}
        className="flex items-center justify-center gap-1 border-t border-border bg-surface-2/50 py-2 text-xs font-bold text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground focus-visible:outline-none focus-visible:bg-secondary"
      >
        التفاصيل
        <Ti name="ti-layout-sidebar-left-expand" />
      </button>
    </div>
  );
}

/* ── side panel: everything the card used to expand, plus actions ── */
function TrackPanel({
  t, readOnly, onClose, onOpen, onManageStudents, onEdit, onDelete,
}: {
  t: Track;
  readOnly?: boolean;
  onClose: () => void;
  onOpen: (t: Track) => void;
  onManageStudents: (t: Track) => void;
  onEdit: (t: Track) => void;
  onDelete: (id: string) => void;
}) {
  const cfg = STATUS_CFG[t.status];
  const { enrolled, pct, barVariant, barText } = enrolmentOf(t);

  const { data: linkedPlans = [] } = useQuranPlans({ track: t._id });
  const linkedPlan = linkedPlans[0];

  function getName(v: unknown): string {
    if (v && typeof v === "object" && "name" in v) return (v as { name: string }).name;
    return typeof v === "string" ? v : "";
  }

  const hasToday = !!(linkedPlan?.todayAssignments && linkedPlan.todayAssignments.length > 0);

  return (
    <>
      {/* header */}
      <div className="sticky top-0 z-10 border-b border-border bg-card px-5 pt-5 pb-4">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0 flex-1">
            <div className="mb-2 flex flex-wrap gap-1.5">
              <NdBadge tone={cfg.tone}>{cfg.label}</NdBadge>
              <NdBadge tone={cfg.typeTone} dot={false}>{t.type}</NdBadge>
              {t.isOnline
                ? <NdBadge tone="info" dot={false}><Ti name="ti-wifi" />أونلاين</NdBadge>
                : <NdBadge tone="neutral" dot={false}><Ti name="ti-building-arch" />حضوري</NdBadge>
              }
            </div>
            <SheetTitle className="break-words text-lg leading-snug font-extrabold">{t.title}</SheetTitle>
            <SheetDescription className="mt-1 break-words text-xs">
              <Ti name={t.isOnline ? "ti-video" : "ti-map-pin"} className="ml-1 text-gold-ink" />
              {t.isOnline ? "أونلاين" : getName(t.masjid) || "—"}
            </SheetDescription>
          </div>
          <NdButton variant="ghost" size="sm" iconOnly icon="ti-x" aria-label="إغلاق" onClick={onClose} />
        </div>
      </div>

      {/* body */}
      <div className="flex flex-1 flex-col gap-5 px-5 py-4">
        <div>
          <div className="mb-1.5 flex items-center justify-between text-[11px] font-semibold text-muted-foreground">
            <span>الطلاب المسجلون</span>
            <span className={cn("font-bold tabular-nums", barText)}>{enrolled} / {t.maxStudents} طالب</span>
          </div>
          <NdProgress pct={pct} variant={barVariant} />
        </div>

        <div className="grid grid-cols-2 gap-x-4 gap-y-3 rounded-xl border border-border p-3 text-xs">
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

        <div>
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

        <div className={cn("rounded-xl px-3 py-2.5", hasToday ? "bg-success-soft" : "bg-surface-2")}>
          <span className={cn("flex items-center gap-2 text-[11px] font-bold", hasToday ? "text-success" : "text-muted-foreground")}>
            <Ti name="ti-target" />الخطة القرآنية
            {linkedPlan?.progress && (
              <span className="rounded-full bg-success px-2 text-[10px] leading-4 text-white tabular-nums">
                {linkedPlan.progress.percent}%
              </span>
            )}
          </span>

          {linkedPlan && (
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
            className="inline-flex items-center gap-1.5 self-start rounded-lg border border-info/20 bg-info-soft px-3 py-1.5 text-xs font-semibold text-info no-underline"
          >
            <Ti name="ti-video" /> انضم للجلسة
          </a>
        )}
      </div>

      {/* actions */}
      <div className="sticky bottom-0 flex flex-col gap-2 border-t border-border bg-card px-5 py-4">
        <NdButton icon="ti-arrow-left" className="w-full" onClick={() => onOpen(t)}>فتح صفحة المسار</NdButton>
        {!readOnly && (
          <div className="grid grid-cols-3 gap-2">
            <NdButton variant="outline" icon="ti-users" className="min-w-0" onClick={() => onManageStudents(t)}>الطلاب</NdButton>
            <NdButton variant="outline" icon="ti-pencil" className="min-w-0" onClick={() => onEdit(t)}>تعديل</NdButton>
            <NdButton variant="danger" icon="ti-trash" className="min-w-0" onClick={() => onDelete(t._id)}>حذف</NdButton>
          </div>
        )}
      </div>
    </>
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

function GroupHeader({ label, count, online }: { label: string; count: number; online?: boolean }) {
  return (
    <div className="mb-3 flex min-w-0 items-center gap-2.5 border-b border-border pb-2">
      <span className={cn("grid size-8 shrink-0 place-items-center rounded-lg", online ? "bg-info-soft text-info" : "bg-brand-soft text-brand")}>
        <Ti name={online ? "ti-wifi" : "ti-building-mosque"} />
      </span>
      <span className="min-w-0 truncate text-sm font-extrabold">{label}</span>
      <span className="shrink-0 rounded-full bg-surface-2 px-2 py-0.5 text-[11px] font-bold text-muted-foreground tabular-nums">{count}</span>
    </div>
  );
}
