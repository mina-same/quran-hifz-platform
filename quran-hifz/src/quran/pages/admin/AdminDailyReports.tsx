import { useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { useTopbar } from "../../context/useTopbar";
import { useTracks, type Track } from "../../api/tracks";
import { useDailyReports, type DailyReport } from "../../api/daily-reports";
import { DailyReportCard, DailyReportCombinedCard, DailyReportSheet } from "../../components/common/DailyReportCard";
import { ScopeTabs } from "../../components/common/ScopeTabs";
import { ReportChangesBox } from "../../components/common/ReportChangesBox";
import { Modal } from "../../components/common/Modal";
import { Alert } from "../../components/common/Alert";
import { downloadReportPdf, gregorianAr, hijriDate, shiftDay, todayKey, weekdayAr } from "../../lib/dailyReport";
import { toAr } from "../../../lib/format";
import { cn } from "@/lib/utils";
import { NdEmpty } from "@/redesign/components";

function masjidOf(t: Track): { id: string; name: string } {
  return typeof t.masjid === "string" ? { id: t.masjid, name: "" } : { id: t.masjid._id, name: t.masjid.name };
}

function teacherNamesOf(t: Track): string[] {
  return t.teachers.flatMap((x) => (typeof x === "string" || !x.name ? [] : [x.name]));
}

const COUNT_PILL = "rounded-full px-2 py-0.5 tabular-nums";

/** One line per report — opens the full sheet on click. */
function ReportSummary({ report: r, onOpen }: { report: DailyReport; onOpen: () => void }) {
  return (
    <button
      type="button"
      className="flex min-w-0 flex-col gap-2 rounded-2xl border border-border bg-card px-4 py-3.5 text-start transition-[border-color,box-shadow,transform] hover:-translate-y-px hover:border-gold-400 hover:shadow-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold-400"
      onClick={onOpen}
    >
      <div className="flex items-center justify-between gap-2">
        <b className="min-w-0 truncate text-[15px] font-extrabold">{r.trackTitle}</b>
        <i className="ti ti-chevron-left text-muted-foreground" aria-hidden="true" />
      </div>
      {r.changes && (
        <span className="inline-flex w-fit items-center gap-1 rounded-full bg-secondary px-2 py-0.5 text-[11.5px] font-extrabold text-gold-ink"><i className="ti ti-alert-triangle" /> عُدّل بعد الإرسال</span>
      )}
      <div className="flex min-w-0 flex-wrap gap-x-3 gap-y-1 text-xs text-muted-foreground">
        {r.masjidName && <span className="min-w-0 truncate"><i className="ti ti-building-mosque" /> {r.masjidName}</span>}
        {r.teacherName && <span className="min-w-0 truncate"><i className="ti ti-user" /> {r.teacherName}</span>}
      </div>
      <div className="flex flex-wrap gap-1.5 text-xs font-bold">
        <span className={cn(COUNT_PILL, "bg-surface-2 font-semibold text-muted-foreground")}>الحضور {toAr(r.presentCount)}/{toAr(r.totalCount)}</span>
        <span className={cn(COUNT_PILL, "bg-secondary text-gold-ink", !r.struggling.length && "opacity-45")}>⚠️ {toAr(r.struggling.length)}</span>
        <span className={cn(COUNT_PILL, "bg-danger-soft text-danger", !r.absent.length && "opacity-45")}>❌ {toAr(r.absent.length)}</span>
        <span className={cn(COUNT_PILL, "bg-info-soft text-info", !r.excused.length && "opacity-45")}>🙋 {toAr(r.excused.length)}</span>
      </div>
    </button>
  );
}

const TILE = "flex min-w-0 flex-col gap-0.5 rounded-2xl border border-border bg-card p-4";

/**
 * «التقارير اليومية» — the supervisor's / admin's view of the reports teachers
 * send after each session, by date. Supervisor scoping (gender) happens on the
 * server for both the reports and the track list.
 */
export function AdminDailyReports() {
  const today = todayKey();
  const [date, setDate] = useState(today);
  const [masjid, setMasjid] = useState("");
  const [teacher, setTeacher] = useState("");
  const [openId, setOpenId] = useState<string | null>(null);
  // Only meaningful with a teacher picked: their reports side by side, or merged into one sheet.
  const [view, setView] = useState<"split" | "combined">("split");
  const { data: reports = [], isLoading, isError, error } = useDailyReports({ date });
  const { data: tracks = [] } = useTracks("active");
  const allRef = useRef<HTMLDivElement>(null);
  const [pdfBusy, setPdfBusy] = useState(false);

  useTopbar("ti-report", "التقارير اليومية للحلقات");

  const masajid = useMemo(() => {
    const m = new Map<string, string>();
    for (const t of tracks) { const x = masjidOf(t); if (x.name) m.set(x.id, x.name); }
    return [...m].sort((a, b) => a[1].localeCompare(b[1], "ar"));
  }, [tracks]);

  // Reports only carry the teacher's name, so the filter keys on names.
  const teachers = useMemo(() => {
    const names = new Set<string>();
    for (const t of tracks) for (const n of teacherNamesOf(t)) names.add(n);
    for (const r of reports) if (r.teacherName) names.add(r.teacherName);
    return [...names].sort((a, b) => a.localeCompare(b, "ar"));
  }, [tracks, reports]);

  const masjidName = masajid.find(([id]) => id === masjid)?.[1];
  const visible = reports.filter((r) =>
    (!masjid || r.masjidName === masjidName) && (!teacher || r.teacherName === teacher));
  const reportedTracks = new Set(reports.map((r) => r.track));
  const missing = tracks.filter((t) =>
    !reportedTracks.has(t._id)
    && (!masjid || masjidOf(t).id === masjid)
    && (!teacher || teacherNamesOf(t).includes(teacher)));
  const combined = !!teacher && view === "combined";
  const opened = visible.find((r) => (r._id ?? r.track) === openId);

  const totals = visible.reduce(
    (a, r) => ({ s: a.s + r.struggling.length, ab: a.ab + r.absent.length, ex: a.ex + r.excused.length }),
    { s: 0, ab: 0, ex: 0 },
  );

  async function downloadAll() {
    if (!allRef.current) return;
    setPdfBusy(true);
    try {
      await downloadReportPdf(allRef.current, `التقارير-اليومية-${date}`);
    } catch {
      toast.error("تعذّر إنشاء ملف PDF");
    } finally {
      setPdfBusy(false);
    }
  }

  return (
    <>
      <div className="card flex flex-wrap items-center gap-3">
        <div className="flex min-w-0 items-center gap-1.5 max-sm:w-full">
          <button type="button" className="topbar-btn btn-ghost" onClick={() => setDate(shiftDay(date, -1))} aria-label="اليوم السابق"><i className="ti ti-chevron-right" /></button>
          <input className="form-input min-w-0 flex-1 sm:w-40! sm:flex-none" type="date" value={date} max={today} onChange={(e) => e.target.value && setDate(e.target.value)} />
          <button type="button" className="topbar-btn btn-ghost" onClick={() => setDate(shiftDay(date, 1))} disabled={date >= today} aria-label="اليوم التالي"><i className="ti ti-chevron-left" /></button>
          {date !== today && <button type="button" className="topbar-btn btn-ghost" onClick={() => setDate(today)}>اليوم</button>}
        </div>
        <div className="min-w-0 flex-1 text-sm text-muted-foreground sm:min-w-52">
          <b className="font-bold text-foreground">{weekdayAr(date)}</b> {toAr(hijriDate(date))} هـ <span className="text-muted-foreground/80">· {gregorianAr(date)}</span>
        </div>
        <select className="form-input sm:w-auto! sm:min-w-44" value={masjid} onChange={(e) => setMasjid(e.target.value)} aria-label="تصفية حسب المسجد">
          <option value="">كل المساجد</option>
          {masajid.map(([id, name]) => <option key={id} value={id}>{name}</option>)}
        </select>
        <select className="form-input sm:w-auto! sm:min-w-44" value={teacher} onChange={(e) => setTeacher(e.target.value)} aria-label="تصفية حسب المعلم">
          <option value="">كل المعلمين</option>
          {teachers.map((n) => <option key={n} value={n}>{n}</option>)}
        </select>
        {teacher && (
          <ScopeTabs
            value={view}
            onChange={(v) => setView(v as "split" | "combined")}
            options={[
              { value: "split", label: "كل تقرير منفصل", icon: "ti-layout-grid" },
              { value: "combined", label: "تقرير مجمّع", icon: "ti-file-text" },
            ]}
          />
        )}
        {visible.length > 0 && !combined && (
          <button type="button" className="topbar-btn btn-ghost" onClick={downloadAll} disabled={pdfBusy}>
            <i className={`ti ${pdfBusy ? "ti-loader-2 inline-block animate-spin" : "ti-file-type-pdf"}`} /> تحميل الكل PDF
          </button>
        )}
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className={TILE}><b className="text-2xl font-extrabold text-brand tabular-nums">{toAr(visible.length)}</b><span className="text-xs text-muted-foreground">تقرير مُرسل من {toAr(visible.length + missing.length)} حلقة</span></div>
        <div className={cn(TILE, "border-s-4 border-s-gold-400")}><b className="text-2xl font-extrabold text-gold-ink tabular-nums">{toAr(totals.s)}</b><span className="text-xs text-muted-foreground">⚠️ متعثرون</span></div>
        <div className={cn(TILE, "border-s-4 border-s-danger")}><b className="text-2xl font-extrabold text-danger tabular-nums">{toAr(totals.ab)}</b><span className="text-xs text-muted-foreground">❌ غائبون</span></div>
        <div className={cn(TILE, "border-s-4 border-s-info")}><b className="text-2xl font-extrabold text-info tabular-nums">{toAr(totals.ex)}</b><span className="text-xs text-muted-foreground">🙋 معتذرون</span></div>
      </div>

      {isError && <Alert tone="danger">{(error as Error).message}</Alert>}

      {missing.length > 0 && (
        <div className="card">
          <b className="mb-2.5 flex items-center gap-1.5 text-sm font-extrabold text-brand"><i className="ti ti-clock-exclamation" /> لم تُرسل تقريرها بعد ({toAr(missing.length)})</b>
          <div className="flex flex-wrap gap-1.5">
            {missing.map((t) => (
              <span key={t._id} className="max-w-full truncate rounded-full bg-secondary px-2.5 py-0.5 text-xs font-semibold text-gold-ink">{t.title}{masjidOf(t).name ? ` — ${masjidOf(t).name}` : ""}</span>
            ))}
          </div>
        </div>
      )}

      {isLoading ? (
        <div className="flex items-center justify-center gap-2 rounded-2xl border border-border bg-card px-5 py-8 text-sm text-muted-foreground"><i className="ti ti-loader-2 inline-block animate-spin" /> جارٍ التحميل…</div>
      ) : visible.length === 0 ? (
        <div className="card"><NdEmpty icon="ti-report-off">لا توجد تقارير مرسلة في هذا اليوم</NdEmpty></div>
      ) : combined ? (
        <div className="mx-auto w-full max-w-[760px]">
          <DailyReportCombinedCard teacher={teacher} date={date} reports={visible} pending={missing.map((t) => t.title)} />
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
          {visible.map((r) => <ReportSummary key={r._id ?? r.track} report={r} onOpen={() => setOpenId(r._id ?? r.track)} />)}
        </div>
      )}

      {/* Full sheets, off-screen — the source for «تحميل الكل PDF». Fixed 720px width = the PDF page width. */}
      {visible.length > 0 && !combined && (
        <div className="pointer-events-none fixed top-0 -left-[10000px] flex w-[720px] flex-col gap-4" ref={allRef} aria-hidden="true">
          {visible.map((r) => <DailyReportSheet key={r._id ?? r.track} report={r} />)}
        </div>
      )}

      <Modal open={!!opened} onClose={() => setOpenId(null)} title={opened?.trackTitle} maxWidth={620}>
        {opened?.changes && <ReportChangesBox changes={opened.changes} />}
        {opened && <DailyReportCard report={opened} />}
      </Modal>
    </>
  );
}
