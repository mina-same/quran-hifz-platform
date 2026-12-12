import { useEffect, useState } from "react";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { NdButton, Ti } from "@/redesign/components";
import { cn } from "@/lib/utils";
import { toAr } from "../../../../lib/format";

/** Bump the version to show the tour again after the next round of changes. */
const SEEN_KEY = "qh_whats_new_2026_12";
const seenKey = (userId: string) => `${SEEN_KEY}:${userId}`;

type Row = { icon: string; label: string; badge?: string; on?: boolean };
type Slide = {
  icon: string;
  kicker: string;
  title: string;
  body: string;
  /** Hidden from supervisors (read-only: they can't move or delete). */
  adminOnly?: boolean;
  /** A small animated mock of the feature. */
  chips?: string[];
  flow?: [string, string];
  rows: Row[];
};

const SLIDES: Slide[] = [
  {
    icon: "ti-sparkles",
    kicker: "ما الجديد",
    title: "أهلاً بك في التصميم الجديد",
    body: "واجهة أوضح وأسرع، وتعمل بالراحة نفسها على الجوال. إليك أهم ما أُضيف في أقل من دقيقة.",
    rows: [
      { icon: "ti-layout-dashboard", label: "لوحة تحكم بأرقام واضحة دائماً" },
      { icon: "ti-arrows-exchange", label: "نقل الطلاب بين المسارات بدرجاتهم" },
      { icon: "ti-trash", label: "مركز المسودات للمحذوفات" },
      { icon: "ti-award", label: "تقارير ومؤشرات قابلة للتخصيص" },
    ],
  },
  {
    icon: "ti-layout-dashboard",
    kicker: "لوحة التحكم",
    title: "أرقامك واضحة، والفترة باختيارك",
    body: "أعلى اللوحة: عدد الطلاب والحلقات والمعلمين ونسبة الحضور. اختر الفترة — اليوم أو ٧ أيام أو ٣٠ يوماً أو تاريخاً مخصصاً — وتتغير رسوم الحضور معها.",
    chips: ["اليوم", "٧ أيام", "٣٠ يوماً", "مخصص"],
    rows: [
      { icon: "ti-users", label: "الطلاب", badge: "١٢٠" },
      { icon: "ti-users-group", label: "الحلقات النشطة", badge: "١٢" },
      { icon: "ti-calendar-check", label: "الحضور — اليوم", badge: "٩٢٪", on: true },
    ],
  },
  {
    icon: "ti-arrows-exchange",
    kicker: "الطلاب",
    title: "نقل طالب لمسار آخر — بدرجاته أو من جديد",
    body: "عند تغيير مسار الطالب تختار ماذا يحدث لدرجاته. وكل نقل يُحفظ في «سجل المسارات» داخل ملف الطالب: من أين، وإلى أين، ومتى، ومن نفّذه.",
    adminOnly: true,
    flow: ["مسار التأسيس", "المسار المكثف"],
    rows: [
      { icon: "ti-transfer", label: "ينقل درجاته معه", on: true },
      { icon: "ti-refresh", label: "يبدأ من جديد" },
    ],
  },
  {
    icon: "ti-trash",
    kicker: "المسودات",
    title: "الحذف أصبح آمناً",
    body: "ما تحذفه من مسارات ومساجد وطلاب ومعلمين وأولياء أمور ومشرفين ينتقل إلى «المسودات» للاطلاع، ويُغلق دخول الحساب فوراً. ولا يُحذف المسجد إلا بعد حذف مساراته.",
    adminOnly: true,
    rows: [
      { icon: "ti-books", label: "مسار الحفظ المسائي", badge: "مسار" },
      { icon: "ti-user", label: "طالب محذوف", badge: "طالب" },
      { icon: "ti-eye", label: "للاطلاع فقط — لا يُسترجع من التطبيق", on: true },
    ],
  },
  {
    icon: "ti-award",
    kicker: "التقارير",
    title: "تقرير الإنجاز على مقاسك",
    body: "اختر أكثر من مسجد أو حلقة، ثم حدّد أقسام التقرير وأعمدة الجداول. المعاينة وملف PDF يتبعان اختيارك.",
    chips: ["نجوم الفترة", "ترتيب الحلقات", "لوحة الشرف"],
    rows: [
      { icon: "ti-building-mosque", label: "مسجدان محددان", on: true },
      { icon: "ti-columns", label: "الأعمدة: النقاط، المعدل، الحضور" },
      { icon: "ti-file-type-pdf", label: "تصدير PDF" },
    ],
  },
  {
    icon: "ti-target",
    kicker: "المؤشرات",
    title: "مؤشرات أدق للمتابعة",
    body: "مؤشر الغياب: نسبة الطلاب الذين تجاوز غيابهم ٢٥٪. مؤشر التعثر: عدد مرات رصد المعلمين له، للمتابعة دون مستهدف. والتميّز يُحسب على الفترة التي تختارها.",
    rows: [
      { icon: "ti-user-x", label: "الغياب", badge: "٨٪" },
      { icon: "ti-alert-triangle", label: "التعثر", badge: "للمتابعة" },
      { icon: "ti-star", label: "التميّز — حسب الفترة", on: true },
    ],
  },
  {
    icon: "ti-adjustments",
    kicker: "لمسات أخيرة",
    title: "أسهل في يومك",
    body: "تعديل بيانات المسجد في لوحة جانبية دون مغادرة الصفحة، وتفاصيل خطة الحفظ تظهر مباشرة في ملف الطالب. يمكنك مشاهدة هذه الجولة مجدداً من زر «ما الجديد».",
    rows: [
      { icon: "ti-layout-sidebar-left-expand", label: "تعديل المسجد في لوحة جانبية" },
      { icon: "ti-notebook", label: "خطة الحفظ ظاهرة دون إخفاء" },
      { icon: "ti-sparkles", label: "زر «ما الجديد» في لوحة التحكم", on: true },
    ],
  },
];

/** Staggered entrance for the mock's pieces; replays on every slide change. */
const enter = "animate-in fade-in slide-in-from-bottom-3 fill-mode-both duration-500 motion-reduce:animate-none";
const delay = (i: number) => ({ animationDelay: `${120 + i * 90}ms` });

/**
 * «ما الجديد»: a short slide deck shown once per admin/supervisor on the
 * dashboard (remembered per browser), and again from the topbar button.
 */
export function WhatsNewTour({
  userId,
  readOnly,
  open,
  onOpenChange,
}: {
  userId: string;
  readOnly: boolean;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const slides = SLIDES.filter((s) => !(readOnly && s.adminOnly));
  const [i, setI] = useState(0);
  const [dir, setDir] = useState<1 | -1>(1);
  const last = i === slides.length - 1;
  const s = slides[i];

  useEffect(() => {
    if (open) setI(0);
  }, [open]);

  function close() {
    try {
      localStorage.setItem(seenKey(userId), "1");
    } catch {
      /* private mode: the tour just shows again next time */
    }
    onOpenChange(false);
  }
  const go = (n: number) => {
    if (n < 0 || n >= slides.length) return;
    setDir(n > i ? 1 : -1);
    setI(n);
  };

  return (
    <Dialog open={open} onOpenChange={(o) => (o ? onOpenChange(true) : close())}>
      <DialogContent
        dir="rtl"
        className="max-w-xl gap-0 overflow-hidden rounded-3xl p-0 font-almarai sm:rounded-3xl [&>button:last-child]:left-4 [&>button:last-child]:right-auto [&>button:last-child]:top-4"
        onKeyDown={(e) => {
          // RTL: the left arrow moves forward.
          if (e.key === "ArrowLeft") go(i + 1);
          if (e.key === "ArrowRight") go(i - 1);
        }}
      >
        {/* ── Stage: animated mock of the feature ── */}
        <div className="relative overflow-hidden bg-brand-soft px-6 pt-10 pb-6">
          <span className="absolute top-4 right-5 text-xs font-bold text-muted-foreground tabular-nums">
            {toAr(i + 1)} / {toAr(slides.length)}
          </span>
          <div
            key={i}
            className={cn(
              "flex flex-col items-center gap-4 animate-in fade-in duration-300 motion-reduce:animate-none",
              dir === 1 ? "slide-in-from-left-8" : "slide-in-from-right-8",
            )}
          >
            <span className="relative grid size-16 place-items-center">
              <span className="absolute inset-0 animate-ping rounded-2xl bg-primary/15 [animation-duration:2.4s] motion-reduce:hidden" />
              <span className="relative grid size-16 place-items-center rounded-2xl bg-primary text-primary-foreground shadow-lg">
                <Ti name={s.icon} className="text-3xl" />
              </span>
            </span>

            {s.chips && (
              <div className="flex flex-wrap justify-center gap-1.5">
                {s.chips.map((c, n) => (
                  <span
                    key={c}
                    style={delay(n)}
                    className={cn(
                      enter,
                      "rounded-full border px-3 py-1 text-xs font-bold",
                      n === 0 ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card text-muted-foreground",
                    )}
                  >
                    {c}
                  </span>
                ))}
              </div>
            )}

            {s.flow && (
              <div className="flex items-center gap-2 text-sm font-bold">
                <span style={delay(0)} className={cn(enter, "rounded-xl bg-card px-3 py-2 text-muted-foreground shadow-sm")}>{s.flow[0]}</span>
                <span style={delay(1)} className={cn(enter, "text-primary")}><Ti name="ti-arrow-left" /></span>
                <span style={delay(2)} className={cn(enter, "rounded-xl bg-card px-3 py-2 shadow-sm ring-2 ring-primary")}>{s.flow[1]}</span>
              </div>
            )}

            <ul className="flex w-full max-w-sm flex-col gap-2">
              {s.rows.map((r, n) => (
                <li
                  key={r.label}
                  style={delay(n + (s.chips?.length ?? 0) + (s.flow ? 3 : 0))}
                  className={cn(
                    enter,
                    "flex items-center gap-2.5 rounded-xl bg-card px-3 py-2.5 text-sm font-bold shadow-sm",
                    r.on && "ring-2 ring-primary",
                  )}
                >
                  <Ti name={r.icon} className="shrink-0 text-lg text-gold-ink" />
                  <span className="min-w-0 flex-1 truncate">{r.label}</span>
                  {r.badge && <span className="shrink-0 text-xs text-muted-foreground tabular-nums">{r.badge}</span>}
                  {r.on && !r.badge && <Ti name="ti-circle-check" className="shrink-0 text-primary" />}
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* ── Text ── */}
        <div key={`t${i}`} className="flex flex-col gap-2 px-6 pt-5 animate-in fade-in duration-500 motion-reduce:animate-none">
          <span className="text-xs font-extrabold text-gold-ink">{s.kicker}</span>
          <DialogTitle className="text-xl font-extrabold leading-relaxed">{s.title}</DialogTitle>
          <DialogDescription className="text-sm leading-7 text-muted-foreground">{s.body}</DialogDescription>
        </div>

        {/* ── Progress + controls ── */}
        <div className="flex flex-col gap-4 px-6 pt-4 pb-6">
          <div className="flex justify-center gap-1.5" role="tablist" aria-label="الشرائح">
            {slides.map((sl, n) => (
              <button
                key={sl.title}
                type="button"
                role="tab"
                aria-selected={n === i}
                aria-label={`${toAr(n + 1)}: ${sl.title}`}
                onClick={() => go(n)}
                className={cn("h-2 rounded-full transition-all duration-300", n === i ? "w-7 bg-primary" : "w-2 bg-border hover:bg-muted-foreground")}
              />
            ))}
          </div>
          <div className="flex items-center gap-2">
            {!last && (
              <NdButton variant="ghost" onClick={close}>
                تخطي
              </NdButton>
            )}
            <span className="flex-1" />
            {i > 0 && (
              <NdButton variant="outline" icon="ti-arrow-right" onClick={() => go(i - 1)}>
                السابق
              </NdButton>
            )}
            {last ? (
              <NdButton icon="ti-rocket" onClick={close}>
                ابدأ الاستخدام
              </NdButton>
            ) : (
              <NdButton icon="ti-arrow-left" onClick={() => go(i + 1)} autoFocus>
                التالي
              </NdButton>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

/** True when this user hasn't seen the current tour on this browser. */
export function shouldShowWhatsNew(userId: string | undefined): boolean {
  if (!userId || typeof window === "undefined") return false;
  try {
    return localStorage.getItem(seenKey(userId)) !== "1";
  } catch {
    return false;
  }
}
