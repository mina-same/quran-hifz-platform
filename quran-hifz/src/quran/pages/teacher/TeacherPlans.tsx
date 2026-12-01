import { useState } from "react";
import { toast } from "sonner";
import { usePortal } from "../../context/PortalContext";
import { useTopbar } from "../../context/useTopbar";
import {
  useQuranPlans, useDeleteQuranPlan,
  PLAN_FORM_HANDOFF_KEY, PLAN_DETAIL_ID_KEY,
  type QuranPlan, type PlanType, type RangePoint,
  segmentReversed, isOpenPlan, isSlice,
} from "../../api/quran-plans";
import { SURAHS } from "../../data/surahs";
import { isReversedRange, orientSlice } from "../../lib/quranRange";
import { NdBadge, NdButton, NdEmpty, NdModal, NdProgress, Ti } from "@/redesign/components";
import { cn } from "@/lib/utils";
import { SkeletonCardGrid } from "../../components/common/Skeleton";
import { AR_LOCALE } from "@/lib/format";

/* ─── helpers ─────────────────────────────────────────────── */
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

const PLAN_TYPES: { value: PlanType; label: string; icon: string; cls: string; bar: string }[] = [
  { value: "حفظ",    label: "حفظ",    icon: "ti-book-2",      cls: "bg-success-soft text-success", bar: "bg-success" },
  { value: "مراجعة", label: "مراجعة", icon: "ti-refresh",     cls: "bg-info-soft text-info",       bar: "bg-info" },
  { value: "ختمة",   label: "ختمة",   icon: "ti-certificate", cls: "bg-secondary text-gold-ink",   bar: "bg-gold-400" },
];

/* ════════════════════════════════════════════════════════════ */
export function TeacherPlans() {
  const { user, showPage } = usePortal();
  const teacherId = user?.profileId;

  const { data: plans = [], isLoading } = useQuranPlans({ teacher: teacherId });
  const deletePlan = useDeleteQuranPlan();

  const [deleteId, setDeleteId] = useState<string | null>(null);

  function openAdd() {
    sessionStorage.setItem(PLAN_FORM_HANDOFF_KEY, JSON.stringify({ mode: "create" }));
    showPage("planform");
  }
  function openEdit(item: QuranPlan) {
    sessionStorage.setItem(PLAN_FORM_HANDOFF_KEY, JSON.stringify({ mode: "edit", plan: item }));
    showPage("planform");
  }
  function openDuplicate(item: QuranPlan) {
    sessionStorage.setItem(PLAN_FORM_HANDOFF_KEY, JSON.stringify({ mode: "duplicate", plan: item }));
    showPage("planform");
  }
  function openDetail(item: QuranPlan) {
    sessionStorage.setItem(PLAN_DETAIL_ID_KEY, item._id);
    showPage("plandetail");
  }

  useTopbar("ti-target", "الخطط القرآنية",
    <button className="topbar-btn btn-primary" onClick={openAdd}>
      <i className="ti ti-plus" /> خطة جديدة
    </button>,
  );

  return (
    <>
      {isLoading && <SkeletonCardGrid count={3} lines={5} />}

      {!isLoading && plans.length === 0 && (
        <div className="rounded-2xl border border-border bg-card">
          <NdEmpty
            icon="ti-target"
            action={<NdButton icon="ti-plus" onClick={openAdd}>خطة جديدة</NdButton>}
          >
            <b className="block text-[15px] font-bold text-foreground">لا توجد خطط قرآنية بعد</b>
            <span className="mt-1 block">أنشئ أول خطة حفظ أو مراجعة لحلقتك أو لطلابك</span>
          </NdEmpty>
        </div>
      )}

      {!isLoading && plans.length > 0 && (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
          {plans.map((p) => (
            <PlanCard
              key={p._id}
              plan={p}
              onOpen={openDetail}
              onEdit={openEdit}
              onDelete={setDeleteId}
              onDuplicate={openDuplicate}
              onViewTrack={() => showPage("tracks")}
            />
          ))}
        </div>
      )}

      {/* ════════ DELETE CONFIRM ════════ */}
      {deleteId && (
        <NdModal
          open
          onClose={() => setDeleteId(null)}
          maxWidth={360}
          footer={
            <>
              <NdButton
                variant="danger"
                icon="ti-trash"
                className="flex-1"
                onClick={async () => {
                  try {
                    await deletePlan.mutateAsync(deleteId);
                    setDeleteId(null);
                  } catch (e) {
                    toast.error((e as Error).message);
                  }
                }}
                disabled={deletePlan.isPending}
              >
                {deletePlan.isPending ? "جارٍ الحذف..." : "حذف"}
              </NdButton>
              <NdButton variant="ghost" onClick={() => setDeleteId(null)}>إلغاء</NdButton>
            </>
          }
        >
          <div className="flex flex-col items-center gap-3 text-center">
            <span className="grid size-14 place-items-center rounded-2xl bg-danger-soft text-danger">
              <Ti name="ti-trash" className="text-2xl" />
            </span>
            <h3 className="text-base font-extrabold">حذف الخطة</h3>
            <p className="text-sm text-muted-foreground">ستُحذف الخطة نهائياً ولا يمكن التراجع.</p>
          </div>
        </NdModal>
      )}
    </>
  );
}

/* ── plan card (module scope — never nest inside the page render body) ── */
function PlanCard({
  plan, onOpen, onEdit, onDelete, onDuplicate, onViewTrack,
}: {
  plan: QuranPlan;
  onOpen: (p: QuranPlan) => void;
  onEdit: (p: QuranPlan) => void;
  onDelete: (id: string) => void;
  onDuplicate: (p: QuranPlan) => void;
  onViewTrack: () => void;
}) {
  const typeCfg = PLAN_TYPES.find((t) => t.value === plan.type) ?? PLAN_TYPES[0];
  const targetLabel =
    plan.targetType === "track" ? (plan.track ? (typeof plan.track === "object" ? plan.track.title : plan.track) : "—") :
    `${(plan.students ?? []).length} طالب`;
  const targetIcon =
    plan.targetType === "track" ? "ti-route" : "ti-users";

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={() => onOpen(plan)}
      onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onOpen(plan); } }}
      className="relative min-w-0 cursor-pointer overflow-hidden rounded-2xl border border-border bg-card p-5 transition-colors hover:border-gold-400 focus-visible:border-gold-400 focus-visible:outline-none"
    >
      <span className={cn("absolute inset-x-0 top-0 h-1", typeCfg.bar)} />
      <div className="flex items-start justify-between gap-2">
        <div className="flex min-w-0 flex-1 items-center gap-3">
          <span className={cn("grid size-10 shrink-0 place-items-center rounded-xl", typeCfg.cls)}>
            <Ti name={typeCfg.icon} className="text-lg" />
          </span>
          <div className="min-w-0">
            <h3 className="text-[15px] font-extrabold break-words">{plan.name}</h3>
            <div className="mt-1 flex flex-wrap gap-1.5">
              <NdBadge tone={plan.status === "نشطة" ? "green" : plan.status === "متوقفة" ? "gold" : "gray"}>{plan.status}</NdBadge>
              <span className={cn("rounded-full px-2.5 py-0.5 text-xs font-bold", typeCfg.cls)}>
                {typeCfg.label}
              </span>
              {isOpenPlan(plan) && <NdBadge tone="gold">ورد حر</NdBadge>}
            </div>
          </div>
        </div>
        <div className="flex shrink-0 gap-1" onClick={(e) => e.stopPropagation()}>
          <NdButton variant="ghost" size="sm" iconOnly icon="ti-pencil" onClick={() => onEdit(plan)} />
          <NdButton
            variant="ghost"
            size="sm"
            iconOnly
            icon="ti-copy"
            onClick={() => onDuplicate(plan)}
            title="نسخ الخطة"
          />
          <NdButton
            variant="ghost"
            size="sm"
            iconOnly
            icon="ti-trash"
            className="text-danger hover:bg-danger-soft hover:text-danger"
            onClick={() => onDelete(plan._id)}
          />
        </div>
      </div>

      {plan.description && <p className="mt-3 text-xs leading-6 text-muted-foreground">{plan.description}</p>}

      <div className="my-3 grid grid-cols-1 gap-x-4 gap-y-2 text-xs sm:grid-cols-2">
        <InfoRow
          icon={targetIcon}
          label="الهدف"
          val={targetLabel}
          onClick={plan.targetType === "track" ? onViewTrack : undefined}
        />

        {plan.endType === "date" && plan.endDate
          ? <InfoRow icon="ti-calendar-due" label="ينتهي في" val={fmtDate(plan.endDate)} span />
          : <InfoRow icon="ti-calendar-due" label="عدد الأيام النشطة" val={String(plan.activeDaysCount ?? "—")} span />
        }
      </div>

      {/* Each type gets its own days, range and page count — independent
          divisions of different content over one shared window. */}
      {plan.segments.map((seg) => (
        <div key={seg.type} className="mt-3 border-t border-dashed border-input pt-3">
          <div className="mb-2 text-[11px] font-bold text-brand">{seg.type}</div>
          <div className="grid grid-cols-1 gap-x-4 gap-y-2 text-xs sm:grid-cols-2">
            <InfoRow icon="ti-calendar-week" label="الأيام" val={seg.days.join("، ")} span />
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
                  span
                />
              </>
            ) : (
              <InfoRow icon="ti-book" label="الورد" val="يُسجَّل ما حفظه الطالب في الحلقة" span />
            )}
          </div>
        </div>
      ))}

      {plan.progress && (
        <div className="my-3">
          <div className="mb-1.5 flex justify-between gap-2 text-[11px]">
            <span className="inline-flex items-center gap-1 font-semibold text-muted-foreground">
              <Ti name="ti-progress" />تقدّم الخطة
            </span>
            <span className="font-bold text-success tabular-nums">
              {plan.juzProgress ? `${plan.juzProgress.completed} / ${plan.juzProgress.total} جزء` : `${plan.progress.percent}%`}
            </span>
          </div>
          <NdProgress pct={plan.progress.percent} variant="success" />
          <div className="mt-1 text-[10px] text-muted-foreground tabular-nums">
            {plan.progress.completed} / {plan.progress.total} يوم ({plan.progress.percent}%)
          </div>
        </div>
      )}

      <div className={cn("mt-3 rounded-xl px-3 py-2.5", plan.todayAssignments.length > 0 ? "bg-success-soft" : "bg-surface-2")}>
        <div className={cn("inline-flex items-center gap-1 text-[11px] font-bold", plan.todayAssignments.length > 0 ? "mb-1 text-success" : "text-muted-foreground")}>
          <Ti name="ti-calendar-star" />
          الجزء المطلوب اليوم
        </div>
        {plan.todayAssignments.length > 0 ? plan.todayAssignments.map((entry, idx) => {
          if (!isSlice(entry)) {
            return (
              <div key={idx} className={cn("text-xs font-semibold", idx > 0 && "mt-1")}>
                <span className="font-normal text-muted-foreground">{entry.type} · </span>
                ورد حر — يُسجَّل في الحلقة
              </div>
            );
          }
          // Direction is per segment — orient by the type actually due today.
          const a = orientSlice(entry, segmentReversed(plan, entry.type));
          return (
          <div key={idx} className={cn("text-xs font-semibold", idx > 0 && "mt-1")}>
            <span className="font-normal text-muted-foreground">{entry.type} · </span>
            {surahName(a.surahStart)} : {a.ayahStart}
            {" — "}
            {surahName(a.surahEnd)} : {a.ayahEnd}
            <span className="font-normal text-muted-foreground">
              {" "}(صفحة {a.pageStart}
              {a.pageEnd !== a.pageStart ? ` - ${a.pageEnd}` : ""})
            </span>
          </div>
          );
        }) : (
          <div className="text-[11px] text-muted-foreground">لا يوجد جزء مخصص لليوم</div>
        )}
      </div>
    </div>
  );
}

function InfoRow({ icon, label, val, span, onClick }: { icon: string; label: string; val: string; span?: boolean; onClick?: () => void }) {
  return (
    <div className={cn("flex min-w-0 items-start gap-1.5", span && "sm:col-span-2")}>
      <Ti name={icon} className="mt-0.5 shrink-0 text-gold-ink" />
      <div className="min-w-0">
        <div className="text-[10px] leading-none text-muted-foreground">{label}</div>
        {onClick ? (
          <button
            type="button"
            onClick={(e) => { e.stopPropagation(); onClick(); }}
            className="mt-1 inline-flex max-w-full cursor-pointer items-center gap-1 font-semibold text-brand underline underline-offset-2 hover:text-gold-ink"
          >
            <span className="truncate">{val}</span> <Ti name="ti-arrow-left" className="text-[11px]" />
          </button>
        ) : (
          <div className="mt-1 font-semibold break-words">{val}</div>
        )}
      </div>
    </div>
  );
}
