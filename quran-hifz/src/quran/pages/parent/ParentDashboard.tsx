import { useTopbar } from "../../context/useTopbar";
import { useParentContext } from "../../context/ParentContext";
import { useChildHifz } from "../../api/parent";
import { AyahBar } from "../../components/common/AyahBar";
import { StatsRow } from "../../components/common/StatsRow";
import { Card } from "../../components/common/Card";
import { NdBadge, NdBentoTile, NdProgress, Ti } from "@/redesign/components";
import { cn } from "@/lib/utils";
import { toAr, pct } from "../../../lib/format";

const NOTIFICATIONS = [
  { date: "اليوم", text: "أرسل الواجب اليومي بنجاح ✓", tone: "green" as const },
  { date: "أمس", text: "تقييم الأستاذ: ممتاز", tone: "gold" as const },
  { date: "الأحد", text: "حضر حلقة الفجر ✓", tone: "green" as const },
  { date: "السبت", text: "الواجب القادم: مراجعة", tone: "blue" as const },
];

export function ParentDashboard() {
  const { activeChild } = useParentContext();
  const childId = activeChild?._id;
  const { data: hifzEntries } = useChildHifz(childId);

  const childName = activeChild?.name ?? "—";
  const progressPct = activeChild?.progressPct ?? 0;
  const progressPages = activeChild?.progressPages ?? 0;
  const attendancePct = activeChild?.attendancePct ?? 0;
  const trackName = activeChild
    ? typeof activeChild.track === "object"
      ? activeChild.track.title
      : activeChild.track
    : "—";

  const totalJuz = hifzEntries
    ? Math.floor(progressPages / 20)
    : Math.round((progressPct / 100) * 30);

  const level = progressPct >= 80 ? "نجم ⭐" : progressPct >= 50 ? "متميز" : "ناشط";

  // Switching child lives in the header for every parent page (ParentChildSwitch).
  useTopbar("ti-home", `لوحتي — متابعة ${childName}`, <></>);

  return (
    <>
      <AyahBar />
      <StatsRow
        items={[
          { num: toAr(totalJuz), label: "جزءاً محفوظاً", icon: "ti-book" },
          {
            num: pct(attendancePct),
            label: "نسبة الحضور",
            icon: "ti-calendar-check",
            variant: "gold",
          },
          { num: toAr(progressPages), label: "نقطة مكتسبة", icon: "ti-star", variant: "blue" },
          { num: level, label: "المستوى", icon: "ti-award" },
        ]}
      />
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        {/* خطة الحفظ الفردية */}
        <NdBentoTile feature label="خطة الحفظ الفردية" icon="ti-book">
          <div className="flex h-full flex-col justify-between gap-5">
            <div>
              <p className="text-sm text-gold-50/70">التقدم نحو هدف السنة: ٣٠ جزءاً</p>
              <p className="mt-1 text-5xl font-extrabold text-gold-50 tabular-nums">{pct(progressPct)}</p>
              <p className="mt-2">
                <NdBadge tone="gold" dot={false}>{toAr(totalJuz)} جزء من ٣٠</NdBadge>
              </p>
            </div>
            <NdProgress pct={progressPct} variant="gold" className="bg-white/15" />
            <div className="grid grid-cols-1 gap-2 rounded-xl bg-white/[0.06] p-3 text-sm sm:grid-cols-2">
              <div className="min-w-0">
                <span className="block text-xs text-gold-50/60">المسار</span>
                <b className="block truncate font-bold text-gold-50">{trackName}</b>
              </div>
              <div className="min-w-0">
                <span className="block text-xs text-gold-50/60">الجلسة القادمة</span>
                <b className="block font-bold text-gold-300">الثلاثاء بعد الفجر</b>
              </div>
            </div>
          </div>
        </NdBentoTile>

        {/* آخر إشعارات */}
        <Card icon="ti-bell" title="آخر الإشعارات">
          <ul className="-mx-2 flex flex-col">
            {NOTIFICATIONS.map((n, i) => (
              <li key={i} className="flex items-start gap-3 rounded-xl px-2 py-2.5 transition-colors hover:bg-surface-2">
                <span
                  className={cn(
                    "grid size-8 shrink-0 place-items-center rounded-full text-[15px]",
                    n.tone === "gold" ? "bg-secondary text-gold-ink" : n.tone === "blue" ? "bg-info-soft text-info" : "bg-success-soft text-success",
                  )}
                >
                  <Ti name={n.tone === "gold" ? "ti-star" : n.tone === "blue" ? "ti-calendar-event" : "ti-check"} />
                </span>
                <span className="min-w-0 flex-1 pt-1 text-sm">{n.text}</span>
                <time className="shrink-0 pt-1.5 text-xs text-muted-foreground">{n.date}</time>
              </li>
            ))}
          </ul>
        </Card>
      </div>
    </>
  );
}
