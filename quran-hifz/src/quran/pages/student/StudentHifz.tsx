import { usePortal } from "../../context/PortalContext";
import { NdBadge, NdEmpty, NdJuzGrid, NdProgress, Ti, type NdTone } from "@/redesign/components";
import { useTopbar } from "../../context/useTopbar";
import { Card } from "../../components/common/Card";
import { Badge, type BadgeTone } from "../../components/common/Badge";
import { SkeletonTable } from "../../components/common/Skeleton";
import { useHifz } from "../../api/hifz";
import { useStudent } from "../../api/students";
import { Pagination } from "../../components/common/Pagination";
import { SortTh, TableToolbar, TableFilter } from "../../components/common/TableTools";
import { useTableControls } from "../../lib/useTableControls";
import { toAr, pct, AR_LOCALE } from "../../../lib/format";
import { useStudentJuz } from "../../lib/useStudentJuz";
import { surahName } from "../../lib/quranRange/schedule";
import { isSlice, segmentReversed, type QuranPlan } from "../../api/quran-plans";
import { orientSlice } from "../../lib/quranRange";

const PATH_GOAL: Record<string, number> = {
  "حفظ كامل": 30,
  "عشرون جزءاً": 20,
  "عشرة أجزاء": 10,
  "خمسة أجزاء": 5,
};
const TYPE_TONE: Record<string, NdTone> = { حفظ: "success", مراجعة: "info", ختمة: "gold" };

function getId(v: unknown): string | undefined {
  if (v && typeof v === "object" && "_id" in v) return (v as { _id: string })._id;
  return typeof v === "string" ? v : undefined;
}

/** Today's ward of one plan as «سورة آية — سورة آية» lines. */
function todayLines(plan: QuranPlan): { type: string; text: string }[] {
  return (plan.todayAssignments ?? []).map((a) => ({
    type: a.type,
    text: isSlice(a)
      ? (() => {
          const o = orientSlice(a, segmentReversed(plan, a.type));
          return `${surahName(o.surahStart)} ${toAr(o.ayahStart)} — ${surahName(o.surahEnd)} ${toAr(o.ayahEnd)}`;
        })()
      : "ورد حر — يحدده أستاذك في الحلقة",
  }));
}

function tone(status: string): BadgeTone {
  if (status === "مكتمل") return "green";
  if (status === "جارٍ") return "gold";
  return "gray";
}

const STATUS_ORDER: Record<string, number> = { مكتمل: 0, جارٍ: 1, "لم يبدأ": 2 };

/** «YYYY-MM» of a date (local time) — the month filter's value. */
function monthKey(d: string): string {
  const x = new Date(d);
  return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, "0")}`;
}

/** Month options present in the data, newest first. */
function monthOptions(dates: string[]): { value: string; label: string }[] {
  return Array.from(new Set(dates.map(monthKey)))
    .sort()
    .reverse()
    .map((k) => {
      const [y, m] = k.split("-").map(Number);
      return {
        value: k,
        label: new Date(y, m - 1, 1).toLocaleDateString(AR_LOCALE, {
          month: "long",
          year: "numeric",
        }),
      };
    });
}

export function StudentHifz() {
  const { user } = usePortal();
  const { data: hifzEntries = [], isLoading } = useHifz(user?.profileId);
  const { data: student } = useStudent(user?.profileId);

  useTopbar("ti-book", "خطة حفظي");

  const juz = useStudentJuz(user?.profileId, getId(student?.track));

  const t = useTableControls(hifzEntries, {
    search: (e) => [
      e.surah,
      e.surahNumber,
      toAr(e.surahNumber),
      e.status,
      e.completionDate ? new Date(e.completionDate).toLocaleDateString(AR_LOCALE) : "",
      e.notes,
    ],
    sorters: {
      num: (e) => e.surahNumber,
      surah: (e) => e.surah,
      status: (e) => STATUS_ORDER[e.status] ?? 3,
      date: (e) => e.completionDate,
    },
    filters: {
      status: (e, v) => e.status === v,
      month: (e, v) => !!e.completionDate && monthKey(e.completionDate) === v,
    },
    initialSort: { key: "num", dir: "asc" },
  });

  const goal = PATH_GOAL[student?.path ?? ""] ?? 30;
  const done = juz.summary.done;
  const goalPct = Math.min(100, (done / goal) * 100);
  const activePlans = juz.plans.filter((p) => p.status === "نشطة");
  const today = activePlans.flatMap(todayLines);
  const juzRanges = Object.fromEntries(
    juz.rows.map((r) => [
      r.juz,
      {
        from: `${surahName(r.from.surahNumber)} ${toAr(r.from.ayah)}`,
        to: `${surahName(r.to.surahNumber)} ${toAr(r.to.ayah)}`,
      },
    ]),
  );

  return (
    <div className="flex flex-col gap-5">
      {/* Hero: goal of the path + today's ward */}
      <section className="relative overflow-hidden rounded-3xl bg-deep p-6 text-gold-50 sm:p-8">
        <div
          aria-hidden
          className="pointer-events-none absolute -top-24 -left-16 size-72 rounded-full bg-gold-400/10 blur-3xl"
        />
        <div className="relative grid gap-6 lg:grid-cols-[1fr_1fr] lg:items-center">
          <div className="flex flex-col gap-4">
            <div className="flex items-center gap-2 text-sm text-gold-50/70">
              <Ti name="ti-target" /> هدفي: {student?.path ?? "حفظ كامل"}
            </div>
            <p className="text-5xl font-extrabold tabular-nums">
              {toAr(done)}
              <span className="ms-2 text-xl font-bold text-gold-300">/ {toAr(goal)} جزءاً</span>
            </p>
            <NdProgress pct={goalPct} variant="gold" className="h-2.5 bg-white/15" />
            <p className="text-sm text-gold-50/85">
              أنجزت <b className="text-gold-200">{pct(goalPct)}</b> من هدفك
              {juz.summary.inProgress > 0 && ` · تحفظ الآن في ${toAr(juz.summary.inProgress)} جزء`}
            </p>
          </div>
          <div className="rounded-2xl bg-white/[0.07] p-4">
            <p className="mb-3 flex items-center gap-2 text-sm font-bold text-gold-200">
              <Ti name="ti-calendar-star" /> وِرد اليوم
            </p>
            {today.length === 0 ? (
              <p className="text-sm text-gold-50/70">
                لا يوجد وِرد مطلوب اليوم — يوم راحة أو مراجعة ذاتية 🌙
              </p>
            ) : (
              <ul className="flex flex-col gap-2">
                {today.map((t, i) => (
                  <li key={i} className="flex flex-wrap items-center gap-2">
                    <NdBadge tone={TYPE_TONE[t.type] ?? "gold"} dot={false}>
                      {t.type}
                    </NdBadge>
                    <b className="text-base font-extrabold">{t.text}</b>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </section>

      {/* Plans: each segment's range and progress */}
      <Card icon="ti-route" title="خطط الحفظ والمراجعة">
        {activePlans.length === 0 ? (
          <NdEmpty icon="ti-book">لا توجد خطة نشطة بعد. تظهر هنا حين يضيف أستاذك خطة لك.</NdEmpty>
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {activePlans.flatMap((plan) =>
              plan.segments.map((seg, i) => {
                const percent = seg.progress?.percent ?? 0;
                return (
                  <article
                    key={`${plan._id}-${i}`}
                    className="flex flex-col gap-3 rounded-2xl border border-border bg-surface-2/50 p-4"
                  >
                    <header className="flex items-center justify-between gap-2">
                      <span className="flex items-center gap-2">
                        <NdBadge tone={TYPE_TONE[seg.type] ?? "gold"} dot={false}>
                          {seg.type}
                        </NdBadge>
                        <b className="text-sm font-extrabold">{plan.name}</b>
                      </span>
                      <span className="text-lg font-extrabold text-brand tabular-nums">
                        {pct(percent)}
                      </span>
                    </header>
                    {seg.rangeStart && seg.rangeEnd ? (
                      <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2 text-center">
                        <span className="rounded-xl bg-card px-2 py-2">
                          <small className="block text-[11px] text-muted-foreground">من</small>
                          <b className="text-sm font-extrabold">
                            {surahName(seg.rangeStart.surahNumber)} {toAr(seg.rangeStart.ayah)}
                          </b>
                        </span>
                        <Ti name="ti-arrow-left" className="text-muted-foreground" />
                        <span className="rounded-xl bg-card px-2 py-2">
                          <small className="block text-[11px] text-muted-foreground">إلى</small>
                          <b className="text-sm font-extrabold">
                            {surahName(seg.rangeEnd.surahNumber)} {toAr(seg.rangeEnd.ayah)}
                          </b>
                        </span>
                      </div>
                    ) : (
                      <p className="text-sm text-muted-foreground">ورد حر بلا نطاق محدد</p>
                    )}
                    <NdProgress pct={percent} className="h-2" />
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
                      {seg.progress && (
                        <span className="tabular-nums">
                          {toAr(seg.progress.completed)} من {toAr(seg.progress.total)} حلقة
                        </span>
                      )}
                      {seg.days.length > 0 && (
                        <span className="flex items-center gap-1">
                          <Ti name="ti-calendar" /> {seg.days.join("، ")}
                        </span>
                      )}
                    </div>
                  </article>
                );
              }),
            )}
          </div>
        )}
      </Card>

      {/* Juz map */}
      <Card icon="ti-layout-grid" title="خريطة الأجزاء">
        <NdJuzGrid done={juz.done} current={juz.current} ranges={juzRanges} />
      </Card>

      {/* Legacy per-surah log — only when the teacher recorded one */}
      {hifzEntries.length > 0 && (
        <Card icon="ti-list" title="السور المسجّلة">
          <TableToolbar
            t={t}
            placeholder="البحث باسم السورة أو رقمها أو الحالة..."
            noun="سورة"
            sortOptions={[
              { key: "num", label: "رقم السورة" },
              { key: "surah", label: "السورة" },
              { key: "status", label: "الحالة" },
              { key: "date", label: "تاريخ الختم" },
            ]}
          >
            <TableFilter
              t={t}
              k="status"
              label="كل الحالات"
              options={[
                { value: "مكتمل", label: "مكتمل" },
                { value: "جارٍ", label: "جارٍ" },
                { value: "لم يبدأ", label: "لم يبدأ" },
              ]}
            />
            <TableFilter
              t={t}
              k="month"
              label="شهر الختم: الكل"
              options={monthOptions(
                hifzEntries.flatMap((e) => (e.completionDate ? [e.completionDate] : [])),
              )}
            />
          </TableToolbar>

          {isLoading && <SkeletonTable cols={4} rows={6} />}
          {!isLoading && (
            <>
              <div className="tbl-wrap">
                <table className="tbl">
                  <thead>
                    <tr>
                      <SortTh t={t} k="num">
                        #
                      </SortTh>
                      <SortTh t={t} k="surah">
                        السورة
                      </SortTh>
                      <SortTh t={t} k="status">
                        الحالة
                      </SortTh>
                      <SortTh t={t} k="date">
                        تاريخ الختم
                      </SortTh>
                    </tr>
                  </thead>
                  <tbody>
                    {t.pageRows.map((e) => (
                      <tr key={e._id}>
                        <td style={{ color: "var(--text3)", fontSize: 12 }}>
                          {toAr(e.surahNumber)}
                        </td>
                        <td style={{ fontWeight: 600 }}>{e.surah}</td>
                        <td>
                          <Badge tone={tone(e.status)}>{e.status}</Badge>
                        </td>
                        <td style={{ fontSize: 12, color: "var(--text2)" }}>
                          {e.completionDate
                            ? new Date(e.completionDate).toLocaleDateString(AR_LOCALE)
                            : "—"}
                        </td>
                      </tr>
                    ))}
                    {hifzEntries.length === 0 && (
                      <tr>
                        <td
                          colSpan={4}
                          style={{ textAlign: "center", color: "var(--text3)", padding: 24 }}
                        >
                          لا توجد سور مسجلة بعد
                        </td>
                      </tr>
                    )}
                    {hifzEntries.length > 0 && t.total === 0 && (
                      <tr>
                        <td
                          colSpan={4}
                          style={{ textAlign: "center", color: "var(--text3)", padding: 24 }}
                        >
                          لا توجد نتائج مطابقة لبحثك
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
              <div className="tbl-pager">
                <Pagination
                  page={t.page}
                  pageSize={t.pageSize}
                  total={t.total}
                  onChange={t.setPage}
                />
              </div>
            </>
          )}
        </Card>
      )}
    </div>
  );
}
