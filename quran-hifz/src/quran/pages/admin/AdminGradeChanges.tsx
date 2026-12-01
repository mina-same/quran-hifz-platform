import { useMemo, useState } from "react";
import { useTopbar } from "../../context/useTopbar";
import { useGradeChanges, type GradeChange } from "../../api/evaluations";
import { useTracks } from "../../api/tracks";
import { shiftDay, todayKey } from "../../lib/dailyReport";
import { AR_LOCALE, toAr } from "../../../lib/format";
import { NdAlert, NdAvatar, NdCombobox, NdEmpty, NdSkeleton, Ti } from "@/redesign/components";

const ROLE: Record<string, string> = { teacher: "المعلم", admin: "المدير" };

const timeOf = (iso: string) =>
  new Date(iso).toLocaleString(AR_LOCALE, { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });

const dayTitle = (key: string) =>
  new Date(`${key}T00:00:00Z`).toLocaleDateString(AR_LOCALE, { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });

const chipCls = (on: boolean) =>
  `inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full border px-4 text-sm font-bold transition-colors ${
    on ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card text-muted-foreground hover:bg-surface-2 hover:text-foreground"
  }`;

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
  const trackOptions = useMemo(
    () => [{ value: "", label: "كل الحلقات" }, ...sortedTracks.map((t) => ({ value: t._id, label: t.title }))],
    [sortedTracks],
  );

  /* UI-only derived data from the loaded rows: summary + day groups (newest first). */
  const summary = useMemo(() => {
    const editors = new Map<string, number>();
    for (const r of rows) editors.set(r.editedByName || "—", (editors.get(r.editedByName || "—") ?? 0) + 1);
    return {
      students: new Set(rows.map((r) => r.student)).size,
      fields: rows.reduce((n, r) => n + r.changes.length, 0),
      editors: [...editors.entries()].sort((a, b) => b[1] - a[1]),
    };
  }, [rows]);

  const days = useMemo(() => {
    const map = new Map<string, GradeChange[]>();
    for (const r of rows) {
      const k = r.date.slice(0, 10);
      map.set(k, [...(map.get(k) ?? []), r]);
    }
    return [...map.entries()]
      .sort((a, b) => b[0].localeCompare(a[0]))
      .map(([key, list]) => ({ key, list: [...list].sort((a, b) => b.createdAt.localeCompare(a.createdAt)) }));
  }, [rows]);

  return (
    <div className="flex min-w-0 flex-col gap-4">
      <p className="flex items-start gap-1.5 text-sm text-muted-foreground">
        <Ti name="ti-info-circle" className="mt-0.5 shrink-0 text-gold-ink" /> الدرجات والحضور التي عُدِّلت بعد إرسال التقرير اليومي للحلقة.
      </p>

      {/* ── Summary strip ── */}
      <section className="grid min-w-0 gap-3 sm:grid-cols-2 lg:grid-cols-[auto_auto_1fr]" aria-label="ملخص التعديلات">
        <SummaryTile icon="ti-pencil" tone="bg-danger-soft text-danger" num={isLoading ? null : toAr(rows.length)} label="تعديل" sub={isLoading ? "" : `${toAr(summary.fields)} حقل`} />
        <SummaryTile icon="ti-users" tone="bg-brand-soft text-brand" num={isLoading ? null : toAr(summary.students)} label="طالب متأثر" />
        <div className="flex min-w-0 flex-col gap-2.5 rounded-2xl border border-border bg-card p-4 sm:col-span-2 lg:col-span-1">
          <span className="flex items-center gap-1.5 text-xs font-bold text-muted-foreground">
            <Ti name="ti-user-edit" className="text-gold-ink" /> من عدّل
          </span>
          {isLoading ? (
            <div className="flex gap-2"><NdSkeleton className="h-8 w-28 rounded-full" /><NdSkeleton className="h-8 w-24 rounded-full" /></div>
          ) : summary.editors.length === 0 ? (
            <span className="text-sm text-muted-foreground">—</span>
          ) : (
            <ul className="flex min-w-0 flex-wrap gap-2">
              {summary.editors.slice(0, 4).map(([name, n]) => (
                <li key={name} className="inline-flex max-w-full min-w-0 items-center gap-2 rounded-full border border-border bg-surface-2 py-1 ps-1 pe-3">
                  <NdAvatar name={name} className="size-6 text-[10px]" />
                  <span className="truncate text-sm font-bold">{name}</span>
                  <span className="shrink-0 rounded-full bg-secondary px-2 text-xs font-extrabold text-gold-ink tabular-nums">{toAr(n)}</span>
                </li>
              ))}
              {summary.editors.length > 4 && (
                <li className="inline-flex items-center px-2 text-xs font-bold text-muted-foreground">+{toAr(summary.editors.length - 4)}</li>
              )}
            </ul>
          )}
        </div>
      </section>

      {/* ── Filter chips ── */}
      <section className="flex min-w-0 flex-col gap-3 rounded-2xl border border-border bg-card p-3 sm:p-4" aria-label="تصفية">
        <div className="flex min-w-0 flex-wrap items-center gap-2">
          <Ti name="ti-calendar" className="text-muted-foreground" />
          {([["all", "الكل"], ["today", "اليوم"], ["range", "فترة محددة"]] as const).map(([p, label]) => (
            <button key={p} type="button" aria-pressed={period === p} className={chipCls(period === p)} onClick={() => setPeriod(p)}>
              {label}
            </button>
          ))}
          {period === "range" && (
            <div className="flex min-w-0 flex-wrap items-center gap-2 max-sm:w-full">
              <label className="inline-flex min-w-0 items-center gap-1.5 text-sm font-bold text-muted-foreground max-sm:w-full">من <input className="form-input min-w-0 flex-1 sm:w-40! sm:flex-none" type="date" value={from} max={to} onChange={(e) => e.target.value && setFrom(e.target.value)} /></label>
              <label className="inline-flex min-w-0 items-center gap-1.5 text-sm font-bold text-muted-foreground max-sm:w-full">إلى <input className="form-input min-w-0 flex-1 sm:w-40! sm:flex-none" type="date" value={to} min={from} max={today} onChange={(e) => e.target.value && setTo(e.target.value)} /></label>
            </div>
          )}
        </div>
        <div className="flex min-w-0 flex-wrap items-center gap-2 border-t border-border pt-3">
          <Ti name="ti-books" className="text-muted-foreground" />
          {trackOptions.length > 7 ? (
            <div className="min-w-0 flex-1 sm:max-w-80" aria-label="الحلقة">
              <NdCombobox options={trackOptions} value={track} onChange={setTrack} placeholder="كل الحلقات" searchPlaceholder="ابحث عن حلقة" />
            </div>
          ) : (
            trackOptions.map((o) => (
              <button key={o.value || "all"} type="button" aria-pressed={track === o.value} className={`${chipCls(track === o.value)} max-w-full`} onClick={() => setTrack(o.value)}>
                <span className="truncate">{o.label}</span>
              </button>
            ))
          )}
        </div>
      </section>

      {isError && <NdAlert tone="danger">{(error as Error).message}</NdAlert>}

      {/* ── Timeline by day ── */}
      {isLoading ? (
        <div className="flex flex-col gap-3" aria-label="جارٍ التحميل">
          <NdSkeleton className="h-5 w-48" />
          {[0, 1, 2].map((i) => (
            <div key={i} className="ms-5 flex flex-col gap-2.5 rounded-2xl border border-border bg-card p-4">
              <NdSkeleton className="h-4 w-2/5" />
              <NdSkeleton className="h-9 w-3/4" />
              <NdSkeleton className="h-3 w-1/2" />
            </div>
          ))}
        </div>
      ) : rows.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border bg-card">
          <NdEmpty icon="ti-history-off">لا توجد تعديلات بعد إرسال التقرير في هذه الفترة</NdEmpty>
        </div>
      ) : (
        <ol className="flex min-w-0 flex-col gap-6">
          {days.map(({ key, list }) => (
            <li key={key} className="min-w-0">
              <h3 className="mb-3 flex min-w-0 items-center gap-2.5">
                <span className="grid size-8 shrink-0 place-items-center rounded-full bg-primary text-primary-foreground">
                  <Ti name="ti-calendar-event" className="text-base" />
                </span>
                <span className="min-w-0 truncate text-[15px] font-extrabold">{dayTitle(key)}</span>
                <span className="shrink-0 rounded-full bg-secondary px-2.5 py-0.5 text-xs font-bold text-gold-ink tabular-nums">{toAr(list.length)} تعديل</span>
              </h3>
              <ul className="ms-4 flex min-w-0 flex-col gap-3 border-s-2 border-border ps-4 sm:ms-4 sm:ps-5">
                {list.map((r) => <ChangeCard key={r._id} r={r} />)}
              </ul>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}

function SummaryTile({ icon, tone, num, label, sub }: { icon: string; tone: string; num: string | null; label: string; sub?: string }) {
  return (
    <div className="flex min-w-0 items-center gap-3 rounded-2xl border border-border bg-card p-4 lg:min-w-44">
      <span className={`grid size-11 shrink-0 place-items-center rounded-xl ${tone}`}><Ti name={icon} className="text-xl" /></span>
      <div className="flex min-w-0 flex-col">
        {num === null ? <NdSkeleton className="h-7 w-12" /> : <b className="text-2xl leading-tight font-extrabold tabular-nums">{num}</b>}
        <span className="truncate text-xs font-bold text-muted-foreground">{label}{sub ? ` · ${sub}` : ""}</span>
      </div>
    </div>
  );
}

function ChangeCard({ r }: { r: GradeChange }) {
  return (
    <li className="relative min-w-0">
      <span className="absolute top-5 -start-[23px] size-3 rounded-full border-2 border-card bg-gold-400 sm:-start-[27px]" aria-hidden />
      <article className="flex min-w-0 flex-col gap-3 rounded-2xl border border-border bg-card p-4 transition-colors hover:border-gold-300">
        <header className="flex min-w-0 items-start gap-3">
          <NdAvatar name={r.studentName || "طالب"} className="size-9 shrink-0" />
          <div className="flex min-w-0 flex-1 flex-col">
            <b className="truncate text-[15px] font-extrabold">{r.studentName || "طالب"}</b>
            <span className="flex min-w-0 items-center gap-1 text-xs text-muted-foreground">
              <Ti name="ti-books" className="shrink-0" /><span className="truncate">{r.trackTitle}</span>
            </span>
          </div>
        </header>

        <ul className="flex min-w-0 flex-col gap-2">
          {r.changes.map((c, i) => (
            <li key={i} className="flex min-w-0 flex-wrap items-center gap-x-2.5 gap-y-1.5 rounded-xl bg-surface-2 px-3 py-2">
              <span className="min-w-0 flex-1 basis-24 text-sm font-bold text-muted-foreground">{c.label}</span>
              <span className="inline-flex min-w-0 items-center gap-2">
                <span className="max-w-32 truncate rounded-lg bg-danger-soft px-2.5 py-1 text-sm font-bold text-danger line-through tabular-nums">{toAr(c.from)}</span>
                <Ti name="ti-arrow-left" className="shrink-0 text-muted-foreground" />
                <span className="sr-only">إلى</span>
                <span className="max-w-32 truncate rounded-lg bg-success-soft px-2.5 py-1 text-sm font-extrabold text-success tabular-nums">{toAr(c.to)}</span>
              </span>
            </li>
          ))}
        </ul>

        <footer className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1 border-t border-border pt-2.5 text-xs text-muted-foreground">
          <span className="inline-flex min-w-0 items-center gap-1">
            <Ti name="ti-user-edit" className="shrink-0 text-gold-ink" />
            <span className="truncate">عدّلها {ROLE[r.editedByRole] ?? ""} <b className="font-bold text-foreground">{r.editedByName}</b></span>
          </span>
          <span className="inline-flex items-center gap-1 tabular-nums"><Ti name="ti-clock" className="shrink-0" />{timeOf(r.createdAt)}</span>
          <span className="inline-flex items-center gap-1 tabular-nums"><Ti name="ti-send" className="shrink-0" />أُرسل التقرير {timeOf(r.reportSentAt)}</span>
        </footer>
      </article>
    </li>
  );
}
