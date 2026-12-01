import { useState } from "react";
import { flushSync } from "react-dom";
import { toast } from "sonner";
import { usePortal } from "../../context/PortalContext";
import { useRankings, PERIOD_LABEL, type RankPeriod, type RankStudent } from "../../api/rankings";
import { useMasajid } from "../../api/masajid";
import { useTracks } from "../../api/tracks";
import { todayKey } from "../../lib/dailyReport";
import { downloadPagesPdf } from "../../lib/pdfPages";
import { PromoReport } from "./PromoReport";
import { StudentPointsModal } from "./StudentPointsModal";
import { toAr } from "../../../lib/format";
import { cn } from "@/lib/utils";
import {
  NdAlert,
  NdBadge,
  NdBarRank,
  NdButton,
  NdCard,
  NdEmpty,
  NdInput,
  NdProgressSteps,
  NdRadioCards,
  NdSegmented,
  NdSelect,
  NdSkeleton,
  Ti,
} from "@/redesign/components";

type SectionKey = "all" | "male" | "female";
const SECTION_TABS = [
  { value: "all", label: "الكل", icon: "ti-users" },
  { value: "male", label: "قسم البنين", icon: "ti-user" },
  { value: "female", label: "قسم البنات", icon: "ti-user-heart" },
] as const;

/** UI-only: which scope the report covers (maps onto the masjid / track filters). */
type ReportKind = "section" | "masjid" | "track";

/** Shorten long Arabic names / titles for chart axis labels (tooltip keeps the same label). */
const shortName = (s: string) => s.split(/\s+/).slice(0, 2).join(" ");
const shortTitle = (s: string) => (s.length > 14 ? `${s.slice(0, 13)}…` : s);

/** The web preview reuses the PDF's light «pr-*» blocks; in dark mode lift the
 *  bits that sit directly on the card (headings, notes, bars) onto tokens. */
const PREVIEW_DARK = cn(
  "dark:[&_.prw]:text-foreground dark:[&_.pr-h2]:text-foreground dark:[&_.pr-bar-value]:text-foreground",
  "dark:[&_.pr-note]:text-muted-foreground dark:[&_.pr-empty]:text-muted-foreground dark:[&_.pr-bar-label_span]:text-muted-foreground",
  "dark:[&_.pr-bar]:bg-primary",
);

/**
 * «تقرير الإنجاز والتميّز»: pick the section, period, masjid and halqa. The
 * report shows as ordinary cards on the page; the A4 PDF pages are drawn
 * off-screen only while «تصدير PDF» is making the file.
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
  const [masjid, setMasjid] = useState("");
  const [track, setTrack] = useState("");
  const [making, setMaking] = useState(false);
  const [detail, setDetail] = useState<RankStudent | null>(null);
  const [kindPick, setKindPick] = useState<ReportKind>("section");
  const { data: masajid = [] } = useMasajid();
  const { data: tracks = [] } = useTracks();
  const rankings = useRankings(period, true, { from, to, masjid, track, withAll: section === "all" });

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
  const masjidName = masajid.find((m) => m._id === masjid)?.name;
  // Halaqat (المسارات) of the chosen masjid, or of the whole section grouped by masjid.
  const masjidOf = (t: (typeof tracks)[number]) => (typeof t.masjid === "string" ? t.masjid : t.masjid?._id);
  const trackGroups = sectionMasajid
    .filter((m) => !masjid || m._id === masjid)
    .map((m) => ({
      masjid: m,
      tracks: tracks
        .filter((t) => masjidOf(t) === m._id)
        .sort((a, b) => a.title.localeCompare(b.title, "ar")),
    }))
    .filter((g) => g.tracks.length > 0);
  const trackName = tracks.find((t) => t._id === track)?.title;
  const scopeName = trackName ?? masjidName;
  const data = rankings.data;
  const sectionData = active ? data?.sections[active] : undefined;
  const invalidRange = period === "custom" && (!from || !to || from > to);

  // ── UI-only: report-type cards (same filters as before, picked as a type) ──
  const sectionTrackCount = tracks.filter((t) => sectionMasajid.some((m) => m._id === masjidOf(t))).length;
  const kinds: { value: ReportKind; label: string; desc: string; icon: string }[] = [
    { value: "section", label: "تقرير القسم", desc: "كل الطلاب والحلقات والمعلمين في القسم", icon: "ti-building-community" },
    ...(sectionMasajid.length > 1
      ? [{ value: "masjid" as const, label: "تقرير مسجد", desc: "مسجد أو دار واحدة بحلقاتها", icon: "ti-building-mosque" }]
      : []),
    ...(sectionTrackCount > 1
      ? [{ value: "track" as const, label: "تقرير حلقة", desc: "مسار واحد بطلابه ومعلمه", icon: "ti-users-group" }]
      : []),
  ];
  const kind: ReportKind = kinds.some((k) => k.value === kindPick) ? kindPick : "section";
  const needsPick = (kind === "masjid" && !masjid) || (kind === "track" && !track);
  const sectionLabel = SECTION_TABS.find((t) => t.value === active)?.label;
  const pickKind = (k: string) => {
    setKindPick(k as ReportKind);
    if (k === "section") {
      setMasjid("");
      setTrack("");
    } else if (k === "masjid") setTrack("");
    else setMasjid("");
  };
  const rankedTracks = sectionData?.tracks.filter((t) => t.ranked) ?? [];
  const trackChart = rankedTracks.slice(0, 8).map((t) => ({ name: shortTitle(t.title), points: t.points }));
  const studentChart = (sectionData?.students ?? [])
    .filter((s) => s.points > 0)
    .slice(0, 8)
    .map((s) => ({ name: shortName(s.name), points: s.points }));
  const canExport = !(making || rankings.isFetching || !sectionData || invalidRange || needsPick);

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

  const stepNo = (n: number) => (
    <span className="grid size-7 shrink-0 place-items-center rounded-full bg-primary text-[13px] font-extrabold text-primary-foreground tabular-nums">
      {toAr(n)}
    </span>
  );

  return (
    <section className="flex min-w-0 flex-col gap-5">
      {/* ── Header + flow ── */}
      <div className="flex flex-col gap-4 rounded-2xl border border-border bg-card p-5">
        <div className="flex min-w-0 items-start gap-3">
          <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-secondary text-gold-ink">
            <Ti name="ti-award" className="text-2xl" />
          </span>
          <div className="min-w-0">
            <h3 className="text-lg font-extrabold">تقرير الإنجاز والتميّز</h3>
            <p className="text-[13px] leading-6 text-muted-foreground">
              أوائل الطلاب والحلقات والمعلمين — قابل للتنزيل والمشاركة PDF
            </p>
          </div>
        </div>
        <NdProgressSteps steps={["نوع التقرير", "المعاينة", "التصدير"]} current={needsPick ? 0 : making ? 2 : 1} />
      </div>

      {/* ── Step 1: type + scope + period ── */}
      <NdCard title={<span className="flex items-center gap-2.5">{stepNo(1)} اختر نوع التقرير</span>}>
        <div className="flex flex-col gap-5">
          {available.length > 1 && (
            <div className="flex flex-col gap-2">
              <span className="text-[13px] font-bold text-muted-foreground">القسم</span>
              <NdSegmented
                value={active ?? "male"}
                onChange={(v) => {
                  setSection(v as SectionKey);
                  setMasjid("");
                  setTrack("");
                }}
                options={available.map((t) => ({ value: t.value, label: t.label, icon: t.icon }))}
              />
            </div>
          )}

          <div className="lg:[&>[role=radiogroup]]:grid-cols-3">
            <NdRadioCards options={kinds} value={kind} onChange={pickKind} />
          </div>

          {kind === "masjid" && (
            <div className="flex max-w-md flex-col gap-2">
              <span className="text-[13px] font-bold text-muted-foreground">المسجد</span>
              <NdSelect
                value={masjid}
                onChange={(v) => {
                  setMasjid(v);
                  setTrack("");
                }}
                placeholder={active === "female" ? "اختر الدار" : "اختر المسجد"}
                options={sectionMasajid.map((m) => ({ value: m._id, label: m.name }))}
              />
            </div>
          )}
          {kind === "track" && (
            <div className="flex max-w-md flex-col gap-2">
              <span className="text-[13px] font-bold text-muted-foreground">الحلقة</span>
              <NdSelect
                value={track}
                onChange={(v) => setTrack(v)}
                placeholder="اختر الحلقة"
                options={trackGroups.flatMap((g) =>
                  g.tracks.map((t) => ({
                    value: t._id,
                    label: sectionMasajid.length > 1 ? `${t.title} — ${g.masjid.name}` : t.title,
                  })),
                )}
              />
            </div>
          )}

          <div className="flex flex-col gap-2">
            <span className="text-[13px] font-bold text-muted-foreground">الفترة</span>
            <NdSegmented
              value={period}
              onChange={(v) => setPeriod(v as RankPeriod)}
              options={(["week", "month", "lastMonth", "all", "custom"] as const).map((p) => ({
                value: p,
                label: PERIOD_LABEL[p],
                icon: p === "custom" ? "ti-calendar-search" : "ti-calendar",
              }))}
            />
            {period === "custom" && (
              <div className="grid max-w-md grid-cols-1 gap-3 sm:grid-cols-2">
                <label className="flex flex-col gap-1 text-[13px] font-bold text-muted-foreground">
                  من
                  <NdInput type="date" value={from} max={to}
                    onChange={(e) => e.target.value && setFrom(e.target.value)} />
                </label>
                <label className="flex flex-col gap-1 text-[13px] font-bold text-muted-foreground">
                  إلى
                  <NdInput type="date" value={to} min={from} max={today}
                    onChange={(e) => e.target.value && setTo(e.target.value)} />
                </label>
              </div>
            )}
          </div>
        </div>
      </NdCard>

      {rankings.isError && (
        <NdAlert tone="danger">{(rankings.error as Error).message}</NdAlert>
      )}

      {/* ── Step 2 (preview) + Step 3 (export) ── */}
      <div className="grid min-w-0 grid-cols-1 items-start gap-5 lg:grid-cols-[minmax(0,1fr)_300px]">
        <NdCard
          className="min-w-0"
          title={<span className="flex items-center gap-2.5">{stepNo(2)} معاينة التقرير</span>}
          headerExtra={
            rankings.isFetching && !rankings.isLoading ? (
              <NdBadge tone="info">جارٍ التحديث…</NdBadge>
            ) : null
          }
        >
          {needsPick ? (
            <NdEmpty icon={kind === "masjid" ? "ti-building-mosque" : "ti-users-group"}>
              {kind === "masjid" ? "اختر المسجد لعرض المعاينة" : "اختر الحلقة لعرض المعاينة"}
            </NdEmpty>
          ) : rankings.isLoading ? (
            <div className="flex flex-col gap-4" aria-label="جارٍ التحميل">
              <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
                {[0, 1, 2, 3].map((i) => (
                  <NdSkeleton key={i} className="h-20" />
                ))}
              </div>
              <NdSkeleton className="h-56" />
              <NdSkeleton className="h-56" />
            </div>
          ) : data && sectionData && active ? (
            <div
              className={cn("flex min-w-0 flex-col gap-5 transition-opacity", rankings.isFetching && "pointer-events-none opacity-55")}
              aria-busy={rankings.isFetching}
            >
              <div className="flex flex-wrap items-center gap-2">
                <NdBadge tone="brand">{scopeName ?? sectionLabel}</NdBadge>
                <NdBadge tone="gold">{PERIOD_LABEL[data.period]}</NdBadge>
              </div>
              {(trackChart.length > 1 && kind !== "track") || studentChart.length > 1 ? (
                <div className="grid min-w-0 grid-cols-1 gap-4 xl:grid-cols-2">
                  {trackChart.length > 1 && kind !== "track" && (
                    <div className="min-w-0 rounded-2xl border border-border p-4">
                      <div className="mb-2 flex items-center gap-2 text-[13px] font-bold text-muted-foreground">
                        <Ti name="ti-users-group" className="text-gold-ink" /> نقاط الحلقات
                      </div>
                      <NdBarRank data={trackChart} xKey="name" yKey="points" label="نقطة" height={240} highlight={trackChart[0]?.name} />
                    </div>
                  )}
                  {studentChart.length > 1 && (
                    <div className="min-w-0 rounded-2xl border border-border p-4">
                      <div className="mb-2 flex items-center gap-2 text-[13px] font-bold text-muted-foreground">
                        <Ti name="ti-star" className="text-gold-ink" /> أعلى الطلاب نقاطاً
                      </div>
                      <NdBarRank data={studentChart} xKey="name" yKey="points" label="نقطة" height={240} highlight={studentChart[0]?.name} />
                    </div>
                  )}
                </div>
              ) : null}
              <div className={cn("min-w-0", PREVIEW_DARK)}>
                <PromoReport
                  web
                  section={active}
                  data={sectionData}
                  period={data.period}
                  from={data.from}
                  to={data.to}
                  scopeName={scopeName}
                  onStudent={setDetail}
                />
              </div>
            </div>
          ) : (
            <NdEmpty icon="ti-chart-bar-off">لا توجد بيانات لهذا النطاق</NdEmpty>
          )}
        </NdCard>

        <aside className="sticky bottom-3 z-10 min-w-0 rounded-2xl border border-border bg-card p-4 shadow-lg lg:top-4 lg:bottom-auto lg:p-5 lg:shadow-none">
          <div className="mb-4 hidden items-center gap-2.5 text-base font-extrabold lg:flex">
            {stepNo(3)} التصدير
          </div>
          <dl className="mb-4 hidden flex-col gap-2 text-[13px] lg:flex">
            <div className="flex justify-between gap-3">
              <dt className="text-muted-foreground">النوع</dt>
              <dd className="min-w-0 truncate font-bold">{kinds.find((k) => k.value === kind)?.label}</dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt className="text-muted-foreground">النطاق</dt>
              <dd className="min-w-0 truncate font-bold">{scopeName ?? sectionLabel ?? "—"}</dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt className="text-muted-foreground">الفترة</dt>
              <dd className="min-w-0 truncate font-bold">{PERIOD_LABEL[period]}</dd>
            </div>
          </dl>
          <NdButton
            size="lg"
            className="w-full"
            icon={making ? "ti-loader-2 lp-spin" : "ti-file-type-pdf"}
            onClick={download}
            disabled={!canExport}
          >
            {making ? "جارٍ التجهيز…" : "تصدير PDF"}
          </NdButton>
          <p className="mt-2 hidden text-xs leading-5 text-muted-foreground lg:block">
            ملف A4 جاهز للطباعة والمشاركة
          </p>
        </aside>
      </div>

      {making && data && sectionData && active && (
        <div className="prs-offscreen" aria-hidden="true">
          <PromoReport
            section={active}
            data={sectionData}
            period={data.period}
            from={data.from}
            to={data.to}
            scopeName={scopeName}
          />
        </div>
      )}
      {data && (
        <StudentPointsModal student={detail} from={data.from} to={data.to} onClose={() => setDetail(null)} />
      )}
    </section>
  );
}
