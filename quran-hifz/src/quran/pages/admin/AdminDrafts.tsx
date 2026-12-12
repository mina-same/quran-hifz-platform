import { useState } from "react";
import { useTopbar } from "../../context/useTopbar";
import { useDrafts, type Drafts } from "../../api/drafts";
import { AR_LOCALE, toAr } from "../../../lib/format";

type Kind = keyof Drafts;
type Row = { id: string; kind: Kind; name: string; detail: string; deletedAt: string };

const KINDS: [Kind, string][] = [
  ["tracks", "المسارات"],
  ["masajid", "المساجد"],
  ["students", "الطلاب"],
  ["teachers", "المعلمون"],
  ["parents", "أولياء الأمور"],
  ["supervisors", "المشرفون"],
];
const KIND_ONE: Record<Kind, string> = {
  tracks: "مسار", masajid: "مسجد", students: "طالب", teachers: "معلم", parents: "ولي أمر", supervisors: "مشرف",
};

function rowsOf(d: Drafts): Row[] {
  const rows: Row[] = [
    ...d.tracks.map((x) => ({ id: x._id, kind: "tracks" as const, name: x.title, detail: x.masjid?.name ?? "", deletedAt: x.deletedAt })),
    ...d.masajid.map((x) => ({ id: x._id, kind: "masajid" as const, name: x.name, detail: x.location ?? "", deletedAt: x.deletedAt })),
    ...d.students.map((x) => ({ id: x._id, kind: "students" as const, name: x.name, detail: x.track?.title ?? "", deletedAt: x.deletedAt })),
    ...d.teachers.map((x) => ({ id: x._id, kind: "teachers" as const, name: x.name, detail: "", deletedAt: x.deletedAt })),
    ...d.parents.map((x) => ({ id: x._id, kind: "parents" as const, name: x.name, detail: x.email ?? "", deletedAt: x.deletedAt })),
    ...d.supervisors.map((x) => ({ id: x._id, kind: "supervisors" as const, name: x.name, detail: x.email ?? "", deletedAt: x.deletedAt })),
  ];
  return rows.sort((a, b) => b.deletedAt.localeCompare(a.deletedAt));
}

const dateOf = (iso: string) =>
  new Date(iso).toLocaleString(AR_LOCALE, { day: "numeric", month: "long", year: "numeric", hour: "numeric", minute: "2-digit" });

/**
 * «المسودات»: everything deleted from the app (tracks, masajid, students,
 * teachers, parents, supervisors). View only — restoring is done by a developer.
 */
export function AdminDrafts() {
  const { data, isLoading, isError, error } = useDrafts();
  const [kind, setKind] = useState<Kind | "all">("all");
  useTopbar("ti-trash", "المسودات");

  const all = data ? rowsOf(data) : [];
  const rows = kind === "all" ? all : all.filter((r) => r.kind === kind);

  return (
    <div className="gc-page">
      <p className="gc-note">
        <i className="ti ti-info-circle" /> كل ما حُذف من النظام يُحفظ هنا للاطلاع فقط. لاسترجاع أي عنصر تواصل مع المطوّر.
      </p>
      <div className="card gc-filters">
        <button type="button" className={`topbar-btn ${kind === "all" ? "btn-primary" : "btn-ghost"}`} onClick={() => setKind("all")}>
          الكل
        </button>
        {KINDS.map(([k, label]) => (
          <button key={k} type="button" className={`topbar-btn ${kind === k ? "btn-primary" : "btn-ghost"}`} onClick={() => setKind(k)}>
            {label} ({toAr(data?.[k].length ?? 0)})
          </button>
        ))}
        <span className="gc-count">{toAr(rows.length)} عنصر</span>
      </div>

      {isError && <div className="card gc-empty">{(error as Error).message}</div>}

      {isLoading ? (
        <div className="card gc-list" aria-label="جارٍ التحميل">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="gc-row">
              <span className="skl" style={{ width: "40%", height: 14 }} />
              <span className="skl" style={{ width: "70%", height: 12 }} />
            </div>
          ))}
        </div>
      ) : rows.length === 0 ? (
        <div className="card gc-empty">
          <i className="ti ti-trash-off" /> لا توجد عناصر محذوفة
        </div>
      ) : (
        <div className="card gc-list">
          {rows.map((r) => (
            <article key={`${r.kind}-${r.id}`} className="gc-row">
              <header>
                <b>{r.name}</b>
                <span>{KIND_ONE[r.kind]}{r.detail ? ` · ${r.detail}` : ""}</span>
              </header>
              <footer>حُذف {dateOf(r.deletedAt)}</footer>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
