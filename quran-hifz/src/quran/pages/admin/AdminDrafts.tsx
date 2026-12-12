import { useMemo, useState } from "react";
import { useTopbar } from "../../context/useTopbar";
import { useDrafts, type Drafts } from "../../api/drafts";
import { AR_LOCALE, toAr } from "../../../lib/format";
import { NdAlert, NdEmpty, NdInput, NdSkeleton, Ti } from "@/redesign/components";

type Kind = keyof Drafts;
type Row = { id: string; kind: Kind; name: string; detail: string; detailIcon: string; deletedAt: string };

/** Per type: plural label (chips), singular (cards), icon and tile colours. */
const KINDS: Record<Kind, { label: string; one: string; icon: string; tone: string }> = {
  students:    { label: "الطلاب",        one: "طالب",    icon: "ti-user",          tone: "bg-brand-soft text-brand" },
  teachers:    { label: "المعلمون",      one: "معلم",    icon: "ti-chalkboard",    tone: "bg-secondary text-gold-ink" },
  tracks:      { label: "المسارات",      one: "مسار",    icon: "ti-books",         tone: "bg-success-soft text-success" },
  masajid:     { label: "الجوامع والدور", one: "جامع / دار", icon: "ti-building-arch", tone: "bg-info-soft text-info" },
  parents:     { label: "أولياء الأمور", one: "ولي أمر", icon: "ti-user-heart",    tone: "bg-danger-soft text-danger" },
  supervisors: { label: "المشرفون",      one: "مشرف",    icon: "ti-eye-check",     tone: "bg-surface-2 text-muted-foreground" },
};
const ORDER: Kind[] = ["students", "teachers", "tracks", "masajid", "parents", "supervisors"];

const chipCls = (on: boolean) =>
  `inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full border px-4 text-sm font-bold transition-colors ${
    on ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card text-muted-foreground hover:bg-surface-2 hover:text-foreground"
  }`;

function rowsOf(d: Drafts): Row[] {
  const rows: Row[] = [
    ...d.students.map((x) => ({ id: x._id, kind: "students" as const, name: x.name, detail: x.track?.title ?? "", detailIcon: "ti-books", deletedAt: x.deletedAt })),
    ...d.teachers.map((x) => ({ id: x._id, kind: "teachers" as const, name: x.name, detail: "", detailIcon: "", deletedAt: x.deletedAt })),
    ...d.tracks.map((x) => ({ id: x._id, kind: "tracks" as const, name: x.title, detail: x.masjid?.name ?? "", detailIcon: "ti-building-arch", deletedAt: x.deletedAt })),
    ...d.masajid.map((x) => ({ id: x._id, kind: "masajid" as const, name: x.name, detail: x.location ?? "", detailIcon: "ti-map-pin", deletedAt: x.deletedAt })),
    ...d.parents.map((x) => ({ id: x._id, kind: "parents" as const, name: x.name, detail: x.email ?? "", detailIcon: "ti-mail", deletedAt: x.deletedAt })),
    ...d.supervisors.map((x) => ({ id: x._id, kind: "supervisors" as const, name: x.name, detail: x.email ?? "", detailIcon: "ti-mail", deletedAt: x.deletedAt })),
  ];
  return rows.sort((a, b) => b.deletedAt.localeCompare(a.deletedAt));
}

const dateOf = (iso: string) =>
  new Date(iso).toLocaleString(AR_LOCALE, { day: "numeric", month: "long", year: "numeric", hour: "numeric", minute: "2-digit" });

/**
 * «المسودات»: everything deleted from the app (students, teachers, tracks,
 * masajid, parents, supervisors), newest first. View only — restoring is done
 * by a developer. Admin only.
 */
export function AdminDrafts() {
  const { data, isLoading, isError, error } = useDrafts();
  const [kind, setKind] = useState<Kind | "all">("all");
  const [search, setSearch] = useState("");
  useTopbar("ti-trash", "المسودات");

  const all = useMemo(() => (data ? rowsOf(data) : []), [data]);
  const q = search.trim();
  const rows = all.filter((r) => (kind === "all" || r.kind === kind) && (!q || r.name.includes(q) || r.detail.includes(q)));

  return (
    <div className="flex min-w-0 flex-col gap-4">
      <NdAlert tone="info" icon="ti-lock" title="للاطلاع فقط">
        كل ما يُحذف من النظام يُحفظ هنا ولا يظهر في القوائم أو الإحصائيات، وتبقى سجلاته السابقة كما هي. لاسترجاع أي عنصر تواصل مع المطوّر.
      </NdAlert>

      {/* ── Counts per type ── */}
      <section className="grid min-w-0 grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-6" aria-label="ملخص المسودات">
        {ORDER.map((k) => (
          <div key={k} className="flex min-w-0 items-center gap-3 rounded-2xl border border-border bg-card p-3.5">
            <span className={`grid size-10 shrink-0 place-items-center rounded-xl ${KINDS[k].tone}`}><Ti name={KINDS[k].icon} className="text-lg" /></span>
            <div className="flex min-w-0 flex-col">
              {isLoading ? <NdSkeleton className="h-6 w-8" /> : <b className="text-xl leading-tight font-extrabold tabular-nums">{toAr(data?.[k].length ?? 0)}</b>}
              <span className="truncate text-xs font-bold text-muted-foreground">{KINDS[k].label}</span>
            </div>
          </div>
        ))}
      </section>

      {/* ── Filters ── */}
      <section className="flex min-w-0 flex-col gap-3 rounded-2xl border border-border bg-card p-3 sm:p-4" aria-label="تصفية">
        <div className="flex min-w-0 flex-wrap items-center gap-2">
          <button type="button" aria-pressed={kind === "all"} className={chipCls(kind === "all")} onClick={() => setKind("all")}>
            الكل <span className="tabular-nums opacity-80">{toAr(all.length)}</span>
          </button>
          {ORDER.map((k) => (
            <button key={k} type="button" aria-pressed={kind === k} className={chipCls(kind === k)} onClick={() => setKind(k)}>
              <Ti name={KINDS[k].icon} /> {KINDS[k].label} <span className="tabular-nums opacity-80">{toAr(data?.[k].length ?? 0)}</span>
            </button>
          ))}
        </div>
        <div className="relative min-w-0 border-t border-border pt-3 sm:max-w-96">
          <Ti name="ti-search" className="pointer-events-none absolute start-3 top-1/2 mt-1.5 -translate-y-1/2 text-muted-foreground" />
          <NdInput className="ps-9" placeholder="ابحث بالاسم…" value={search} onChange={(e) => setSearch(e.target.value)} aria-label="بحث" />
        </div>
      </section>

      {isError && <NdAlert tone="danger">{(error as Error).message}</NdAlert>}

      {/* ── Items ── */}
      {isLoading ? (
        <div className="grid min-w-0 gap-3 md:grid-cols-2 xl:grid-cols-3" aria-label="جارٍ التحميل">
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-4">
              <NdSkeleton className="h-5 w-2/5" />
              <NdSkeleton className="h-4 w-3/5" />
            </div>
          ))}
        </div>
      ) : rows.length === 0 ? (
        <div className="rounded-2xl border border-border bg-card">
          <NdEmpty icon="ti-trash-off">{all.length ? "لا توجد نتائج مطابقة" : "لا توجد عناصر محذوفة"}</NdEmpty>
        </div>
      ) : (
        <ul className="grid min-w-0 gap-3 md:grid-cols-2 xl:grid-cols-3">
          {rows.map((r) => (
            <li key={`${r.kind}-${r.id}`} className="flex min-w-0 flex-col gap-3 rounded-2xl border border-border bg-card p-4">
              <header className="flex min-w-0 items-start gap-3">
                <span className={`grid size-10 shrink-0 place-items-center rounded-xl ${KINDS[r.kind].tone}`}><Ti name={KINDS[r.kind].icon} className="text-lg" /></span>
                <div className="flex min-w-0 flex-1 flex-col">
                  <b className="truncate text-[15px] font-extrabold">{r.name}</b>
                  {r.detail ? (
                    <span className="flex min-w-0 items-center gap-1 text-xs text-muted-foreground">
                      <Ti name={r.detailIcon} className="shrink-0" /><span className="truncate" dir="auto">{r.detail}</span>
                    </span>
                  ) : null}
                </div>
                <span className="shrink-0 rounded-full bg-surface-2 px-2.5 py-0.5 text-xs font-bold text-muted-foreground">{KINDS[r.kind].one}</span>
              </header>
              <footer className="flex min-w-0 items-center gap-1 border-t border-border pt-2.5 text-xs text-muted-foreground tabular-nums">
                <Ti name="ti-trash" className="shrink-0 text-danger" /> حُذف {dateOf(r.deletedAt)}
              </footer>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
