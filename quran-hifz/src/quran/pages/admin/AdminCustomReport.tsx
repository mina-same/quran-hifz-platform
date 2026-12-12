import { useMemo, useState } from "react";
import { useTopbar } from "../../context/useTopbar";
import { usePortal } from "../../context/PortalContext";
import { useMasajid } from "../../api/masajid";
import { useTracks } from "../../api/tracks";
import { useCustomReport, type ReportStudent } from "../../api/custom-report";
import { todayKey } from "../../lib/dailyReport";
import { downloadCsv } from "../../../lib/csv";
import { toAr } from "../../../lib/format";

type Section = "students" | "teachers" | "excellent" | "struggling" | "absent";
type Col = "nationalId" | "track" | "masjid" | "attendance" | "average" | "struggling";

const SECTIONS: [Section, string, string][] = [
  ["students", "الطلاب والطالبات", "كل الطلاب في النطاق المحدد"],
  ["teachers", "المعلمون والمعلمات", "معلمو المسارات المحددة"],
  ["excellent", "المتميزون والمتميزات", "متوسطهم ٩ من ١٠ فأكثر في الفترة"],
  ["struggling", "المتعثرون", "سُجّلوا متعثرين في التقارير اليومية"],
  ["absent", "كثيرو الغياب", "تجاوز غيابهم ٢٥٪ من أيامهم"],
];
const COLS: [Col, string][] = [
  ["nationalId", "السجل المدني"],
  ["track", "المسار"],
  ["masjid", "الجامع / الدار"],
  ["attendance", "نسبة الحضور"],
  ["average", "المتوسط"],
  ["struggling", "مرات التعثر"],
];
const GENDERS: [string, string][] = [["", "الكل"], ["male", "الطلاب (الجوامع)"], ["female", "الطالبات (الدور)"]];

const pct = (n: number | null) => (n === null ? "—" : `${toAr(n)}٪`);
const avg = (n: number | null) => (n === null ? "—" : `${toAr(n)}/١٠`);
const toggle = <T,>(list: T[], v: T) => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);

/**
 * «تقرير مخصّص»: pick filters, sections and columns, preview, then print or
 * export to Excel (CSV). Per-student rules match the KPIs page.
 */
export function AdminCustomReport() {
  const { readOnly, genderScope } = usePortal();
  const today = todayKey();
  const [gender, setGender] = useState(genderScope === "all" ? "" : genderScope);
  const [masjids, setMasjids] = useState<string[]>([]);
  const [tracks, setTracks] = useState<string[]>([]);
  const [from, setFrom] = useState(`${today.slice(0, 7)}-01`);
  const [to, setTo] = useState(today);
  const [sections, setSections] = useState<Section[]>(["students"]);
  const [cols, setCols] = useState<Col[]>(["nationalId", "track", "masjid", "attendance", "average"]);
  useTopbar("ti-file-settings", "تقرير مخصّص");

  const { data: allMasajid = [] } = useMasajid();
  const { data: allTracks = [] } = useTracks();
  const { data, isLoading, isError, error } = useCustomReport({ gender, masjids, tracks, from, to });

  const masjidOptions = allMasajid.filter((m) => !gender || m.gender === gender);
  const masjidIdsShown = new Set(masjidOptions.map((m) => m._id));
  const trackOptions = allTracks.filter((t) => {
    const mid = typeof t.masjid === "string" ? t.masjid : t.masjid?._id;
    return mid && masjidIdsShown.has(mid) && (!masjids.length || masjids.includes(mid));
  });

  const students = data?.students ?? [];
  const lists = useMemo(() => ({
    students,
    excellent: students.filter((s) => s.avg10 !== null && s.avg10 >= 9),
    struggling: students.filter((s) => s.strugglingMarks > 0).sort((a, b) => b.strugglingMarks - a.strugglingMarks),
    absent: students.filter((s) => s.presentDays + s.absentDays > 0 && s.absentDays / (s.presentDays + s.absentDays) > 0.25),
  }), [students]);
  const shownCols = COLS.filter(([c]) => cols.includes(c));
  const cell = (s: ReportStudent, c: Col) =>
    c === "nationalId" ? s.nationalId || "—" : c === "track" ? s.track : c === "masjid" ? s.masjid
      : c === "attendance" ? pct(s.attendancePct) : c === "average" ? avg(s.avg10) : toAr(s.strugglingMarks);
  const plain = (s: ReportStudent, c: Col) =>
    c === "nationalId" ? s.nationalId : c === "track" ? s.track : c === "masjid" ? s.masjid
      : c === "attendance" ? (s.attendancePct ?? "") : c === "average" ? (s.avg10 ?? "") : s.strugglingMarks;

  function exportCsv() {
    const rows: (string | number)[][] = [];
    for (const [key, title] of SECTIONS) {
      if (!sections.includes(key)) continue;
      rows.push([title], []);
      if (key === "teachers") {
        rows.push(["المعلم", "الجوال", "المسارات", "الجوامع / الدور", "عدد الطلاب"]);
        for (const t of data?.teachers ?? []) rows.push([t.name, t.phone, t.tracks.join(" - "), t.masajid.join(" - "), t.students]);
      } else {
        rows.push(["الاسم", ...shownCols.map(([, l]) => l)]);
        for (const s of lists[key]) rows.push([s.name, ...shownCols.map(([c]) => plain(s, c))]);
      }
      rows.push([]);
    }
    downloadCsv(`تقرير-مخصص-${from}-${to}.csv`, [`تقرير مخصّص · من ${from} إلى ${to}`], rows);
  }

  return (
    <div className="gc-page cr-page">
      <div className="card cr-builder">
        <fieldset className="cr-group">
          <legend>الفترة</legend>
          <label>من <input className="form-input" type="date" value={from} max={to} onChange={(e) => e.target.value && setFrom(e.target.value)} /></label>
          <label>إلى <input className="form-input" type="date" value={to} min={from} max={today} onChange={(e) => e.target.value && setTo(e.target.value)} /></label>
        </fieldset>

        {!readOnly && (
          <fieldset className="cr-group">
            <legend>الفئة</legend>
            {GENDERS.map(([v, l]) => (
              <button key={v} type="button" className={`topbar-btn ${gender === v ? "btn-primary" : "btn-ghost"}`}
                onClick={() => { setGender(v); setMasjids([]); setTracks([]); }}>{l}</button>
            ))}
          </fieldset>
        )}

        <fieldset className="cr-group">
          <legend>الجوامع والدور {masjids.length ? `(${toAr(masjids.length)})` : "(الكل)"}</legend>
          <div className="cr-chips">
            {masjidOptions.map((m) => (
              <label key={m._id} className="cr-chip">
                <input type="checkbox" checked={masjids.includes(m._id)} onChange={() => { setMasjids(toggle(masjids, m._id)); setTracks([]); }} /> {m.name}
              </label>
            ))}
          </div>
        </fieldset>

        <fieldset className="cr-group">
          <legend>المسارات {tracks.length ? `(${toAr(tracks.length)})` : "(الكل)"}</legend>
          <div className="cr-chips">
            {trackOptions.map((t) => (
              <label key={t._id} className="cr-chip">
                <input type="checkbox" checked={tracks.includes(t._id)} onChange={() => setTracks(toggle(tracks, t._id))} /> {t.title}
              </label>
            ))}
          </div>
        </fieldset>

        <fieldset className="cr-group">
          <legend>أقسام التقرير</legend>
          <div className="cr-chips">
            {SECTIONS.map(([k, l, hint]) => (
              <label key={k} className="cr-chip" title={hint}>
                <input type="checkbox" checked={sections.includes(k)} onChange={() => setSections(toggle(sections, k))} /> {l}
              </label>
            ))}
          </div>
        </fieldset>

        <fieldset className="cr-group">
          <legend>أعمدة جداول الطلاب</legend>
          <div className="cr-chips">
            {COLS.map(([c, l]) => (
              <label key={c} className="cr-chip">
                <input type="checkbox" checked={cols.includes(c)} onChange={() => setCols(toggle(cols, c))} /> {l}
              </label>
            ))}
          </div>
        </fieldset>

        <div className="cr-actions">
          <button type="button" className="topbar-btn btn-primary" onClick={() => window.print()} disabled={!data || !sections.length}>
            <i className="ti ti-printer" /> طباعة
          </button>
          <button type="button" className="topbar-btn btn-ghost" onClick={exportCsv} disabled={!data || !sections.length}>
            <i className="ti ti-file-spreadsheet" /> تصدير Excel
          </button>
        </div>
      </div>

      {isError && <div className="card gc-empty">{(error as Error).message}</div>}

      <div className="card cr-preview">
        <header className="cr-title">
          <h2>تقرير مخصّص</h2>
          <span>من {from} إلى {to}</span>
        </header>
        {isLoading ? (
          <p className="gc-empty">جارٍ تجهيز المعاينة…</p>
        ) : !sections.length ? (
          <p className="gc-empty">اختر قسماً واحداً على الأقل لعرضه في التقرير</p>
        ) : (
          SECTIONS.filter(([k]) => sections.includes(k)).map(([k, title]) => (
            <section key={k} className="cr-section">
              <h3>{title}</h3>
              {k === "teachers" ? (
                (data?.teachers.length ?? 0) === 0 ? <p className="gc-empty">لا توجد بيانات</p> : (
                  <table className="cr-table">
                    <thead><tr><th>#</th><th>المعلم</th><th>الجوال</th><th>المسارات</th><th>الجوامع / الدور</th><th>عدد الطلاب</th></tr></thead>
                    <tbody>
                      {data!.teachers.map((t, i) => (
                        <tr key={t.id}><td>{toAr(i + 1)}</td><td>{t.name}</td><td dir="ltr">{t.phone || "—"}</td><td>{t.tracks.join("، ")}</td><td>{t.masajid.join("، ")}</td><td>{toAr(t.students)}</td></tr>
                      ))}
                    </tbody>
                  </table>
                )
              ) : lists[k].length === 0 ? <p className="gc-empty">لا توجد بيانات</p> : (
                <table className="cr-table">
                  <thead><tr><th>#</th><th>الاسم</th>{shownCols.map(([c, l]) => <th key={c}>{l}</th>)}</tr></thead>
                  <tbody>
                    {lists[k].map((s, i) => (
                      <tr key={s.id}><td>{toAr(i + 1)}</td><td>{s.name}</td>{shownCols.map(([c]) => <td key={c}>{cell(s, c)}</td>)}</tr>
                    ))}
                  </tbody>
                </table>
              )}
            </section>
          ))
        )}
      </div>
    </div>
  );
}
