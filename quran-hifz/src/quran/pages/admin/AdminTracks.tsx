import { useMemo, useState, type CSSProperties } from "react";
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
import { Badge } from "../../components/common/Badge";
import { Card } from "../../components/common/Card";
import { Pagination } from "../../components/common/Pagination";
import { SkeletonCardGrid } from "../../components/common/Skeleton";
import { TrackStudentsPanel } from "../../components/common/TrackStudentsPanel";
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
const AVATAR_COLORS = [
  { bg: "var(--green-pale)", fg: "var(--green)" },
  { bg: "var(--gold-pale)",  fg: "#92400e" },
  { bg: "#eff6ff",           fg: "#1d4ed8" },
  { bg: "#fde8f0",           fg: "#9d174d" },
];

type Modal =
  | null
  | { mode: "students"; item: Track };

/* ─── overlay / dialog styles ─────────────────────────────── */
const OVERLAY: CSSProperties = {
  position: "fixed", inset: 0, zIndex: 1000,
  background: "rgba(0,0,0,0.5)", backdropFilter: "blur(2px)",
  display: "flex", alignItems: "center", justifyContent: "center", padding: 16,
};
const DIALOG: CSSProperties = {
  background: "var(--surface)", borderRadius: 16, width: "100%",
  maxHeight: "92vh", overflowY: "auto",
  boxShadow: "0 20px 60px rgba(0,0,0,0.25)",
};

/* ─── status config ──────────────────────────────────────── */
const STATUS_CFG = {
  active:   { label: "نشط",    tone: "green" as const, color: "var(--green)",  bg: "var(--green-pale)", bar: "linear-gradient(90deg,var(--green),var(--green2))" },
  upcoming: { label: "قادم",   tone: "gold"  as const, color: "#d97706",       bg: "var(--gold-pale)",  bar: "linear-gradient(90deg,#f59e0b,#fbbf24)" },
  ended:    { label: "منتهي",  tone: "gray"  as const, color: "var(--text3)",  bg: "var(--cream)",      bar: "var(--border)" },
};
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
        <div style={{ textAlign: "center", padding: "56px 0" }}>
          <div style={{
            width: 72, height: 72, borderRadius: 18,
            background: "var(--green-pale)", color: "var(--green)",
            display: "flex", alignItems: "center", justifyContent: "center",
            fontSize: 32, margin: "0 auto 16px",
          }}>
            <i className="ti ti-calendar-event" />
          </div>
          <p style={{ margin: 0, fontSize: 15, fontWeight: 700, color: "var(--text)" }}>لا توجد مسارات بعد</p>
          <p style={{ margin: "6px 0 20px", fontSize: 13, color: "var(--text3)" }}>أضف أول مسار</p>
          {!readOnly && (
            <button className="topbar-btn btn-primary" style={{ padding: "10px 24px" }} onClick={openAdd}>
              <i className="ti ti-plus" /> مسار جديد
            </button>
          )}
        </div>
      )}

      {!isLoading && tracks.length > 0 && (
        <Card>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 10, alignItems: "center" }}>
            <div style={{ position: "relative", flex: "1 1 240px" }}>
              <i className="ti ti-search" style={{ position: "absolute", right: 12, top: "50%", transform: "translateY(-50%)", color: "var(--text3)", pointerEvents: "none" }} />
              <input
                className="form-input"
                style={{ width: "100%", paddingRight: 36 }}
                placeholder="ابحث باسم المسار أو المسجد أو المعلم..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                aria-label="بحث في المسارات"
              />
            </div>
            <select className="form-input" style={{ flex: "0 1 170px" }} value={masjidFilter} onChange={(e) => setMasjidFilter(e.target.value)} aria-label="تصفية حسب المسجد">
              <option value="">كل المساجد</option>
              {options.masajid.map((m) => <option key={m} value={m}>{m}</option>)}
            </select>
            <select className="form-input" style={{ flex: "0 1 170px" }} value={teacherFilter} onChange={(e) => setTeacherFilter(e.target.value)} aria-label="تصفية حسب المعلم">
              <option value="">كل المعلمين</option>
              {options.teachers.map(([id, name]) => <option key={id} value={id}>{name}</option>)}
            </select>
            <select className="form-input" style={{ flex: "0 1 150px" }} value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)} aria-label="تصفية حسب النوع">
              <option value="">كل الأنواع</option>
              {options.types.map((ty) => <option key={ty} value={ty}>{ty}</option>)}
            </select>
            <select className="form-input" style={{ flex: "0 1 130px" }} value={modeFilter} onChange={(e) => setModeFilter(e.target.value as typeof modeFilter)} aria-label="حضوري أو أونلاين">
              <option value="">حضوري وأونلاين</option>
              <option value="onsite">حضوري</option>
              <option value="online">أونلاين</option>
            </select>
            <select className="form-input" style={{ flex: "0 1 130px" }} value={statusFilter} onChange={(e) => setStatusFilter(e.target.value as typeof statusFilter)} aria-label="تصفية حسب الحالة">
              <option value="">كل الحالات</option>
              <option value="active">نشط</option>
              <option value="upcoming">قادم</option>
              <option value="ended">منتهي</option>
            </select>
            {isFiltered && (
              <button type="button" className="topbar-btn btn-ghost" onClick={clearFilters}>
                <i className="ti ti-x" /> مسح ({filtered.length} من {tracks.length})
              </button>
            )}
          </div>
        </Card>
      )}

      {!isLoading && tracks.length > 0 && filtered.length === 0 && (
        <div style={{ textAlign: "center", padding: "40px 0", color: "var(--text3)", fontSize: 14 }}>
          <i className="ti ti-search-off" style={{ fontSize: 28, display: "block", marginBottom: 8 }} />
          لا توجد مسارات مطابقة للبحث
        </div>
      )}

      {!isLoading && tracks.length > 0 && (
        <div style={{ display: "flex", flexDirection: "column", gap: 32, marginTop: 16 }}>
          {active.length > 0 && (
            <section>
              <SectionHeader label="المسارات النشطة" count={countOf("active")} color="var(--green)" />
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(270px,1fr))", gap: 12, alignItems: "start" }}>
                {active.map((t) => (
                  <TrackCard key={t._id} t={t} onManageStudents={openStudents} onEdit={openEdit} onDelete={setDeleteId} onOpen={openDetail} readOnly={readOnly} />
                ))}
              </div>
            </section>
          )}
          {upcoming.length > 0 && (
            <section>
              <SectionHeader label="المسارات القادمة" count={countOf("upcoming")} color="#d97706" />
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(270px,1fr))", gap: 12, alignItems: "start" }}>
                {upcoming.map((t) => (
                  <TrackCard key={t._id} t={t} onManageStudents={openStudents} onEdit={openEdit} onDelete={setDeleteId} onOpen={openDetail} readOnly={readOnly} />
                ))}
              </div>
            </section>
          )}
          {ended.length > 0 && (
            <section>
              <SectionHeader label="المسارات المنتهية" count={countOf("ended")} color="var(--text3)" />
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(270px,1fr))", gap: 12, alignItems: "start", opacity: 0.75 }}>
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
          <div style={OVERLAY} onClick={() => setModal(null)}>
            <div style={{ ...DIALOG, maxWidth: 500 }} onClick={(e) => e.stopPropagation()}>
              <div style={{
                display: "flex", justifyContent: "space-between", alignItems: "flex-start",
                padding: "18px 22px 14px", borderBottom: "1px solid var(--border)",
              }}>
                <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                  <div style={{ width: 34, height: 34, borderRadius: 9, background: "var(--green-pale)", color: "var(--green)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 15 }}>
                    <i className="ti ti-users" />
                  </div>
                  <div>
                    <h3 style={{ margin: 0, fontSize: 14, fontWeight: 800, color: "var(--text)" }}>إدارة طلاب المسار</h3>
                    <p style={{ margin: 0, fontSize: 12, color: "var(--text2)" }}>{track.title}</p>
                  </div>
                </div>
                <button className="topbar-btn btn-ghost" style={{ padding: "5px 8px" }} onClick={() => setModal(null)}>
                  <i className="ti ti-x" />
                </button>
              </div>

              <div style={{ padding: "16px 22px" }}>
                <TrackStudentsPanel track={track} />

                <button
                  className="topbar-btn btn-ghost"
                  style={{ width: "100%", justifyContent: "center", marginTop: 16, padding: 10 }}
                  onClick={() => setModal(null)}
                >إغلاق</button>
              </div>
            </div>
          </div>
        );
      })()}

      {/* ════════ DELETE CONFIRM ════════ */}
      {deleteId && (() => {
        const target = tracks.find((t) => t._id === deleteId);
        const confirmMatches = archiveConfirmText.trim() === (target?.title ?? "").trim() && !!target?.title;
        return (
          <div style={OVERLAY} onClick={closeDeleteDialog}>
            <div style={{ ...DIALOG, maxWidth: 380, padding: "28px 24px" }} onClick={(e) => e.stopPropagation()}>
              {!needsArchive ? (
                <>
                  <div style={{ textAlign: "center", marginBottom: 22 }}>
                    <div style={{
                      width: 56, height: 56, borderRadius: 14,
                      background: "#fef2f2", color: "#ef4444",
                      display: "flex", alignItems: "center", justifyContent: "center",
                      fontSize: 26, margin: "0 auto 14px",
                    }}>
                      <i className="ti ti-trash" />
                    </div>
                    <h3 style={{ margin: "0 0 8px", fontSize: 16, fontWeight: 800, color: "var(--text)" }}>حذف المسار</h3>
                    <p style={{ margin: 0, fontSize: 13, color: "var(--text2)" }}>سيُحذف المسار وينتقل إلى المسودات، ولا يمكن استرجاعه من التطبيق.</p>
                  </div>
                  <div style={{ display: "flex", gap: 10 }}>
                    <button
                      className="topbar-btn btn-primary"
                      style={{ flex: 1, justifyContent: "center", background: "#ef4444", borderColor: "#ef4444", padding: 11 }}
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
                      <i className="ti ti-trash" />
                      {deleteTrack.isPending ? "جارٍ الحذف..." : "حذف"}
                    </button>
                    <button className="topbar-btn btn-ghost" style={{ padding: "11px 20px" }} onClick={closeDeleteDialog}>إلغاء</button>
                  </div>
                </>
              ) : (
                <>
                  <div style={{ textAlign: "center", marginBottom: 18 }}>
                    <div style={{
                      width: 56, height: 56, borderRadius: 14,
                      background: "#fffbeb", color: "#b45309",
                      display: "flex", alignItems: "center", justifyContent: "center",
                      fontSize: 26, margin: "0 auto 14px",
                    }}>
                      <i className="ti ti-archive" />
                    </div>
                    <h3 style={{ margin: "0 0 8px", fontSize: 16, fontWeight: 800, color: "var(--text)" }}>لا يمكن حذف هذا المسار نهائياً</h3>
                    <p style={{ margin: "0 0 10px", fontSize: 13, color: "var(--text2)" }}>
                      يوجد سجلات تاريخية مرتبطة به (حضور، تقييمات، واجبات...). يمكنك بدلاً من ذلك <b>أرشفته</b>: يختفي من كل مكان في التطبيق نهائياً، لكن سجلاته التاريخية تبقى محفوظة. لا يمكن التراجع عن هذا الإجراء.
                    </p>
                    <p style={{ margin: 0, fontSize: 12.5, color: "var(--text2)" }}>
                      للتأكيد، اكتب اسم المسار: <b>{target?.title}</b>
                    </p>
                  </div>
                  <input
                    className="form-input"
                    style={{ marginBottom: 14, textAlign: "center" }}
                    value={archiveConfirmText}
                    onChange={(e) => setArchiveConfirmText(e.target.value)}
                    placeholder={target?.title}
                  />
                  <div style={{ display: "flex", gap: 10 }}>
                    <button
                      className="topbar-btn btn-primary"
                      style={{ flex: 1, justifyContent: "center", background: "#b45309", borderColor: "#b45309", padding: 11 }}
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
                      <i className="ti ti-archive" />
                      {deleteTrack.isPending ? "جارٍ الأرشفة..." : "أرشفة نهائياً"}
                    </button>
                    <button className="topbar-btn btn-ghost" style={{ padding: "11px 20px" }} onClick={closeDeleteDialog}>إلغاء</button>
                  </div>
                </>
              )}
            </div>
          </div>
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
  const barClr   = pct >= 90 ? "#ef4444" : pct >= 70 ? "#f59e0b" : "var(--green)";

  const { data: linkedPlans = [] } = useQuranPlans({ track: t._id });
  const linkedPlan = linkedPlans[0];
  const [planOpen, setPlanOpen] = useState(false);
  const [expanded, setExpanded] = useState(false);

  function getName(v: unknown): string {
    if (v && typeof v === "object" && "name" in v) return (v as { name: string }).name;
    return typeof v === "string" ? v : "";
  }

  return (
    <div
      className="track-card"
      role="button"
      tabIndex={0}
      onClick={() => onOpen(t)}
      onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onOpen(t); } }}
      style={{ cursor: "pointer" }}
    >
      <div style={{ height: 4, background: cfg.bar }} />

      <div style={{ padding: "12px 14px" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 8 }}>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 6, flex: 1 }}>
            <Badge tone={cfg.tone}>{cfg.label}</Badge>
            <span style={{
              fontSize: 11, background: cfg.bg, color: cfg.color,
              borderRadius: 6, padding: "2px 9px", fontWeight: 600,
            }}>{t.type}</span>
            {t.isOnline
              ? <span style={{ fontSize: 11, background: "#eff6ff", color: "#1d4ed8", borderRadius: 6, padding: "2px 9px", fontWeight: 600 }}>
                  <i className="ti ti-wifi" style={{ marginLeft: 3 }} />أونلاين
                </span>
              : <span style={{ fontSize: 11, background: "var(--cream)", color: "var(--text2)", borderRadius: 6, padding: "2px 9px" }}>
                  <i className="ti ti-building-arch" style={{ marginLeft: 3 }} />حضوري
                </span>
            }
          </div>
          {!readOnly && (
            <div style={{ display: "flex", gap: 6, flexShrink: 0 }}>
              <button
                className="topbar-btn btn-ghost"
                style={{ padding: "5px 11px", fontSize: 12, color: "var(--green)", borderColor: "rgba(26,92,42,0.25)" }}
                onClick={(e) => { e.stopPropagation(); onManageStudents(t); }}
              >
                <i className="ti ti-users" />
                {enrolled > 0 && (
                  <span style={{ background: "var(--green)", color: "#fff", borderRadius: 99, fontSize: 10, fontWeight: 700, padding: "1px 6px", marginRight: 4 }}>
                    {enrolled}
                  </span>
                )}
              </button>
              <button className="topbar-btn btn-ghost" style={{ padding: "5px 11px", fontSize: 12 }} onClick={(e) => { e.stopPropagation(); onEdit(t); }}>
                <i className="ti ti-pencil" />
              </button>
              <button
                className="topbar-btn btn-ghost"
                style={{ padding: "5px 11px", fontSize: 12, color: "#ef4444", borderColor: "rgba(239,68,68,0.25)" }}
                onClick={(e) => { e.stopPropagation(); onDelete(t._id); }}
              >
                <i className="ti ti-trash" />
              </button>
            </div>
          )}
        </div>

        <h3 style={{ margin: "8px 0 6px", fontSize: 15, fontWeight: 800, color: "var(--text)" }}>{t.title}</h3>

        {/* Compact summary — the full card is one click on «التفاصيل» away. */}
        <div style={{ display: "flex", flexWrap: "wrap", gap: "4px 12px", fontSize: 12, color: "var(--text2)" }}>
          <span><i className={`ti ${t.isOnline ? "ti-video" : "ti-map-pin"}`} style={{ marginLeft: 4, color: "var(--text3)" }} />{t.isOnline ? "أونلاين" : getName(t.masjid) || "—"}</span>
          {t.timeSlot && <span><i className="ti ti-clock" style={{ marginLeft: 4, color: "var(--text3)" }} />{t.timeSlot}</span>}
          <span>
            <i className="ti ti-user" style={{ marginLeft: 4, color: "var(--text3)" }} />
            {t.teachers.length ? t.teachers.map(getTeacherName).join("، ") : "لا يوجد معلم"}
          </span>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 8, marginTop: 10 }}>
          <div style={{ flex: 1, height: 5, background: "var(--border)", borderRadius: 99, overflow: "hidden" }}>
            <div style={{ height: "100%", width: `${pct}%`, background: barClr, borderRadius: 99, transition: "width .4s" }} />
          </div>
          <span style={{ fontSize: 11, fontWeight: 700, color: barClr, whiteSpace: "nowrap" }}>{enrolled} / {t.maxStudents} طالب</span>
          {linkedPlan?.progress && (
            <span style={{ fontSize: 10, background: "var(--green)", color: "#fff", borderRadius: 99, padding: "1px 8px", fontWeight: 700 }}>
              {linkedPlan.progress.percent}%
            </span>
          )}
        </div>

        <button
          type="button"
          className="topbar-btn btn-ghost"
          aria-expanded={expanded}
          onClick={(e) => { e.stopPropagation(); setExpanded((o) => !o); }}
          style={{ marginTop: 10, width: "100%", justifyContent: "center", padding: "5px 10px", fontSize: 12 }}
        >
          {expanded ? "إخفاء التفاصيل" : "التفاصيل"}
          <i className={`ti ti-chevron-${expanded ? "up" : "down"}`} />
        </button>

        {expanded && (<div style={{ marginTop: 12 }}>
        <div className="grid-collapse" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "8px 16px", fontSize: 12, color: "var(--text2)", marginBottom: 12 }}>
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

        <div style={{ marginBottom: 12 }}>
          <div style={{ fontSize: 11, color: "var(--text3)", marginBottom: 6, fontWeight: 600 }}>المعلمون</div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
            {t.teachers.map((tc, i) => {
              const c = AVATAR_COLORS[i % AVATAR_COLORS.length];
              return (
                <div key={getTeacherId(tc)} style={{
                  display: "flex", alignItems: "center", gap: 6,
                  background: c.bg, color: c.fg,
                  borderRadius: 99, padding: "4px 10px 4px 4px", fontSize: 12, fontWeight: 600,
                }}>
                  <div style={{
                    width: 22, height: 22, borderRadius: "50%",
                    background: c.fg, color: "#fff",
                    display: "flex", alignItems: "center", justifyContent: "center",
                    fontSize: 9, fontWeight: 800,
                  }}>
                    {avatarInitials(getTeacherName(tc))}
                  </div>
                  {getTeacherName(tc)}
                </div>
              );
            })}
            {t.teachers.length === 0 && (
              <span style={{ fontSize: 12, color: "var(--text3)" }}>— لا يوجد معلم —</span>
            )}
          </div>
        </div>

        <div style={{
          marginTop: 12, borderRadius: 10, padding: "10px 12px",
          background: linkedPlan?.todayAssignments && linkedPlan.todayAssignments.length > 0 ? "var(--green-pale)" : "var(--cream)",
        }}>
          <div
            onClick={(e) => { e.stopPropagation(); linkedPlan && setPlanOpen((o) => !o); }}
            style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 8, cursor: linkedPlan ? "pointer" : "default" }}
          >
            <span style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 11, fontWeight: 700, color: linkedPlan?.todayAssignments && linkedPlan.todayAssignments.length > 0 ? "var(--green)" : "var(--text3)" }}>
              <i className="ti ti-target" />الخطة القرآنية
              {linkedPlan?.progress && (
                <span style={{ background: "var(--green)", color: "#fff", borderRadius: 99, padding: "1px 8px", fontSize: 10 }}>
                  {linkedPlan.progress.percent}%
                </span>
              )}
            </span>
            {linkedPlan && <i className={`ti ti-chevron-${planOpen ? "up" : "down"}`} style={{ fontSize: 13, color: "var(--text3)" }} />}
          </div>

          {linkedPlan && planOpen && (
            <div style={{ marginTop: 8 }}>
              <div style={{ fontSize: 12, fontWeight: 700, color: "var(--text)" }}>{linkedPlan.name}</div>

              {linkedPlan.progress && (
                <div style={{ margin: "6px 0" }}>
                  <div className="progress-bar">
                    <div className="progress-fill" style={{ width: `${linkedPlan.progress.percent}%` }} />
                  </div>
                  <div style={{ fontSize: 10, color: "var(--text3)", marginTop: 3 }}>
                    {linkedPlan.juzProgress
                      ? `${linkedPlan.juzProgress.completed} / ${linkedPlan.juzProgress.total} جزء`
                      : ""}
                    {" · "}{linkedPlan.progress.completed} / {linkedPlan.progress.total} يوم
                  </div>
                </div>
              )}

              <div style={{ fontSize: 11, color: "var(--text2)", marginTop: 2 }}>
                {linkedPlan.todayAssignments.length > 0 ? linkedPlan.todayAssignments.map((entry, idx) => {
                  if (!isSlice(entry)) {
                    return (
                      <div key={idx} style={{ marginTop: idx > 0 ? 4 : 0 }}>
                        مقرَّر اليوم{linkedPlan.todayAssignments.length > 1 ? ` (${entry.type})` : ""}: ورد حر — يُسجَّل في الحلقة
                      </div>
                    );
                  }
                  const a = orientSlice(entry, segmentReversed(linkedPlan, entry.type));
                  return (
                  <div key={idx} style={{ marginTop: idx > 0 ? 4 : 0 }}>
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
            <p style={{ margin: "6px 0 0", fontSize: 11, color: "var(--text3)" }}>لا توجد خطة حفظ مرتبطة بهذا المسار</p>
          )}
        </div>

        {t.isOnline && t.meetLink && (
          <a
            href={t.meetLink} target="_blank" rel="noreferrer"
            onClick={(e) => e.stopPropagation()}
            style={{
              marginTop: 10, display: "inline-flex", alignItems: "center", gap: 6,
              fontSize: 12, color: "#1d4ed8", background: "#eff6ff",
              padding: "6px 12px", borderRadius: 8, border: "1px solid rgba(29,78,216,0.2)",
              textDecoration: "none", fontWeight: 600,
            }}
          >
            <i className="ti ti-video" /> انضم للجلسة
          </a>
        )}
        </div>)}
      </div>
    </div>
  );
}

function InfoRow({ icon, label, val, span }: { icon: string; label: string; val: string; span?: boolean }) {
  return (
    <div style={{ display: "flex", alignItems: "flex-start", gap: 6, gridColumn: span ? "1 / -1" : undefined }}>
      <i className={`ti ${icon}`} style={{ color: "var(--green)", marginTop: 1, flexShrink: 0 }} />
      <div>
        <div style={{ fontSize: 10, color: "var(--text3)", lineHeight: 1 }}>{label}</div>
        <div style={{ fontWeight: 600, color: "var(--text)", marginTop: 1 }}>{val}</div>
      </div>
    </div>
  );
}

function SectionHeader({ label, count, color }: { label: string; count: number; color: string }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 14 }}>
      <div style={{ width: 4, height: 18, borderRadius: 2, background: color }} />
      <span style={{ fontSize: 13, fontWeight: 800, color: "var(--text)" }}>{label}</span>
      <span style={{
        fontSize: 11, fontWeight: 700, padding: "2px 8px", borderRadius: 99,
        background: color + "22", color,
      }}>{count}</span>
    </div>
  );
}
