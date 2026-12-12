import { useState } from "react";
import { flushSync } from "react-dom";
import { toast } from "sonner";
import { usePortal } from "../../context/PortalContext";
import { useRankings, PERIOD_LABEL, type RankPeriod, type RankStudent } from "../../api/rankings";
import { useMasajid } from "../../api/masajid";
import { useTracks } from "../../api/tracks";
import { todayKey } from "../../lib/dailyReport";
import { downloadPagesPdf } from "../../lib/pdfPages";
import {
  PromoReport, REPORT_PARTS, BOARD_COLS, TEACHER_COLS, ALL_PARTS, DEFAULT_BOARD_COLS, ALL_TEACHER_COLS,
  type ReportPart, type BoardCol, type TeacherCol,
} from "./PromoReport";
import { StudentPointsModal } from "./StudentPointsModal";
import { ScopeTabs } from "./ScopeTabs";
import { toAr } from "../../../lib/format";

type SectionKey = "all" | "male" | "female";
const toggle = <T,>(list: T[], v: T) => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);
const SECTION_TABS = [
  { value: "all", label: "الكل", icon: "ti-users" },
  { value: "male", label: "قسم البنين", icon: "ti-user" },
  { value: "female", label: "قسم البنات", icon: "ti-user-heart" },
] as const;

/**
 * «تقرير الإنجاز والتميّز»: pick the section, period, masjid and halqa. The
 * report shows as ordinary cards on the page; the A4 PDF pages are drawn
 * off-screen only while «تنزيل PDF» is making the file.
 */
export function PromoReportSection() {
  const { genderScope } = usePortal();
  const [period, setPeriod] = useState<RankPeriod>("month");
  // Follows the sidebar's النطاق by default: الكل / بنين / بنات.
  const [section, setSection] = useState<SectionKey>(
    genderScope === "female" ? "female" : genderScope === "male" ? "male" : "all",
  );
  const today = todayKey();
  const [from, setFrom] = useState(`${today.slice(0, 7)}-01`);
  const [to, setTo] = useState(today);
  // Several masajid / halqas can be chosen; none = all.
  const [selMasajid, setSelMasajid] = useState<string[]>([]);
  const [selTracks, setSelTracks] = useState<string[]>([]);
  // «تخصيص التقرير»: which parts and table columns appear (screen and PDF).
  const [customOpen, setCustomOpen] = useState(false);
  const [parts, setParts] = useState<ReportPart[]>(ALL_PARTS);
  const [boardCols, setBoardCols] = useState<BoardCol[]>(DEFAULT_BOARD_COLS);
  const [teacherCols, setTeacherCols] = useState<TeacherCol[]>(ALL_TEACHER_COLS);
  const [making, setMaking] = useState(false);
  const [detail, setDetail] = useState<RankStudent | null>(null);
  const { data: masajid = [] } = useMasajid();
  const { data: tracks = [] } = useTracks();
  const rankings = useRankings(period, true, {
    from, to, masjid: selMasajid.join(","), track: selTracks.join(","), withAll: section === "all",
  });

  // Sections come from the masajid this user can see (a supervisor: their own).
  const hasMale = masajid.some((m) => m.gender === "male");
  const hasFemale = masajid.some((m) => m.gender === "female");
  const available = SECTION_TABS.filter((t) =>
    t.value === "all" ? hasMale && hasFemale : t.value === "male" ? hasMale : hasFemale,
  );
  const active: SectionKey | undefined = available.some((t) => t.value === section)
    ? section
    : available[0]?.value;
  // Masajid of the chosen section only (a masjid belongs to one section).
  const sectionMasajid = masajid
    .filter((m) => active === "all" || m.gender === active)
    .sort((a, b) => a.name.localeCompare(b.name, "ar"));
  const masjidName = selMasajid.length === 1 ? masajid.find((m) => m._id === selMasajid[0])?.name : undefined;
  // Halaqat (المسارات) of the chosen masjid, or of the whole section grouped by masjid.
  const masjidOf = (t: (typeof tracks)[number]) => (typeof t.masjid === "string" ? t.masjid : t.masjid?._id);
  const trackGroups = sectionMasajid
    .filter((m) => !selMasajid.length || selMasajid.includes(m._id))
    .map((m) => ({
      masjid: m,
      tracks: tracks
        .filter((t) => masjidOf(t) === m._id)
        .sort((a, b) => a.title.localeCompare(b.title, "ar")),
    }))
    .filter((g) => g.tracks.length > 0);
  const trackCount = trackGroups.reduce((n, g) => n + g.tracks.length, 0);
  const trackName = selTracks.length === 1 ? tracks.find((t) => t._id === selTracks[0])?.title : undefined;
  const scopeName = trackName ?? masjidName;
  const data = rankings.data;
  const sectionData = active ? data?.sections[active] : undefined;
  const invalidRange = period === "custom" && (!from || !to || from > to);

  async function download() {
    if (!data || !sectionData || making) return;
    const toastId = toast.loading("جارٍ تجهيز التقرير… ٠٪");
    try {
      // Draw the A4 pages off-screen, capture them, then drop them again.
      flushSync(() => setMaking(true));
      await document.fonts.ready;
      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
      const pages = Array.from(document.querySelectorAll<HTMLElement>(".prs-offscreen .pr-page"));
      await downloadPagesPdf(
        pages,
        `تقرير-الإنجاز-${scopeName ?? (active === "male" ? "البنين" : active === "female" ? "البنات" : "الكل")}-${data.to}`,
        (done) =>
          toast.loading(`جارٍ تجهيز التقرير… ${toAr(Math.round((done / pages.length) * 100))}٪`, {
            id: toastId,
          }),
      );
      toast.success("تم تنزيل التقرير", { id: toastId });
    } catch (e) {
      toast.error((e as Error)?.message || "تعذّر إنشاء ملف PDF", { id: toastId });
    } finally {
      setMaking(false);
    }
  }

  return (
    <section className="prs">
      <div className="prs-head">
        <div>
          <h3>
            <i className="ti ti-award" /> تقرير الإنجاز والتميّز
          </h3>
          <p>أوائل الطلاب والحلقات والمعلمين — قابل للتنزيل والمشاركة PDF</p>
        </div>
        <button
          type="button"
          className="topbar-btn btn-primary"
          onClick={download}
          disabled={making || rankings.isFetching || !sectionData || invalidRange}
        >
          <i className={`ti ${making ? "ti-loader-2 lp-spin" : "ti-file-type-pdf"}`} />{" "}
          {making ? "جارٍ التجهيز…" : "تنزيل PDF"}
        </button>
      </div>
      <div className="card prs-bar">
        <div className="prs-filters">
          {available.length > 1 && (
            <ScopeTabs
              value={active ?? "male"}
              onChange={(v) => {
                setSection(v as SectionKey);
                setSelMasajid([]);
                setSelTracks([]);
              }}
              options={available.map((t) => ({ value: t.value, label: t.label, icon: t.icon }))}
            />
          )}
          <ScopeTabs
            value={period}
            onChange={(v) => setPeriod(v as RankPeriod)}
            options={(["week", "month", "lastMonth", "all", "custom"] as const).map((p) => ({
              value: p,
              label: PERIOD_LABEL[p],
              icon: p === "custom" ? "ti-calendar-search" : "ti-calendar",
            }))}
          />
          {period === "custom" && (
            <div className="prs-range">
              <label>
                من{" "}
                <input className="form-input" type="date" value={from} max={to}
                  onChange={(e) => e.target.value && setFrom(e.target.value)} />
              </label>
              <label>
                إلى{" "}
                <input className="form-input" type="date" value={to} min={from} max={today}
                  onChange={(e) => e.target.value && setTo(e.target.value)} />
              </label>
            </div>
          )}
          <button type="button" className={`topbar-btn ${customOpen ? "btn-primary" : "btn-ghost"}`}
            onClick={() => setCustomOpen((o) => !o)} aria-expanded={customOpen}>
            <i className="ti ti-adjustments" /> تخصيص التقرير
          </button>
        </div>
        {customOpen && (
          <div className="prs-custom">
            {sectionMasajid.length > 1 && (
              <fieldset>
                <legend>{active === "female" ? "الدور" : active === "all" ? "الجوامع والدور" : "الجوامع"} {selMasajid.length ? `(${toAr(selMasajid.length)})` : "(الكل)"}</legend>
                {sectionMasajid.map((m) => (
                  <label key={m._id} className="prs-chip">
                    <input type="checkbox" checked={selMasajid.includes(m._id)}
                      onChange={() => { setSelMasajid(toggle(selMasajid, m._id)); setSelTracks([]); }} /> {m.name}
                  </label>
                ))}
              </fieldset>
            )}
            {trackCount > 1 && (
              <fieldset>
                <legend>الحلقات {selTracks.length ? `(${toAr(selTracks.length)})` : "(الكل)"}</legend>
                {trackGroups.flatMap((g) => g.tracks.map((t) => (
                  <label key={t._id} className="prs-chip">
                    <input type="checkbox" checked={selTracks.includes(t._id)} onChange={() => setSelTracks(toggle(selTracks, t._id))} />{" "}
                    {t.title}{trackGroups.length > 1 && <small> · {g.masjid.name}</small>}
                  </label>
                )))}
              </fieldset>
            )}
            <fieldset>
              <legend>أقسام التقرير</legend>
              {REPORT_PARTS.map(([k, l]) => (
                <label key={k} className="prs-chip">
                  <input type="checkbox" checked={parts.includes(k)} onChange={() => setParts(toggle(parts, k))} /> {l}
                </label>
              ))}
            </fieldset>
            {parts.includes("board") && (
              <fieldset>
                <legend>أعمدة لوحة الشرف</legend>
                {BOARD_COLS.map(([k, l]) => (
                  <label key={k} className="prs-chip">
                    <input type="checkbox" checked={boardCols.includes(k)} onChange={() => setBoardCols(toggle(boardCols, k))} /> {l}
                  </label>
                ))}
              </fieldset>
            )}
            {parts.includes("teachers") && (
              <fieldset>
                <legend>أعمدة ترتيب المعلمين</legend>
                {TEACHER_COLS.map(([k, l]) => (
                  <label key={k} className="prs-chip">
                    <input type="checkbox" checked={teacherCols.includes(k)} onChange={() => setTeacherCols(toggle(teacherCols, k))} /> {l}
                  </label>
                ))}
              </fieldset>
            )}
          </div>
        )}
      </div>

      {rankings.isError && <p className="prs-error">{(rankings.error as Error).message}</p>}
      {rankings.isLoading ? (
        <div className="prw-skel" aria-label="جارٍ التحميل">
          {[0, 1, 2].map((i) => (
            <span key={i} className="skl" />
          ))}
        </div>
      ) : data && sectionData && active ? (
        <div className={`prw-wrap ${rankings.isFetching ? "is-fetching" : ""}`} aria-busy={rankings.isFetching}>
          {rankings.isFetching && (
            <span className="prw-loading">
              <i className="ti ti-loader-2 lp-spin" /> جارٍ التحديث…
            </span>
          )}
          <PromoReport
            web
            section={active}
            data={sectionData}
            period={data.period}
            from={data.from}
            to={data.to}
            scopeName={scopeName}
            parts={parts}
            boardCols={boardCols}
            teacherCols={teacherCols}
            onStudent={setDetail}
          />
        </div>
      ) : null}

      {making && data && sectionData && active && (
        <div className="prs-offscreen" aria-hidden="true">
          <PromoReport
            section={active}
            data={sectionData}
            period={data.period}
            from={data.from}
            to={data.to}
            scopeName={scopeName}
            parts={parts}
            boardCols={boardCols}
            teacherCols={teacherCols}
          />
        </div>
      )}
      {data && (
        <StudentPointsModal student={detail} from={data.from} to={data.to} onClose={() => setDetail(null)} />
      )}
    </section>
  );
}
