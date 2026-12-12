import { useEffect, useState } from "react";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { NdButton, Ti } from "@/redesign/components";
import { cn } from "@/lib/utils";
import { toAr } from "../../../../lib/format";

/** Bump the version to show the tour again after the next round of changes. */
const SEEN_KEY = "qh_whats_new_2026_12";
const seenKey = (userId: string) => `${SEEN_KEY}:${userId}`;

type Row = {
  icon: string;
  label: string;
  /** Counts up from 0 when the slide opens. */
  count?: number;
  unit?: string;
  badge?: string;
  /** The control the cursor glides to and «clicks». */
  on?: boolean;
};
type Slide = {
  icon: string;
  kicker: string;
  title: string;
  body: string;
  /** Title in the mock window's bar. */
  page: string;
  /** Hidden from supervisors (read-only: they can't move or delete). */
  adminOnly?: boolean;
  chips?: string[];
  /** Which chip shows as selected (default the first). */
  activeChip?: number;
  flow?: [string, string];
  rows: Row[];
};

const SLIDES: Slide[] = [
  {
    icon: "ti-sparkles",
    kicker: "ما الجديد",
    title: "أهلاً بك في التصميم الجديد",
    body: "واجهة أوضح وأسرع، وتعمل بالراحة نفسها على الجوال. إليك أهم ما أُضيف في أقل من دقيقة.",
    page: "المنصة",
    rows: [
      { icon: "ti-layout-dashboard", label: "لوحة تحكم بأرقام واضحة دائماً" },
      { icon: "ti-id-badge-2", label: "ملف كامل لكل طالب" },
      { icon: "ti-arrows-exchange", label: "نقل الطلاب بين المسارات بدرجاتهم" },
      { icon: "ti-award", label: "تقارير ومؤشرات قابلة للتخصيص", on: true },
    ],
  },
  {
    icon: "ti-layout-dashboard",
    kicker: "لوحة التحكم",
    title: "أرقامك واضحة، والفترة باختيارك",
    body: "أعلى اللوحة: عدد الطلاب والحلقات والمعلمين ونسبة الحضور. اختر الفترة — اليوم أو ٧ أيام أو ٣٠ يوماً أو تاريخاً مخصصاً — وتتغير رسوم الحضور معها.",
    page: "لوحة التحكم",
    chips: ["اليوم", "٧ أيام", "٣٠ يوماً", "مخصص"],
    rows: [
      { icon: "ti-users", label: "الطلاب", count: 120 },
      { icon: "ti-users-group", label: "الحلقات النشطة", count: 12 },
      { icon: "ti-calendar-check", label: "الحضور — اليوم", count: 92, unit: "٪", on: true },
    ],
  },
  {
    icon: "ti-id-badge-2",
    kicker: "ملف الطالب",
    title: "كل ما يخص الطالب في صفحة واحدة",
    body: "اضغط على اسم أي طالب ليفتح ملفه: نظرة عامة، والحفظ وخطته، والحضور، والتقييمات، والواجبات، و«سجل المسارات» الذي يوضّح تنقّله بين المسارات.",
    page: "ملف الطالب",
    chips: ["نظرة عامة", "الحفظ", "الحضور", "التقييمات", "سجل المسارات"],
    activeChip: 4,
    rows: [
      { icon: "ti-user-circle", label: "طالب — مسار التأسيس", badge: "نشط" },
      { icon: "ti-calendar-stats", label: "نسبة الحضور", count: 95, unit: "٪" },
      { icon: "ti-arrows-exchange", label: "نُقل إلى المسار المكثف — بدرجاته", on: true },
    ],
  },
  {
    icon: "ti-arrows-exchange",
    kicker: "الطلاب",
    title: "نقل طالب لمسار آخر — بدرجاته أو من جديد",
    body: "عند تغيير مسار الطالب تختار ماذا يحدث لدرجاته. وكل نقل يُحفظ في «سجل المسارات» داخل ملف الطالب: من أين، وإلى أين، ومتى، ومن نفّذه.",
    page: "تعديل الطالب",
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
    page: "المسودات",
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
    page: "تقرير الإنجاز والتميّز",
    chips: ["نجوم الفترة", "ترتيب الحلقات", "لوحة الشرف"],
    rows: [
      { icon: "ti-building-mosque", label: "المساجد المحددة", count: 2 },
      { icon: "ti-columns", label: "الأعمدة: النقاط، المعدل، الحضور" },
      { icon: "ti-file-type-pdf", label: "تصدير PDF", on: true },
    ],
  },
  {
    icon: "ti-target",
    kicker: "المؤشرات",
    title: "مؤشرات أدق للمتابعة",
    body: "مؤشر الغياب: نسبة الطلاب الذين تجاوز غيابهم ٢٥٪. مؤشر التعثر: عدد مرات رصد المعلمين له، للمتابعة دون مستهدف. والتميّز يُحسب على الفترة التي تختارها.",
    page: "مؤشرات الأداء",
    rows: [
      { icon: "ti-user-x", label: "الغياب", count: 8, unit: "٪" },
      { icon: "ti-alert-triangle", label: "التعثر", badge: "للمتابعة" },
      { icon: "ti-star", label: "التميّز — حسب الفترة", on: true },
    ],
  },
  {
    icon: "ti-adjustments",
    kicker: "لمسات أخيرة",
    title: "أسهل في يومك",
    body: "تعديل بيانات المسجد في لوحة جانبية دون مغادرة الصفحة، وتفاصيل خطة الحفظ تظهر مباشرة في ملف الطالب. ويمكنك مشاهدة هذه الجولة مجدداً من زر «ما الجديد».",
    page: "لوحة التحكم",
    rows: [
      { icon: "ti-layout-sidebar-left-expand", label: "تعديل المسجد في لوحة جانبية" },
      { icon: "ti-notebook", label: "خطة الحفظ ظاهرة دون إخفاء" },
      { icon: "ti-sparkles", label: "زر «ما الجديد»", on: true },
    ],
  },
];

const STEP_MS = 90;
const BASE_MS = 150;
/** Staggered entrance for the mock's pieces; replays on every slide change. */
const enter = "animate-in fade-in slide-in-from-bottom-3 fill-mode-both duration-500 motion-reduce:animate-none";
const delay = (n: number) => ({ animationDelay: `${BASE_MS + n * STEP_MS}ms` });

const reducedMotion = () =>
  typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

/** Counts 0 → target (ease-out) after `wait` ms; instant with reduced motion. */
function CountUp({ to, unit = "", wait }: { to: number; unit?: string; wait: number }) {
  const [v, setV] = useState(() => (reducedMotion() ? to : 0));
  useEffect(() => {
    if (reducedMotion()) return;
    let raf = 0;
    const t0 = performance.now() + wait;
    const step = (t: number) => {
      const p = Math.min(Math.max((t - t0) / 900, 0), 1);
      setV(Math.round(to * (1 - (1 - p) ** 3)));
      if (p < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [to, wait]);
  return (
    <span className="shrink-0 text-sm font-extrabold text-foreground tabular-nums">
      {toAr(v)}
      {unit}
    </span>
  );
}

/** The mock window: chips / flow / rows, with the cursor landing on the «on» row. */
function Mock({ s }: { s: Slide }) {
  const lead = (s.chips?.length ?? 0) + (s.flow ? 3 : 0);
  // The cursor sets off once every row is in, then clicks.
  const cursorAt = BASE_MS + (lead + s.rows.length) * STEP_MS + 150;
  const clickAt = cursorAt + 900;
  return (
    <div className="w-full max-w-sm overflow-hidden rounded-2xl border border-border/70 bg-card/80 shadow-xl backdrop-blur">
      <div className="flex items-center gap-2 border-b border-border/70 px-3 py-2">
        <span className="flex gap-1" aria-hidden>
          <span className="size-2 rounded-full bg-danger/60" />
          <span className="size-2 rounded-full bg-gold-400/80" />
          <span className="size-2 rounded-full bg-success/60" />
        </span>
        <span className="min-w-0 flex-1 truncate text-center text-[11px] font-bold text-muted-foreground">{s.page}</span>
      </div>
      <div className="flex flex-col gap-2.5 p-3">
        {s.chips && (
          <div className="flex flex-wrap gap-1.5">
            {s.chips.map((c, n) => (
              <span
                key={c}
                style={delay(n)}
                className={cn(
                  enter,
                  "rounded-full border px-2.5 py-0.5 text-[11px] font-bold",
                  n === (s.activeChip ?? 0) ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card text-muted-foreground",
                )}
              >
                {c}
              </span>
            ))}
          </div>
        )}
        {s.flow && (
          <div className="flex items-center justify-center gap-2 py-1 text-xs font-bold">
            <span style={delay(0)} className={cn(enter, "rounded-lg bg-surface-2 px-2.5 py-1.5 text-muted-foreground")}>{s.flow[0]}</span>
            <span style={delay(1)} className={cn(enter, "text-primary")}>
              <Ti name="ti-arrow-left" />
            </span>
            <span style={delay(2)} className={cn(enter, "rounded-lg bg-brand-soft px-2.5 py-1.5 text-primary")}>{s.flow[1]}</span>
          </div>
        )}
        <ul className="flex flex-col gap-2">
          {s.rows.map((r, n) => (
            <li
              key={r.label}
              style={delay(lead + n)}
              className={cn(enter, "relative flex items-center gap-2.5 overflow-hidden rounded-xl bg-surface-2 px-3 py-2.5 text-sm font-bold")}
            >
              {r.on && (
                <>
                  {/* selected state + sheen, after the click */}
                  <span
                    className="pointer-events-none absolute inset-0 rounded-xl animate-tour-select motion-reduce:animate-none"
                    style={{ animationDelay: `${clickAt}ms` }}
                  />
                  <span
                    className="pointer-events-none absolute inset-y-0 w-1/2 bg-gradient-to-l from-transparent via-white/40 to-transparent animate-tour-sheen motion-reduce:hidden"
                    style={{ animationDelay: `${clickAt + 100}ms` }}
                  />
                </>
              )}
              <Ti name={r.icon} className="shrink-0 text-lg text-gold-ink" />
              <span className="min-w-0 flex-1 truncate">{r.label}</span>
              {r.count !== undefined && <CountUp to={r.count} unit={r.unit} wait={BASE_MS + (lead + n) * STEP_MS} />}
              {r.badge && <span className="shrink-0 rounded-full bg-card px-2 py-0.5 text-[11px] text-muted-foreground">{r.badge}</span>}
              {r.on && (
                // The cursor glides in and clicks; a ripple marks the click.
                <span className="pointer-events-none absolute left-1/3 top-1/2 motion-reduce:hidden" aria-hidden>
                  <span
                    className="absolute -left-2 -top-2 size-4 rounded-full bg-primary/40 animate-tour-click"
                    style={{ animationDelay: `${clickAt}ms` }}
                  />
                  <span className="block animate-tour-cursor drop-shadow-md" style={{ animationDelay: `${cursorAt}ms` }}>
                    <Ti name="ti-pointer" className="text-xl text-foreground" />
                  </span>
                </span>
              )}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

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
        className="max-h-[94dvh] max-w-xl gap-0 overflow-y-auto overflow-x-hidden rounded-3xl p-0 font-almarai sm:rounded-3xl [&>button:last-child]:left-4 [&>button:last-child]:right-auto [&>button:last-child]:top-4 [&>button:last-child]:z-10"
        onKeyDown={(e) => {
          // RTL: the left arrow moves forward.
          if (e.key === "ArrowLeft") go(i + 1);
          if (e.key === "ArrowRight") go(i - 1);
        }}
      >
        {/* ── Stage ── */}
        <div className="relative overflow-hidden bg-brand-soft px-5 pt-9 pb-6">
          {/* progress across the tour */}
          <div className="absolute inset-x-0 top-0 h-1 bg-primary/10">
            <div
              className="h-full rounded-l-full bg-primary transition-[width] duration-500 ease-out"
              style={{ width: `${((i + 1) / slides.length) * 100}%` }}
            />
          </div>
          {/* drifting background shapes */}
          <span aria-hidden className="pointer-events-none absolute -top-16 -right-10 size-48 rounded-full bg-primary/10 blur-2xl animate-tour-float motion-reduce:animate-none" />
          <span aria-hidden className="pointer-events-none absolute -bottom-20 -left-12 size-56 rounded-full bg-gold-400/20 blur-2xl animate-tour-float [animation-delay:-4s] motion-reduce:animate-none" />

          <span className="absolute top-4 right-5 text-xs font-bold text-muted-foreground tabular-nums">
            {toAr(i + 1)} / {toAr(slides.length)}
          </span>

          <div
            key={i}
            className={cn(
              "relative flex min-h-72 flex-col items-center gap-4 animate-in fade-in zoom-in-95 duration-500 motion-reduce:animate-none",
              dir === 1 ? "slide-in-from-left-10" : "slide-in-from-right-10",
            )}
          >
            <span className="relative grid size-14 place-items-center">
              <span className="absolute inset-0 animate-ping rounded-2xl bg-primary/20 [animation-duration:2.4s] motion-reduce:hidden" />
              <span className="relative grid size-14 place-items-center rounded-2xl bg-primary text-primary-foreground shadow-lg">
                <Ti name={s.icon} className="text-2xl" />
              </span>
            </span>
            <Mock s={s} />
          </div>
        </div>

        {/* ── Text ── */}
        <div
          key={`t${i}`}
          className="flex flex-col gap-2 px-6 pt-5 animate-in fade-in slide-in-from-bottom-2 fill-mode-both duration-500 [animation-delay:120ms] motion-reduce:animate-none"
        >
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
                className={cn(
                  "h-2 rounded-full transition-all duration-300",
                  n === i ? "w-7 bg-primary" : n < i ? "w-2 bg-primary/40" : "w-2 bg-border hover:bg-muted-foreground",
                )}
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
