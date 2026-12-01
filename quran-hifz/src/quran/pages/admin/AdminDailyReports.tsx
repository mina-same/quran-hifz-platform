import { useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { useTopbar } from "../../context/useTopbar";
import { useTracks, type Track } from "../../api/tracks";
import { useDailyReports, type DailyReport } from "../../api/daily-reports";
import { DailyReportCard, DailyReportCombinedCard, DailyReportSheet } from "../../components/common/DailyReportCard";
import { ScopeTabs } from "../../components/common/ScopeTabs";
import { ReportChangesBox } from "../../components/common/ReportChangesBox";
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet";
import { Alert } from "../../components/common/Alert";
import { downloadReportPdf, gregorianAr, hijriDate, shiftDay, todayKey, weekdayAr } from "../../lib/dailyReport";
import { toAr } from "../../../lib/format";
import { cn } from "@/lib/utils";
import { NdAvatar, NdBadge, NdButton, NdCombobox, NdEmpty, NdLoader, NdStatsRow } from "@/redesign/components";

function masjidOf(t: Track): { id: string; name: string } {
  return typeof t.masjid === "string" ? { id: t.masjid, name: "" } : { id: t.masjid._id, name: t.masjid.name };
}

function teacherNamesOf(t: Track): string[] {
  return t.teachers.flatMap((x) => (typeof x === "string" || !x.name ? [] : [x.name]));
}

const COUNT_PILL = "rounded-full px-2 py-0.5 tabular-nums";
const STRIP_DAYS = 14;

/** A halqa that sent its report — opens the full report in the side panel. */
function SentCard({ report: r, onOpen }: { report: DailyReport; onOpen: () => void }) {
  return (
    <button
      type="button"
      className="group relative flex min-w-0 flex-col gap-3 overflow-hidden rounded-2xl border border-border bg-card p-4 text-start transition-[border-color,box-shadow,transform] hover:-translate-y-px hover:border-gold-400 hover:shadow-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold-400"
      onClick={onOpen}
    >
      <span className="absolute inset-y-0 start-0 w-1 bg-success" aria-hidden="true" />
      <div className="flex min-w-0 items-start justify-between gap-2">
        <div className="min-w-0">
          <b className="block truncate text-[15px] font-extrabold">{r.trackTitle}</b>
          {r.masjidName && <span className="mt-0.5 block truncate text-xs text-muted-foreground"><i className="ti ti-building-mosque" /> {r.masjidName}</span>}
        </div>
        <NdBadge tone="success">أُرسل</NdBadge>
      </div>
      <div className="flex min-w-0 items-center gap-2">
        <NdAvatar name={r.teacherName || "؟"} className="size-8 shrink-0 text-xs" />
        <span className="min-w-0 truncate text-sm font-semibold">{r.teacherName || "—"}</span>
      </div>
      {r.changes && (
        <span className="inline-flex w-fit items-center gap-1 rounded-full bg-secondary px-2 py-0.5 text-[11.5px] font-extrabold text-gold-ink"><i className="ti ti-alert-triangle" /> عُدّل بعد الإرسال</span>
      )}
      <div className="flex flex-wrap items-center gap-1.5 border-t border-border pt-3 text-xs font-bold">
        <span className={cn(COUNT_PILL, "bg-surface-2 font-semibold text-muted-foreground")}>الحضور {toAr(r.presentCount)}/{toAr(r.totalCount)}</span>
        <span className={cn(COUNT_PILL, "bg-secondary text-gold-ink", !r.struggling.length && "opacity-45")}>⚠️ {toAr(r.struggling.length)}</span>
        <span className={cn(COUNT_PILL, "bg-danger-soft text-danger", !r.absent.length && "opacity-45")}>❌ {toAr(r.absent.length)}</span>
        <span className={cn(COUNT_PILL, "bg-info-soft text-info", !r.excused.length && "opacity-45")}>🙋 {toAr(r.excused.length)}</span>
        <span className="ms-auto inline-flex items-center gap-1 font-bold text-brand opacity-70 group-hover:opacity-100">عرض التقرير <i className="ti ti-chevron-left" /></span>
      </div>
    </button>
  );
}

/** A halqa with no report for the day yet. */
function MissingCard({ track: t }: { track: Track }) {
  const masjidName = masjidOf(t).name;
  const names = teacherNamesOf(t);
  return (
    <div className="relative flex min-w-0 flex-col gap-3 overflow-hidden rounded-2xl border border-dashed border-border bg-card/60 p-4">
      <span className="absolute inset-y-0 start-0 w-1 bg-danger" aria-hidden="true" />
      <div className="flex min-w-0 items-start justify-between gap-2">
        <div className="min-w-0">
          <b className="block truncate text-[15px] font-extrabold">{t.title}</b>
          {masjidName && <span className="mt-0.5 block truncate text-xs text-muted-foreground"><i className="ti ti-building-mosque" /> {masjidName}</span>}
        </div>
        <NdBadge tone="danger">لم يُرسل</NdBadge>
      </div>
      <div className="flex min-w-0 items-center gap-2">
        <NdAvatar name={names[0] || "؟"} className="size-8 shrink-0 text-xs" />
        <span className="min-w-0 truncate text-sm font-semibold text-muted-foreground">{names.length ? names.join("، ") : "—"}</span>
      </div>
      <div className="flex items-center gap-1.5 border-t border-border pt-3 text-xs font-bold text-muted-foreground">
        <i className="ti ti-clock-exclamation text-danger" /> لم تُرسل تقريرها بعد
      </div>
    </div>
  );
}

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
  // UI only: the last day shown in the calendar strip (moves by a week with the arrows).
  const [stripEnd, setStripEnd] = useState(today);
  const stripDays = Array.from({ length: STRIP_DAYS }, (_, i) => shiftDay(stripEnd, i - STRIP_DAYS + 1));

  function pickDate(d: string) {
    setDate(d);
    if (d > stripEnd || d < stripDays[0]) setStripEnd(d >= shiftDay(today, -3) ? today : shiftDay(d, 3));
  }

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
      {/* ── Date header + calendar strip ── */}
      <section className="flex min-w-0 flex-col gap-4 rounded-2xl border border-border bg-card p-4 sm:p-5">
        <div className="flex min-w-0 flex-wrap items-center justify-between gap-3">
          <div className="min-w-0">
            <b className="block text-lg font-extrabold text-foreground">{weekdayAr(date)}</b>
            <span className="block text-sm text-muted-foreground">{toAr(hijriDate(date))} هـ · {gregorianAr(date)}</span>
          </div>
          <div className="flex min-w-0 flex-wrap items-center gap-2">
            {date !== today && <NdButton variant="outline" size="sm" icon="ti-calendar-event" onClick={() => pickDate(today)}>اليوم</NdButton>}
            <input className="form-input w-40!" type="date" value={date} max={today} onChange={(e) => e.target.value && pickDate(e.target.value)} aria-label="اختر التاريخ" />
          </div>
        </div>

        <div className="flex min-w-0 items-center gap-1.5">
          <NdButton variant="ghost" iconOnly icon="ti-chevron-right" aria-label="الأسبوع السابق" onClick={() => setStripEnd(shiftDay(stripEnd, -7))} />
          <div className="flex min-w-0 flex-1 gap-1.5 overflow-x-auto pb-1 [scrollbar-width:thin]" role="listbox" aria-label="أيام التقارير">
            {stripDays.map((d) => {
              const active = d === date;
              const future = d > today;
              return (
                <button
                  key={d}
                  type="button"
                  role="option"
                  aria-selected={active}
                  disabled={future}
                  onClick={() => pickDate(d)}
                  className={cn(
                    "flex w-16 shrink-0 flex-col items-center gap-0.5 rounded-xl border px-1 py-2 transition-colors disabled:cursor-not-allowed disabled:opacity-40",
                    active ? "border-primary bg-primary text-primary-foreground shadow-sm" : "border-border bg-surface-2 text-foreground hover:border-gold-400",
                  )}
                >
                  <span className={cn("max-w-full truncate text-[11px] font-bold", active ? "text-primary-foreground/85" : "text-muted-foreground")}>{weekdayAr(d)}</span>
                  <b className="text-xl leading-tight font-extrabold tabular-nums">{toAr(Number(d.slice(8)))}</b>
                  <span className={cn("text-[10.5px] tabular-nums", active ? "text-primary-foreground/75" : "text-muted-foreground")}>{toAr(hijriDate(d).split("/").slice(0, 2).join("/"))}</span>
                  {d === today && <span className={cn("size-1.5 rounded-full", active ? "bg-primary-foreground" : "bg-primary")} aria-hidden="true" />}
                </button>
              );
            })}
          </div>
          <NdButton variant="ghost" iconOnly icon="ti-chevron-left" aria-label="الأسبوع التالي" disabled={stripEnd >= today} onClick={() => setStripEnd(shiftDay(stripEnd, 7) > today ? today : shiftDay(stripEnd, 7))} />
        </div>
      </section>

      {/* ── Filters + view + export ── */}
      <section className="flex min-w-0 flex-wrap items-center gap-2.5">
        <div className="w-full min-w-0 sm:w-[190px]" aria-label="تصفية حسب المسجد">
          <NdCombobox value={masjid} onChange={setMasjid} placeholder="كل المساجد" options={[{ value: "", label: "كل المساجد" }, ...masajid.map(([id, name]) => ({ value: id, label: name }))]} />
        </div>
        <div className="w-full min-w-0 sm:w-[190px]" aria-label="تصفية حسب المعلم">
          <NdCombobox value={teacher} onChange={setTeacher} placeholder="كل المعلمين" options={[{ value: "", label: "كل المعلمين" }, ...teachers.map((n) => ({ value: n, label: n }))]} />
        </div>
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
          <NdButton variant="outline" className="sm:ms-auto" icon={pdfBusy ? "ti-loader-2 inline-block animate-spin" : "ti-file-type-pdf"} onClick={downloadAll} disabled={pdfBusy}>
            تحميل الكل PDF
          </NdButton>
        )}
      </section>

      <NdStatsRow
        items={[
          { num: `${toAr(visible.length)}/${toAr(visible.length + missing.length)}`, label: "تقرير مُرسل من الحلقات", icon: "ti-send", variant: "success" },
          { num: toAr(totals.s), label: "⚠️ متعثرون", icon: "ti-alert-triangle", variant: "gold" },
          { num: toAr(totals.ab), label: "❌ غائبون", icon: "ti-user-x", variant: "danger" },
          { num: toAr(totals.ex), label: "🙋 معتذرون", icon: "ti-hand-stop", variant: "info" },
        ]}
      />

      {isError && <Alert tone="danger">{(error as Error).message}</Alert>}

      {/* ── Halqa cards ── */}
      {isLoading ? (
        <div className="rounded-2xl border border-border bg-card px-5 py-10"><NdLoader /></div>
      ) : combined ? (
        visible.length === 0 ? (
          <div className="rounded-2xl border border-border bg-card"><NdEmpty icon="ti-report-off">لا توجد تقارير مرسلة في هذا اليوم</NdEmpty></div>
        ) : (
          <div className="mx-auto w-full max-w-[760px]">
            <DailyReportCombinedCard teacher={teacher} date={date} reports={visible} pending={missing.map((t) => t.title)} />
          </div>
        )
      ) : visible.length === 0 && missing.length === 0 ? (
        <div className="rounded-2xl border border-border bg-card"><NdEmpty icon="ti-report-off">لا توجد تقارير مرسلة في هذا اليوم</NdEmpty></div>
      ) : (
        <section className="flex min-w-0 flex-col gap-3">
          <div className="flex flex-wrap items-center gap-2 text-sm">
            <b className="font-extrabold">الحلقات</b>
            <NdBadge tone="success">أُرسل {toAr(visible.length)}</NdBadge>
            {missing.length > 0 && <NdBadge tone="danger">لم يُرسل {toAr(missing.length)}</NdBadge>}
          </div>
          {visible.length === 0 && <p className="text-sm text-muted-foreground">لا توجد تقارير مرسلة في هذا اليوم</p>}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {visible.map((r) => <SentCard key={r._id ?? r.track} report={r} onOpen={() => setOpenId(r._id ?? r.track)} />)}
            {missing.map((t) => <MissingCard key={t._id} track={t} />)}
          </div>
        </section>
      )}

      {/* Full sheets, off-screen — the source for «تحميل الكل PDF». Fixed 720px width = the PDF page width. */}
      {visible.length > 0 && !combined && (
        <div className="pointer-events-none fixed top-0 -left-[10000px] flex w-[720px] flex-col gap-4" ref={allRef} aria-hidden="true">
          {visible.map((r) => <DailyReportSheet key={r._id ?? r.track} report={r} />)}
        </div>
      )}

      {/* ── Full report — side panel ── */}
      <Sheet open={!!opened} onOpenChange={(o) => { if (!o) setOpenId(null); }}>
        <SheetContent side="left" dir="rtl" className="flex w-full flex-col gap-4 overflow-y-auto border-border bg-card p-4 sm:max-w-xl sm:p-6">
          <div className="min-w-0 pr-8">
            <SheetTitle className="truncate text-lg font-extrabold text-foreground">{opened?.trackTitle}</SheetTitle>
            <SheetDescription className="truncate text-xs">
              {[opened?.masjidName, opened?.teacherName].filter(Boolean).join(" · ")}
            </SheetDescription>
          </div>
          {opened?.changes && <ReportChangesBox changes={opened.changes} />}
          {opened && <DailyReportCard report={opened} />}
        </SheetContent>
      </Sheet>
    </>
  );
}
