import type { Track } from "../../../api/tracks";
import {
  useQuranPlans,
  segmentReversed,
  planScheduleRangeLabel,
  isSlice,
} from "../../../api/quran-plans";
import { orientSlice } from "../../../lib/quranRange";
import { NdBadge, NdButton, NdProgress, Ti } from "@/redesign/components";
import { SheetDescription, SheetTitle } from "@/components/ui/sheet";
import { cn } from "@/lib/utils";
import {
  AVATAR_TONES,
  STATUS_CFG,
  avatarInitials,
  enrolmentOf,
  fmtDate,
  getTeacherId,
  getTeacherName,
  surahName,
} from "./helpers";
import { InfoRow } from "./InfoRow";

/* ── side panel: everything the card used to expand, plus actions ── */
export function TrackPanel({
  t,
  readOnly,
  onClose,
  onOpen,
  onManageStudents,
  onEdit,
  onDelete,
}: {
  t: Track;
  readOnly?: boolean;
  onClose: () => void;
  onOpen: (t: Track) => void;
  onManageStudents: (t: Track) => void;
  onEdit: (t: Track) => void;
  onDelete: (id: string) => void;
}) {
  const cfg = STATUS_CFG[t.status];
  const { enrolled, pct, barVariant, barText } = enrolmentOf(t);

  const { data: linkedPlans = [] } = useQuranPlans({ track: t._id });
  const linkedPlan = linkedPlans[0];

  function getName(v: unknown): string {
    if (v && typeof v === "object" && "name" in v) return (v as { name: string }).name;
    return typeof v === "string" ? v : "";
  }

  const hasToday = !!(linkedPlan?.todayAssignments && linkedPlan.todayAssignments.length > 0);

  return (
    <>
      {/* header */}
      <div className="sticky top-0 z-10 border-b border-border bg-card px-5 pt-5 pb-4">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0 flex-1">
            <div className="mb-2 flex flex-wrap gap-1.5">
              <NdBadge tone={cfg.tone}>{cfg.label}</NdBadge>
              <NdBadge tone={cfg.typeTone} dot={false}>
                {t.type}
              </NdBadge>
              {t.isOnline ? (
                <NdBadge tone="info" dot={false}>
                  <Ti name="ti-wifi" />
                  أونلاين
                </NdBadge>
              ) : (
                <NdBadge tone="neutral" dot={false}>
                  <Ti name="ti-building-arch" />
                  حضوري
                </NdBadge>
              )}
            </div>
            <SheetTitle className="break-words text-lg leading-snug font-extrabold">
              {t.title}
            </SheetTitle>
            <SheetDescription className="mt-1 break-words text-xs">
              <Ti name={t.isOnline ? "ti-video" : "ti-map-pin"} className="ml-1 text-gold-ink" />
              {t.isOnline ? "أونلاين" : getName(t.masjid) || "—"}
            </SheetDescription>
          </div>
          <NdButton
            variant="ghost"
            size="sm"
            iconOnly
            icon="ti-x"
            aria-label="إغلاق"
            onClick={onClose}
          />
        </div>
      </div>

      {/* body */}
      <div className="flex flex-1 flex-col gap-5 px-5 py-4">
        <div>
          <div className="mb-1.5 flex items-center justify-between text-[11px] font-semibold text-muted-foreground">
            <span>الطلاب المسجلون</span>
            <span className={cn("font-bold tabular-nums", barText)}>
              {enrolled} / {t.maxStudents} طالب
            </span>
          </div>
          <NdProgress pct={pct} variant={barVariant} />
        </div>

        <div className="grid grid-cols-2 gap-x-4 gap-y-3 rounded-xl border border-border p-3 text-xs">
          <InfoRow icon="ti-clock" label="الوقت" val={t.timeSlot} />
          <InfoRow
            icon="ti-calendar-repeat"
            label="الأيام"
            val={linkedPlan ? linkedPlan.days.join("، ") || "—" : "لم تُحدَّد خطة بعد"}
          />
          <InfoRow
            icon="ti-calendar"
            label="مدة الخطة"
            val={linkedPlan ? planScheduleRangeLabel(linkedPlan, fmtDate) : "لم تُحدَّد خطة بعد"}
            span
          />
          <InfoRow
            icon={t.isOnline ? "ti-video" : "ti-map-pin"}
            label="المسجد"
            val={t.isOnline ? "أونلاين" : getName(t.masjid)}
            span
          />
        </div>

        <div>
          <div className="mb-1.5 text-[11px] font-semibold text-muted-foreground">المعلمون</div>
          <div className="flex flex-wrap gap-1.5">
            {t.teachers.map((tc, i) => {
              const c = AVATAR_TONES[i % AVATAR_TONES.length];
              return (
                <div
                  key={getTeacherId(tc)}
                  className={cn(
                    "flex min-w-0 max-w-full items-center gap-1.5 rounded-full py-1 ps-1 pe-2.5 text-xs font-semibold",
                    c.chip,
                  )}
                >
                  <span
                    className={cn(
                      "grid size-[22px] shrink-0 place-items-center rounded-full text-[9px] font-extrabold text-white",
                      c.dot,
                    )}
                  >
                    {avatarInitials(getTeacherName(tc))}
                  </span>
                  <span className="truncate">{getTeacherName(tc)}</span>
                </div>
              );
            })}
            {t.teachers.length === 0 && (
              <span className="text-xs text-muted-foreground">— لا يوجد معلم —</span>
            )}
          </div>
        </div>

        <div
          className={cn("rounded-xl px-3 py-2.5", hasToday ? "bg-success-soft" : "bg-surface-2")}
        >
          <span
            className={cn(
              "flex items-center gap-2 text-[11px] font-bold",
              hasToday ? "text-success" : "text-muted-foreground",
            )}
          >
            <Ti name="ti-target" />
            الخطة القرآنية
            {linkedPlan?.progress && (
              <span className="rounded-full bg-success px-2 text-[10px] leading-4 text-white tabular-nums">
                {linkedPlan.progress.percent}%
              </span>
            )}
          </span>

          {linkedPlan && (
            <div className="mt-2">
              <div className="break-words text-xs font-bold text-foreground">{linkedPlan.name}</div>

              {linkedPlan.progress && (
                <div className="my-1.5">
                  <NdProgress pct={linkedPlan.progress.percent} variant="success" />
                  <div className="mt-1 text-[10px] text-muted-foreground">
                    {linkedPlan.juzProgress
                      ? `${linkedPlan.juzProgress.completed} / ${linkedPlan.juzProgress.total} جزء`
                      : ""}
                    {" · "}
                    {linkedPlan.progress.completed} / {linkedPlan.progress.total} يوم
                  </div>
                </div>
              )}

              <div className="mt-0.5 text-[11px] text-muted-foreground">
                {linkedPlan.todayAssignments.length > 0
                  ? linkedPlan.todayAssignments.map((entry, idx) => {
                      if (!isSlice(entry)) {
                        return (
                          <div key={idx} className={cn(idx > 0 && "mt-1")}>
                            مقرَّر اليوم
                            {linkedPlan.todayAssignments.length > 1 ? ` (${entry.type})` : ""}: ورد
                            حر — يُسجَّل في الحلقة
                          </div>
                        );
                      }
                      const a = orientSlice(entry, segmentReversed(linkedPlan, entry.type));
                      return (
                        <div key={idx} className={cn(idx > 0 && "mt-1")}>
                          مقرَّر اليوم
                          {linkedPlan.todayAssignments.length > 1 ? ` (${entry.type})` : ""}:{" "}
                          {surahName(a.surahStart)} : {a.ayahStart}
                          {" — "}
                          {surahName(a.surahEnd)} : {a.ayahEnd} (صفحة {a.pageStart}
                          {a.pageEnd !== a.pageStart ? ` - ${a.pageEnd}` : ""})
                        </div>
                      );
                    })
                  : "لا يوجد جزء مخصص لليوم"}
              </div>
            </div>
          )}

          {!linkedPlan && (
            <p className="mt-1.5 mb-0 text-[11px] text-muted-foreground">
              لا توجد خطة حفظ مرتبطة بهذا المسار
            </p>
          )}
        </div>

        {t.isOnline && t.meetLink && (
          <a
            href={t.meetLink}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 self-start rounded-lg border border-info/20 bg-info-soft px-3 py-1.5 text-xs font-semibold text-info no-underline"
          >
            <Ti name="ti-video" /> انضم للجلسة
          </a>
        )}
      </div>

      {/* actions */}
      <div className="sticky bottom-0 flex flex-col gap-2 border-t border-border bg-card px-5 py-4">
        <NdButton icon="ti-arrow-left" className="w-full" onClick={() => onOpen(t)}>
          فتح صفحة المسار
        </NdButton>
        {!readOnly && (
          <div className="grid grid-cols-3 gap-2">
            <NdButton
              variant="outline"
              icon="ti-users"
              className="min-w-0"
              onClick={() => onManageStudents(t)}
            >
              الطلاب
            </NdButton>
            <NdButton
              variant="outline"
              icon="ti-pencil"
              className="min-w-0"
              onClick={() => onEdit(t)}
            >
              تعديل
            </NdButton>
            <NdButton
              variant="danger"
              icon="ti-trash"
              className="min-w-0"
              onClick={() => onDelete(t._id)}
            >
              حذف
            </NdButton>
          </div>
        )}
      </div>
    </>
  );
}
