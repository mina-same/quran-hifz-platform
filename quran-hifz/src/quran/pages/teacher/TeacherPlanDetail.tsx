import { useState } from "react";
import { toast } from "sonner";
import { usePortal } from "../../context/PortalContext";
import { useTopbar } from "../../context/useTopbar";
import {
  useQuranPlan, useDeleteQuranPlan,
  PLAN_DETAIL_ID_KEY, PLAN_FORM_HANDOFF_KEY,
  segmentReversed, isOpenPlan, isSlice,
  type RangePoint,
} from "../../api/quran-plans";
import { OpenWardLog } from "../../components/common/OpenWardLog";
import { SURAHS } from "../../data/surahs";
import { isReversedRange, orientSlice } from "../../lib/quranRange";
import { Card } from "../../components/common/Card";
import { Badge } from "../../components/common/Badge";
import { SkeletonCard } from "../../components/common/Skeleton";
import { AR_LOCALE } from "@/lib/format";
import { Pagination } from "../../components/common/Pagination";
import { SortTh, TableToolbar, TableFilter } from "../../components/common/TableTools";
import { useTableControls } from "../../lib/useTableControls";
import type { QuranPlan } from "../../api/quran-plans";
import { NdBadge, NdButton, NdEmpty, NdModal, NdProgress, Ti, type NdTone } from "@/redesign/components";
import { cn } from "@/lib/utils";

function surahName(n: number) {
  return SURAHS.find((s) => s.number === n)?.name ?? "";
}
function pointLabel(p: RangePoint) {
  return `${surahName(p.surahNumber)} : ${p.ayah}`;
}
function getName(v: { name: string } | string) {
  return typeof v === "object" ? v.name : v;
}
function fmtDate(d: string) {
  return new Date(d).toLocaleDateString(AR_LOCALE, { year: "numeric", month: "short", day: "numeric" });
}

const PLAN_TYPE_CFG: Record<string, { icon: string; tone: NdTone; cls: string }> = {
  "حفظ":    { icon: "ti-book-2",  tone: "success", cls: "bg-success-soft text-success" },
  "مراجعة": { icon: "ti-refresh", tone: "info",    cls: "bg-info-soft text-info" },
};
const STATUS_TONE: Record<string, NdTone> = { "نشطة": "success", "متوقفة": "gold" };

export function TeacherPlanDetail() {
  const { showPage } = usePortal();

  const [planId] = useState<string | null>(() => sessionStorage.getItem(PLAN_DETAIL_ID_KEY));
  const { data: plan, isLoading } = useQuranPlan(planId ?? undefined);
  const deletePlan = useDeleteQuranPlan();
  const [confirmDelete, setConfirmDelete] = useState(false);

  useTopbar("ti-target", plan?.name ?? "تفاصيل الخطة",
    <button className="topbar-btn btn-ghost" onClick={() => showPage("plans")}>
      <i className="ti ti-arrow-right" /> الخطط
    </button>,
  );

  function openEdit() {
    if (!plan) return;
    sessionStorage.setItem(PLAN_FORM_HANDOFF_KEY, JSON.stringify({ mode: "edit", plan }));
    showPage("planform");
  }
  function openDuplicate() {
    if (!plan) return;
    sessionStorage.setItem(PLAN_FORM_HANDOFF_KEY, JSON.stringify({ mode: "duplicate", plan }));
    showPage("planform");
  }
  async function confirmDeletePlan() {
    if (!plan) return;
    try {
      await deletePlan.mutateAsync(plan._id);
      showPage("plans");
    } catch (e) {
      toast.error((e as Error).message);
    }
  }

  if (!planId) {
    return (
      <Card>
        <NdEmpty icon="ti-alert-circle">لم يتم تحديد خطة</NdEmpty>
      </Card>
    );
  }

  if (isLoading || !plan) {
    return <SkeletonCard lines={8} />;
  }

  const typeCfg = PLAN_TYPE_CFG[plan.type] ?? PLAN_TYPE_CFG["حفظ"];
  const targetLabel =
    plan.targetType === "track" ? (plan.track ? (typeof plan.track === "object" ? plan.track.title : plan.track) : "—") :
    `${(plan.students ?? []).length} طالب`;
  const targetIcon =
    plan.targetType === "track" ? "ti-route" : "ti-users";
  const today = plan.todayAssignments;

  return (
    <div className="flex flex-col gap-5">
      {/* ── Hero: identity, actions, progress ── */}
      <section className="overflow-hidden rounded-3xl border border-border bg-card">
        <div className="bg-deep bg-[radial-gradient(100%_140%_at_100%_0%,rgb(201_177_131/0.2),transparent_60%)] px-5 py-6 text-gold-50 sm:px-7 dark:border-b dark:border-gold-400/20">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="flex min-w-0 items-center gap-4">
              <span className="grid h-16 w-14 shrink-0 place-items-center rounded-t-full rounded-b-xl border border-gold-300/40 bg-white/10 text-gold-200">
                <Ti name={typeCfg.icon} className="mt-1.5 text-2xl" />
              </span>
              <div className="min-w-0">
                <h2 className="break-words text-xl font-extrabold text-gold-50 sm:text-2xl">{plan.name}</h2>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  <NdBadge tone={STATUS_TONE[plan.status] ?? "neutral"}>{plan.status}</NdBadge>
                  <NdBadge tone={typeCfg.tone} dot={false}>{plan.type}</NdBadge>
                  {isOpenPlan(plan) && <NdBadge tone="gold" dot={false}>ورد حر</NdBadge>}
                </div>
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              <NdButton size="sm" variant="gold" icon="ti-pencil" className="h-9 px-4" onClick={openEdit}>تعديل</NdButton>
              <NdButton size="sm" variant="outline" icon="ti-copy" className="h-9 border-white/25 px-4 text-gold-50 hover:bg-white/10 hover:text-gold-50" onClick={openDuplicate}>نسخ</NdButton>
              <NdButton size="sm" variant="danger" icon="ti-trash" className="h-9 px-4" onClick={() => setConfirmDelete(true)}>حذف</NdButton>
            </div>
          </div>

          {plan.description && <p className="mt-4 max-w-3xl text-sm leading-7 text-gold-50/75">{plan.description}</p>}

          {plan.progress && (
            <div className="mt-5">
              <div className="mb-2 flex items-baseline justify-between gap-3 text-[13px]">
                <span className="flex items-center gap-1.5 text-gold-50/80"><Ti name="ti-progress" /> تقدّم الخطة</span>
                <b className="tabular-nums text-gold-200">
                  {plan.juzProgress ? `${plan.juzProgress.completed} / ${plan.juzProgress.total} جزء` : `${plan.progress.percent}%`}
                </b>
              </div>
              <NdProgress pct={plan.progress.percent} variant="gold" className="bg-white/15" />
              <div className="mt-1.5 text-xs text-gold-50/60">
                {plan.progress.completed} / {plan.progress.total} يوم ({plan.progress.percent}%)
              </div>
            </div>
          )}
        </div>

        <dl className="grid grid-cols-1 gap-px bg-border sm:grid-cols-2">
          <Fact icon={targetIcon} label="الهدف" val={targetLabel} />
          {plan.endType === "date" && plan.endDate
            ? <Fact icon="ti-calendar-due" label="ينتهي في" val={fmtDate(plan.endDate)} />
            : <Fact icon="ti-calendar-due" label="عدد الأيام النشطة" val={String(plan.activeDaysCount ?? "—")} />}
        </dl>
      </section>

      {/* ── Today's portion ── */}
      <section className={cn("rounded-2xl border p-5", today.length ? "border-gold-300/70 bg-secondary/60" : "border-border bg-card")}>
        <h3 className="flex items-center gap-2 text-sm font-extrabold text-gold-ink">
          <Ti name="ti-calendar-star" className="text-lg" /> الجزء المطلوب اليوم
        </h3>
        {today.length > 0 ? (
          <ul className="mt-3 flex flex-col gap-2">
            {today.map((entry, idx) => {
              const cfg = PLAN_TYPE_CFG[entry.type] ?? typeCfg;
              if (!isSlice(entry)) {
                return (
                  <li key={idx} className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-xl border border-border bg-card px-4 py-3">
                    <NdBadge tone={cfg.tone} dot={false}>{entry.type}</NdBadge>
                    <span className="text-sm font-bold text-foreground">ورد حر — يُسجَّل في الحلقة</span>
                  </li>
                );
              }
              // Direction is per segment — orient by the type actually due today.
              const a = orientSlice(entry, segmentReversed(plan, entry.type));
              return (
                <li key={idx} className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-xl border border-border bg-card px-4 py-3">
                  <NdBadge tone={cfg.tone} dot={false}>{entry.type}</NdBadge>
                  <span className="text-sm font-bold text-foreground">
                    {surahName(a.surahStart)} : {a.ayahStart}
                    <Ti name="ti-arrow-left" className="mx-2 text-gold-ink" />
                    {surahName(a.surahEnd)} : {a.ayahEnd}
                  </span>
                  <span className="ms-auto text-[13px] text-muted-foreground">
                    صفحة {a.pageStart}{a.pageEnd !== a.pageStart ? ` - ${a.pageEnd}` : ""}
                  </span>
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="mt-2 text-sm text-muted-foreground">لا يوجد جزء مخصص لليوم</p>
        )}
      </section>

      {/* One card per type: its own days, its own range, its own page count
          — independent divisions of different content over one shared window. */}
      <div className={cn("grid gap-4", plan.segments.length > 1 && "lg:grid-cols-2")}>
        {plan.segments.map((seg) => {
          const cfg = PLAN_TYPE_CFG[seg.type] ?? typeCfg;
          return (
            <section key={seg.type} className="rounded-2xl border border-border bg-card p-5">
              <h3 className="flex items-center gap-2.5 text-base font-extrabold text-foreground">
                <span className={cn("grid size-8 place-items-center rounded-lg", cfg.cls)}><Ti name={cfg.icon} className="text-[17px]" /></span>
                {seg.type}
              </h3>
              <div className="mt-4 text-xs font-bold text-muted-foreground">الأيام</div>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {seg.days.map((d) => (
                  <span key={d} className="rounded-full border border-border bg-surface-2 px-3 py-1 text-xs font-bold text-foreground">{d}</span>
                ))}
              </div>
              {seg.rangeStart && seg.rangeEnd && seg.pageRange ? (
                <>
                  <div className="mt-4 flex items-stretch gap-2">
                    <RangePointBox label="من" val={pointLabel(seg.rangeStart)} />
                    <Ti name="ti-arrow-left" className="self-center text-lg text-gold-ink" />
                    <RangePointBox label="إلى" val={pointLabel(seg.rangeEnd)} />
                  </div>
                  <p className="mt-3 flex items-center gap-1.5 text-[13px] text-muted-foreground">
                    <Ti name="ti-files" className="text-gold-ink" />
                    {seg.pageRange.pageCount === 1
                      ? `صفحة ${seg.pageRange.pageStart}`
                      : `${seg.pageRange.pageCount} صفحة (${seg.pageRange.pageStart}-${seg.pageRange.pageEnd})`}
                  </p>
                </>
              ) : (
                <p className="mt-4 flex items-start gap-1.5 text-sm text-muted-foreground">
                  <Ti name="ti-book" className="mt-1 text-gold-ink" /> بدون مقطع محدد — يُسجَّل ما حفظه الطالب في الحلقة
                </p>
              )}
            </section>
          );
        })}
      </div>

      {/* ── Schedule breakdown — or, for an open-ward plan, what was recorded ── */}
      {isOpenPlan(plan) ? (
      <Card icon="ti-notebook" title="سجل الورد">
        <OpenWardLog planId={plan._id} />
      </Card>
      ) : (
      <Card icon="ti-calendar-stats" title="تقسيم الأجزاء على الأيام">
        {plan.schedule.length === 0 ? (
          <NdEmpty icon="ti-calendar-off">لا يوجد جدول محسوب لهذه الخطة</NdEmpty>
        ) : (
          <PlanScheduleTable plan={plan} />
        )}
      </Card>
      )}

      {/* ── Delete confirm ── */}
      <NdModal
        open={confirmDelete}
        onClose={() => setConfirmDelete(false)}
        title="حذف الخطة"
        maxWidth={380}
        footer={
          <div className="flex w-full gap-2.5">
            <NdButton variant="danger" icon="ti-trash" className="flex-1" onClick={confirmDeletePlan} disabled={deletePlan.isPending}>
              {deletePlan.isPending ? "جارٍ الحذف..." : "حذف"}
            </NdButton>
            <NdButton variant="outline" onClick={() => setConfirmDelete(false)}>إلغاء</NdButton>
          </div>
        }
      >
        <p className="text-sm text-muted-foreground">ستُحذف الخطة «{plan.name}» نهائياً ولا يمكن التراجع.</p>
      </NdModal>
    </div>
  );
}

function Fact({ icon, label, val }: { icon: string; label: string; val: string }) {
  return (
    <div className="flex min-w-0 items-center gap-3 bg-card px-5 py-4 sm:px-7">
      <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-secondary text-gold-ink"><Ti name={icon} className="text-lg" /></span>
      <div className="min-w-0">
        <dt className="text-xs text-muted-foreground">{label}</dt>
        <dd className="mt-0.5 break-words text-sm font-bold text-foreground">{val}</dd>
      </div>
    </div>
  );
}

function RangePointBox({ label, val }: { label: string; val: string }) {
  return (
    <div className="min-w-0 flex-1 rounded-xl border border-border bg-surface-2 px-3.5 py-2.5">
      <div className="text-[11px] text-muted-foreground">{label}</div>
      <div className="mt-0.5 break-words text-sm font-bold text-foreground">{val}</div>
    </div>
  );
}

/** The day-by-day schedule table, with its own search/sort/pagination state
 *  (its own component so the hook isn't called below the page's early returns). */
function PlanScheduleTable({ plan }: { plan: QuranPlan }) {
  const t = useTableControls(plan.schedule, {
    search: (s) => {
      const a = orientSlice(s, segmentReversed(plan, s.type));
      return [surahName(a.surahStart), surahName(a.surahEnd), s.juz, s.type];
    },
    sorters: {
      idx: (s) => s.occurrenceIndex,
      type: (s) => s.type,
      date: (s) => new Date(s.date).getTime(),
      juz: (s) => s.juz,
      pages: (s) => Math.min(s.pageStart, s.pageEnd),
    },
    filters: { type: (s, v) => s.type === v },
    pageSize: 20,
  });
  const types = [...new Set(plan.schedule.map((s) => s.type))];
  return (
    <>
      <TableToolbar
        t={t}
        placeholder="البحث باسم السورة أو رقم الجزء..."
        noun="يوم"
        sortOptions={[
          { key: "idx", label: "#" },
          { key: "date", label: "التاريخ" },
          { key: "juz", label: "الجزء" },
          { key: "pages", label: "الصفحات" },
        ]}
      >
        {types.length > 1 && (
          <TableFilter t={t} k="type" label="كل الأنواع" options={types.map((ty) => ({ value: ty, label: ty }))} />
        )}
      </TableToolbar>
      <div className="tbl-wrap">
        <table className="tbl">
          <thead>
            <tr>
              <SortTh t={t} k="idx">#</SortTh>
              <SortTh t={t} k="type">النوع</SortTh>
              <SortTh t={t} k="date">التاريخ</SortTh>
              <SortTh t={t} k="juz">الجزء</SortTh>
              <th>من</th>
              <th>إلى</th>
              <SortTh t={t} k="pages">الصفحات</SortTh>
            </tr>
          </thead>
          <tbody>
            {t.pageRows.map((s) => {
              const a = orientSlice(s, segmentReversed(plan, s.type));
              return (
              <tr key={`${s.type}-${s.occurrenceIndex}`}>
                <td>{s.occurrenceIndex}</td>
                <td><Badge tone={s.type === "حفظ" ? "green" : "gold"}>{s.type}</Badge></td>
                <td>{fmtDate(s.date)}</td>
                <td><Badge tone="green">جزء {s.juz}</Badge></td>
                <td>{surahName(a.surahStart)} : {a.ayahStart}</td>
                <td>{surahName(a.surahEnd)} : {a.ayahEnd}</td>
                <td>{a.pageStart === a.pageEnd ? a.pageStart : `${a.pageStart} - ${a.pageEnd}`}</td>
              </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <div className="tbl-pager">
        <Pagination page={t.page} pageSize={t.pageSize} total={t.total} onChange={t.setPage} />
      </div>
    </>
  );
}
