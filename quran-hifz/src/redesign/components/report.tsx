import { cn } from "@/lib/utils";
import { toAr } from "@/lib/format";
import { NdProgress, Ti } from "./primitives";

/* ── Daily report sheet (replaces DailyReportSheet in common/DailyReportCard.tsx)
 * Presentational: plain data in, so it can be fed from the existing
 * DailyReport type later. Emoji headings become brand-coloured icons. */
export type NdReportLine = { student: string; name: string; area?: string; note?: string };
export type NdReport = {
  trackTitle: string;
  masjidName?: string;
  hijri: string;
  weekday: string;
  gregorian: string;
  presentCount: number;
  totalCount: number;
  teacherName?: string;
  struggling: NdReportLine[];
  absent: NdReportLine[];
  excused: NdReportLine[];
  notes?: string;
};

const TONE = {
  warn: { text: "text-warning", soft: "bg-warning-soft" },
  absent: { text: "text-danger", soft: "bg-danger-soft" },
  excused: { text: "text-info", soft: "bg-info-soft" },
};

function Section({ icon, title, tone, rows, emptyText }: { icon: string; title: string; tone: keyof typeof TONE; rows: NdReportLine[]; emptyText: string }) {
  const t = TONE[tone];
  return (
    <section className="border-b border-dashed border-input py-3.5 last:border-b-0">
      <h4 className={cn("flex items-center gap-2 text-sm font-extrabold", t.text)}>
        <Ti name={icon} className="text-lg" /> {title}
        <span className={cn("ms-auto grid h-[22px] min-w-[26px] place-items-center rounded-full px-2 text-xs tabular-nums", t.soft)}>{toAr(rows.length)}</span>
      </h4>
      {rows.length === 0 ? (
        <p className="mt-1.5 text-[13px] text-muted-foreground">{emptyText}</p>
      ) : (
        <ol className="mt-2.5 flex list-[arabic-indic] flex-col gap-1.5 ps-5 text-sm marker:text-muted-foreground">
          {rows.map((r) => (
            <li key={r.student}>
              <b className="font-bold">{r.name}</b>
              {r.area && <span className="ms-2 text-[13px] text-muted-foreground">{r.area}</span>}
              {r.note && <span className="ms-2 text-[13px] text-muted-foreground">({r.note})</span>}
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}

export function NdDailyReportSheet({ report: r }: { report: NdReport }) {
  const pct = r.totalCount ? (r.presentCount / r.totalCount) * 100 : 0;
  return (
    <article dir="rtl" className="w-full max-w-xl overflow-hidden rounded-3xl border border-border bg-card">
      <header className="bg-deep bg-[radial-gradient(100%_120%_at_100%_0%,rgb(201_177_131/0.18),transparent_60%)] px-6 py-5 text-gold-100 dark:border-b dark:border-gold-400/20">
        <h3 className="text-lg font-extrabold text-gold-50">التقرير اليومي لحلقة {r.trackTitle}</h3>
        <dl className="mt-2.5 flex flex-wrap gap-x-5 gap-y-1 text-[13px] text-gold-50/75">
          {r.masjidName && (
            <div className="flex items-center gap-1"><Ti name="ti-building-mosque" /><dd>{r.masjidName}</dd></div>
          )}
          <div className="flex gap-1"><dt>{r.weekday}</dt><dd className="font-bold text-gold-300">{r.hijri}</dd></div>
          <div><dd>{r.gregorian}</dd></div>
          {r.teacherName && <div className="flex gap-1"><dt>المعلم:</dt><dd className="font-bold text-gold-300">{r.teacherName}</dd></div>}
        </dl>
        <div className="mt-4 flex items-center gap-3.5">
          <span className="text-[13px]">الحضور</span>
          <NdProgress pct={pct} variant="gold" className="flex-1 bg-white/15" />
          <b className="text-gold-200 tabular-nums">{toAr(r.presentCount)} من {toAr(r.totalCount)}</b>
        </div>
      </header>
      <div className="px-6 pt-1 pb-5">
        <Section icon="ti-alert-triangle" title="المتعثرون" tone="warn" rows={r.struggling} emptyText="لا يوجد متعثرون اليوم" />
        <Section icon="ti-user-x" title="الغائبون" tone="absent" rows={r.absent} emptyText="لا يوجد غائبون" />
        <Section icon="ti-hand-stop" title="المعتذرون" tone="excused" rows={r.excused} emptyText="لا يوجد معتذرون" />
        {r.notes && (
          <p className="mt-3.5 flex gap-2 text-sm text-muted-foreground">
            <Ti name="ti-notes" className="mt-1 text-gold-ink" /> {r.notes}
          </p>
        )}
      </div>
      <p className="border-t border-border bg-surface-2 px-6 py-3.5 text-center font-quran text-base text-gold-ink">جزاكم الله خيراً ونفع بكم</p>
    </article>
  );
}
