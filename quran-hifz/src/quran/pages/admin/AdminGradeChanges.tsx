import { useMemo, useState } from "react";
import { useTopbar } from "../../context/useTopbar";
import { useGradeChanges } from "../../api/evaluations";
import { useTracks } from "../../api/tracks";
import { shiftDay, todayKey } from "../../lib/dailyReport";
import { AR_LOCALE, toAr } from "../../../lib/format";
import { NdAlert, NdBadge, NdEmpty, NdSkeleton } from "@/redesign/components";

const ROLE: Record<string, string> = { teacher: "المعلم", admin: "المدير" };

const timeOf = (iso: string) =>
  new Date(iso).toLocaleString(AR_LOCALE, { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });

/**
 * «سجل تعديل الدرجات»: grades / attendance that were changed AFTER the halqa's
 * daily report for that day was sent — who changed what, from → to, and when.
 * Edits made before sending are the teacher's normal work and are not listed.
 */
export function AdminGradeChanges() {
  const today = todayKey();
  const [period, setPeriod] = useState<"all" | "today" | "range">("all");
  const [from, setFrom] = useState(shiftDay(today, -6));
  const [to, setTo] = useState(today);
  const [track, setTrack] = useState("");
  const dates = period === "all" ? {} : period === "today" ? { from: today, to: today } : { from, to };
  const { data: rows = [], isLoading, isError, error } = useGradeChanges({ ...dates, track });
  const { data: tracks = [] } = useTracks("active");
  useTopbar("ti-history", "سجل تعديل الدرجات");

  const sortedTracks = useMemo(() => [...tracks].sort((a, b) => a.title.localeCompare(b.title, "ar")), [tracks]);

  return (
    <>
      <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
        <i className="ti ti-info-circle text-gold-ink" /> الدرجات والحضور التي عُدِّلت بعد إرسال التقرير اليومي للحلقة.
      </p>
      <div className="card flex flex-wrap items-center gap-x-4 gap-y-2.5">
        {([["all", "الكل"], ["today", "اليوم"], ["range", "فترة محددة"]] as const).map(([p, label]) => (
          <button key={p} type="button" className={`topbar-btn ${period === p ? "btn-primary" : "btn-ghost"}`} onClick={() => setPeriod(p)}>
            {label}
          </button>
        ))}
        {period === "range" && <>
          <label className="inline-flex items-center gap-1.5 text-sm font-bold text-muted-foreground max-sm:w-full">من <input className="form-input min-w-0 flex-1 sm:w-40! sm:flex-none" type="date" value={from} max={to} onChange={(e) => e.target.value && setFrom(e.target.value)} /></label>
          <label className="inline-flex items-center gap-1.5 text-sm font-bold text-muted-foreground max-sm:w-full">إلى <input className="form-input min-w-0 flex-1 sm:w-40! sm:flex-none" type="date" value={to} min={from} max={today} onChange={(e) => e.target.value && setTo(e.target.value)} /></label>
        </>}
        <select className="form-input sm:w-auto! sm:min-w-60" value={track} onChange={(e) => setTrack(e.target.value)} aria-label="الحلقة">
          <option value="">كل الحلقات</option>
          {sortedTracks.map((t) => <option key={t._id} value={t._id}>{t.title}</option>)}
        </select>
        <NdBadge tone="neutral" dot={false}><span className="tabular-nums">{toAr(rows.length)} تعديل</span></NdBadge>
      </div>

      {isError && <NdAlert tone="danger">{(error as Error).message}</NdAlert>}

      {isLoading ? (
        <div className="flex flex-col divide-y divide-border overflow-hidden rounded-2xl border border-border bg-card" aria-label="جارٍ التحميل">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="flex flex-col gap-2 px-4 py-3.5">
              <NdSkeleton className="h-3.5 w-2/5" />
              <NdSkeleton className="h-3 w-[70%]" />
            </div>
          ))}
        </div>
      ) : rows.length === 0 ? (
        <div className="card">
          <NdEmpty icon="ti-history-off">لا توجد تعديلات بعد إرسال التقرير في هذه الفترة</NdEmpty>
        </div>
      ) : (
        <div className="flex flex-col divide-y divide-border overflow-hidden rounded-2xl border border-border bg-card">
          {rows.map((r) => (
            <article key={r._id} className="flex min-w-0 flex-col gap-1.5 px-4 py-3.5 transition-colors hover:bg-surface-2">
              <header className="flex min-w-0 flex-wrap items-baseline gap-x-2.5 gap-y-1">
                <b className="text-[15px] font-extrabold">{r.studentName || "طالب"}</b>
                <span className="text-xs text-muted-foreground">
                  {r.trackTitle} · يوم{" "}
                  {new Date(r.date).toLocaleDateString(AR_LOCALE, { day: "numeric", month: "long", timeZone: "UTC" })}
                </span>
              </header>
              <ul className="flex flex-wrap gap-x-4 gap-y-1.5">
                {r.changes.map((c, i) => (
                  <li key={i} className="inline-flex items-center gap-1.5 text-sm">
                    <span className="font-bold text-muted-foreground">{c.label}:</span>
                    <span className="font-bold text-danger line-through tabular-nums">{toAr(c.from)}</span>
                    <i className="ti ti-arrow-left text-muted-foreground" aria-label="إلى" />
                    <span className="font-extrabold text-success tabular-nums">{toAr(c.to)}</span>
                  </li>
                ))}
              </ul>
              <footer className="text-xs text-muted-foreground">
                عدّلها {ROLE[r.editedByRole] ?? ""} {r.editedByName} · {timeOf(r.createdAt)}
                <span> · أُرسل التقرير {timeOf(r.reportSentAt)}</span>
              </footer>
            </article>
          ))}
        </div>
      )}
    </>
  );
}
