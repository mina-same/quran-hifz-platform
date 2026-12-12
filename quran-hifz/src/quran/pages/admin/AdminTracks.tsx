import { useMemo, useState } from "react";
import { FormSheet } from "../../components/common/FormSheet";
import { TrackFormSheet } from "./TrackFormSheet";
import { useTopbar } from "../../context/useTopbar";
import { usePortal } from "../../context/PortalContext";
import {
  useTracks, useDeleteTrack,
  TRACK_DETAIL_ID_KEY,
  type Track, type TrackTeacher,
} from "../../api/tracks";
import { matchesGenderScope } from "../../lib/genderScope";
import { Pagination } from "../../components/common/Pagination";
import { TrackStudentsPanel } from "../../components/common/TrackStudentsPanel";
import { NdButton, NdEmpty, NdInput, NdModal, NdSkeleton, Ti } from "@/redesign/components";
import { Sheet, SheetContent } from "@/components/ui/sheet";
import { toast } from "sonner";
import { GRID, ONLINE_GROUP, getTeacherId, getTeacherName } from "./tracks/helpers";
import { TracksSummary } from "./tracks/TracksSummary";
import { TracksFilterBar } from "./tracks/TracksFilterBar";
import { MasjidGroup } from "./tracks/MasjidGroup";
import { TrackPanel } from "./tracks/TrackPanel";

type Modal =
  | null
  | { mode: "students"; item: Track };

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
  // Add/edit open in the left side panel; `n` remounts it so each opening starts fresh.
  const [trackForm, setTrackForm] = useState<{ track: Track | null; n: number } | null>(null);
  function openAdd() {
    setTrackForm((p) => ({ track: null, n: (p?.n ?? 0) + 1 }));
  }
  function openEdit(item: Track) {
    setTrackForm((p) => ({ track: item, n: (p?.n ?? 0) + 1 }));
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
          <TracksSummary tracks={tracks} />

          <TracksFilterBar
            search={search} setSearch={setSearch}
            masjidFilter={masjidFilter} setMasjidFilter={setMasjidFilter}
            teacherFilter={teacherFilter} setTeacherFilter={setTeacherFilter}
            typeFilter={typeFilter} setTypeFilter={setTypeFilter}
            modeFilter={modeFilter} setModeFilter={setModeFilter}
            statusFilter={statusFilter} setStatusFilter={setStatusFilter}
            options={options} isFiltered={isFiltered} clearFilters={clearFilters}
            filtered={filtered} tracks={tracks}
          />

          {filtered.length === 0 ? (
            <div className="rounded-2xl border border-border bg-card">
              <NdEmpty icon="ti-search-off">لا توجد مسارات مطابقة للبحث</NdEmpty>
            </div>
          ) : (
            <div className="flex flex-col gap-7">
              {groupList.map(([key, rows]) => (
                <MasjidGroup
                  key={key}
                  groupKey={key}
                  rows={rows}
                  groupTotals={groupTotals}
                  openDetail={openDetail}
                  setSelectedId={setSelectedId}
                />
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

      {trackForm && (
        <TrackFormSheet key={trackForm.n} track={trackForm.track} onClose={() => setTrackForm(null)} />
      )}

      {/* ════════ STUDENTS MODAL — quick roster access from the list; the
          create/edit panel (TrackFormSheet) offers the same panel once a track
          exists, for adding students in the same flow. ════════ */}
      {modal?.mode === "students" && (() => {
        const track = tracks.find((t) => t._id === modal.item._id) ?? modal.item;
        return (
          <FormSheet
            open
            onOpenChange={(o) => !o && setModal(null)}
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
          </FormSheet>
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
              <p className="m-0 text-sm text-muted-foreground">سيُحذف المسار وينتقل إلى المسودات، ولا يمكن استرجاعه من التطبيق.</p>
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
