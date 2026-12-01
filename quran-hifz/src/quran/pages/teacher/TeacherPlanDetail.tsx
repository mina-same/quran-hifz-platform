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
import { NdEmpty } from "@/redesign/components";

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

const PLAN_TYPE_CFG: Record<string, { icon: string; fg: string; bg: string }> = {
  "حفظ":    { icon: "ti-book-2",     fg: "var(--green)", bg: "var(--green-pale)" },
  "مراجعة": { icon: "ti-refresh",    fg: "var(--nd-info)", bg: "var(--nd-info-soft)" },
};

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

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      {/* ── Header card ── */}
      <Card>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 12, flexWrap: "wrap" }}>
          <div className="flex min-w-0 items-center gap-3.5">
            <div style={{
              width: 52, height: 52, borderRadius: 14, flexShrink: 0,
              background: typeCfg.bg, color: typeCfg.fg,
              display: "flex", alignItems: "center", justifyContent: "center", fontSize: 22,
            }}>
              <i className={`ti ${typeCfg.icon}`} />
            </div>
            <div className="min-w-0">
              <h2 className="m-0 break-words text-[19px] font-extrabold text-foreground">{plan.name}</h2>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginTop: 6 }}>
                <Badge tone={plan.status === "نشطة" ? "green" : plan.status === "متوقفة" ? "gold" : "gray"}>{plan.status}</Badge>
                <span style={{ fontSize: 11, background: typeCfg.bg, color: typeCfg.fg, borderRadius: 6, padding: "2px 9px", fontWeight: 600 }}>
                  {plan.type}
                </span>
                {isOpenPlan(plan) && <Badge tone="gold">ورد حر</Badge>}
              </div>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <button className="topbar-btn btn-ghost" onClick={openEdit}>
              <i className="ti ti-pencil" /> تعديل
            </button>
            <button className="topbar-btn btn-ghost" onClick={openDuplicate}>
              <i className="ti ti-copy" /> نسخ
            </button>
            <button
              className="topbar-btn btn-ghost"
              style={{ color: "var(--nd-danger)", borderColor: "rgba(239,68,68,0.25)" }}
              onClick={() => setConfirmDelete(true)}
            >
              <i className="ti ti-trash" /> حذف
            </button>
          </div>
        </div>

        {plan.description && <p style={{ margin: "16px 0 0", fontSize: 13, color: "var(--text2)" }}>{plan.description}</p>}

        <div className="mt-5 grid grid-cols-1 gap-x-5 gap-y-3.5 border-t border-border pt-[18px] sm:grid-cols-2 lg:grid-cols-3">
          <InfoRow icon={targetIcon} label="الهدف" val={targetLabel} />
          {plan.endType === "date" && plan.endDate
            ? <InfoRow icon="ti-calendar-due" label="ينتهي في" val={fmtDate(plan.endDate)} />
            : <InfoRow icon="ti-calendar-due" label="عدد الأيام النشطة" val={String(plan.activeDaysCount ?? "—")} />
          }
        </div>

        {/* One block per type: its own days, its own range, its own page count
            — independent divisions of different content over one shared window. */}
        {plan.segments.map((seg) => (
          <div
            key={seg.type}
            style={{ marginTop: 16, paddingTop: 14, borderTop: "1px solid var(--border)" }}
          >
            <div style={{ fontSize: 12, fontWeight: 700, color: "var(--green)", marginBottom: 10 }}>
              {seg.type}
            </div>
            <div className="grid grid-cols-1 gap-x-5 gap-y-3.5 sm:grid-cols-2 lg:grid-cols-4">
              <InfoRow icon="ti-calendar-week" label="الأيام" val={seg.days.join("، ")} />
              {seg.rangeStart && seg.rangeEnd && seg.pageRange ? (
                <>
                  <InfoRow icon="ti-book" label="من" val={pointLabel(seg.rangeStart)} />
                  <InfoRow icon="ti-book-2" label="إلى" val={pointLabel(seg.rangeEnd)} />
                  <InfoRow
                    icon="ti-files"
                    label="عدد الصفحات"
                    val={seg.pageRange.pageCount === 1
                      ? `صفحة ${seg.pageRange.pageStart}`
                      : `${seg.pageRange.pageCount} (${seg.pageRange.pageStart}-${seg.pageRange.pageEnd})`}
                  />
                </>
              ) : (
                <InfoRow icon="ti-book" label="الورد" val="بدون مقطع محدد — يُسجَّل ما حفظه الطالب في الحلقة" />
              )}
            </div>
          </div>
        ))}

        {plan.progress && (
          <div style={{ marginTop: 18 }}>
            <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 6 }}>
              <span style={{ fontSize: 12, color: "var(--text2)", fontWeight: 600 }}>
                <i className="ti ti-progress" style={{ marginLeft: 4 }} />تقدّم الخطة
              </span>
              <span style={{ fontSize: 12, fontWeight: 700, color: "var(--green)" }}>
                {plan.juzProgress ? `${plan.juzProgress.completed} / ${plan.juzProgress.total} جزء` : `${plan.progress.percent}%`}
              </span>
            </div>
            <div className="progress-bar">
              <div className="progress-fill" style={{ width: `${plan.progress.percent}%` }} />
            </div>
            <div style={{ fontSize: 11, color: "var(--text3)", marginTop: 4 }}>
              {plan.progress.completed} / {plan.progress.total} يوم ({plan.progress.percent}%)
            </div>
          </div>
        )}

        <div style={{
          borderRadius: 10, padding: "12px 14px", marginTop: 16,
          background: plan.todayAssignments.length > 0 ? "var(--green-pale)" : "var(--cream)",
        }}>
          <div style={{ fontSize: 12, fontWeight: 700, color: plan.todayAssignments.length > 0 ? "var(--green)" : "var(--text3)", marginBottom: plan.todayAssignments.length > 0 ? 5 : 0 }}>
            <i className="ti ti-calendar-star" style={{ marginLeft: 4 }} />الجزء المطلوب اليوم
          </div>
          {plan.todayAssignments.length > 0 ? plan.todayAssignments.map((entry, idx) => {
            if (!isSlice(entry)) {
              return (
                <div key={idx} style={{ fontSize: 13, color: "var(--text)", fontWeight: 600, marginTop: idx > 0 ? 6 : 0 }}>
                  <span style={{ fontWeight: 400, color: "var(--text2)" }}>{entry.type} · </span>
                  ورد حر — يُسجَّل في الحلقة
                </div>
              );
            }
            // Direction is per segment — orient by the type actually due today.
            const a = orientSlice(entry, segmentReversed(plan, entry.type));
            return (
            <div key={idx} style={{ fontSize: 13, color: "var(--text)", fontWeight: 600, marginTop: idx > 0 ? 6 : 0 }}>
              <span style={{ fontWeight: 400, color: "var(--text2)" }}>{entry.type} · </span>
              {surahName(a.surahStart)} : {a.ayahStart}
              {" — "}
              {surahName(a.surahEnd)} : {a.ayahEnd}
              <span style={{ fontWeight: 400, color: "var(--text2)" }}>
                {" "}(صفحة {a.pageStart}
                {a.pageEnd !== a.pageStart ? ` - ${a.pageEnd}` : ""})
              </span>
            </div>
            );
          }) : (
            <div style={{ fontSize: 12, color: "var(--text3)" }}>لا يوجد جزء مخصص لليوم</div>
          )}
        </div>
      </Card>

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
      {confirmDelete && (
        <div
          style={{
            position: "fixed", inset: 0, zIndex: 1000,
            background: "rgba(0,0,0,0.5)", backdropFilter: "blur(2px)",
            display: "flex", alignItems: "center", justifyContent: "center", padding: 16,
          }}
          onClick={() => setConfirmDelete(false)}
        >
          <div
            className="w-full max-w-[360px] rounded-2xl border border-border bg-card px-6 py-7 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ textAlign: "center", marginBottom: 22 }}>
              <div style={{
                width: 56, height: 56, borderRadius: 14,
                background: "var(--nd-danger-soft)", color: "var(--nd-danger)",
                display: "flex", alignItems: "center", justifyContent: "center",
                fontSize: 26, margin: "0 auto 14px",
              }}>
                <i className="ti ti-trash" />
              </div>
              <h3 style={{ margin: "0 0 8px", fontSize: 16, fontWeight: 800, color: "var(--text)" }}>حذف الخطة</h3>
              <p style={{ margin: 0, fontSize: 13, color: "var(--text2)" }}>ستُحذف الخطة نهائياً ولا يمكن التراجع.</p>
            </div>
            <div style={{ display: "flex", gap: 10 }}>
              <button
                className="topbar-btn btn-primary"
                style={{ flex: 1, justifyContent: "center", background: "var(--nd-danger)", borderColor: "var(--nd-danger)", padding: 11 }}
                onClick={confirmDeletePlan}
                disabled={deletePlan.isPending}
              >
                <i className="ti ti-trash" />
                {deletePlan.isPending ? "جارٍ الحذف..." : "حذف"}
              </button>
              <button className="topbar-btn btn-ghost" style={{ padding: "11px 20px" }} onClick={() => setConfirmDelete(false)}>إلغاء</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function InfoRow({ icon, label, val }: { icon: string; label: string; val: string }) {
  return (
    <div className="flex min-w-0 items-start gap-2">
      <i className={`ti ${icon}`} style={{ color: "var(--green)", marginTop: 2, flexShrink: 0 }} />
      <div className="min-w-0">
        <div className="text-[11px] leading-none text-muted-foreground">{label}</div>
        <div className="mt-0.5 break-words text-[13px] font-semibold text-foreground">{val}</div>
      </div>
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
