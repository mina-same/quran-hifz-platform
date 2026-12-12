import { useEffect, useRef, useState } from "react";
import { NdButton, NdLogo } from "@/redesign/components";
import { cn } from "@/lib/utils";

const reducedMotion = () =>
  typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

/**
 * Full-screen brand moment before the walk: the mihrab arch rises once, the
 * headline follows, and «ابدأ الجولة» closes the layer like a curtain onto
 * the real dashboard. Esc / «تخطي» skip the whole tour.
 */
/** `onLeave` fires as the curtain starts, `onStart` once it has closed. */
export function TourIntro({ onStart, onSkip, onLeave }: { onStart: () => void; onSkip: () => void; onLeave?: () => void }) {
  const [leaving, setLeaving] = useState(false);
  const startRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const t = setTimeout(() => startRef.current?.focus(), 900);
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onSkip();
    window.addEventListener("keydown", onKey);
    return () => {
      clearTimeout(t);
      window.removeEventListener("keydown", onKey);
    };
  }, [onSkip]);

  function start() {
    onLeave?.();
    if (reducedMotion()) return onStart();
    setLeaving(true);
    setTimeout(onStart, 780); // curtain length
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="tour-intro-title"
      dir="rtl"
      className={cn(
        "fixed inset-0 z-[90] grid place-items-center overflow-hidden bg-deeper px-6 font-almarai text-gold-50",
        "animate-in fade-in duration-500 motion-reduce:animate-none",
        leaving && "animate-tour-curtain",
      )}
    >
      {/* glow + slow drifting light */}
      <div aria-hidden className="pointer-events-none absolute inset-0 bg-[radial-gradient(60%_55%_at_50%_35%,var(--nd-deep-glow),transparent)]" />
      <span aria-hidden className="pointer-events-none absolute -top-24 right-[10%] size-80 rounded-full bg-gold-400/10 blur-3xl animate-tour-float motion-reduce:animate-none" />
      <span aria-hidden className="pointer-events-none absolute -bottom-28 left-[8%] size-96 rounded-full bg-gold-400/10 blur-3xl animate-tour-float [animation-delay:-4s] motion-reduce:animate-none" />

      <div className="relative flex max-w-lg flex-col items-center gap-5 text-center">
        <NdLogo variant="symbol" tone="gold" height={112} className="animate-tour-rise motion-reduce:animate-none" />
        <span className="animate-in fade-in slide-in-from-bottom-2 fill-mode-both text-xs font-bold tracking-wide text-gold-300/80 duration-700 [animation-delay:700ms] motion-reduce:animate-none">
          جمعية تحفيظ القرآن بالعماير
        </span>
        <h1
          id="tour-intro-title"
          className="animate-in fade-in slide-in-from-bottom-4 fill-mode-both text-3xl font-extrabold leading-snug duration-700 [animation-delay:850ms] sm:text-4xl motion-reduce:animate-none"
        >
          تصميم جديد لمنصة التحفيظ
        </h1>
        <p className="animate-in fade-in slide-in-from-bottom-3 fill-mode-both text-base leading-8 text-gold-100/80 duration-700 [animation-delay:1050ms] motion-reduce:animate-none">
          واجهة أوضح وأسرع — ودقيقة واحدة تعرّفك على كل جديد
        </p>
        <div className="mt-2 flex animate-in items-center gap-3 fade-in fill-mode-both duration-700 [animation-delay:1300ms] motion-reduce:animate-none">
          <NdButton ref={startRef} variant="gold" size="lg" icon="ti-player-play" onClick={start} disabled={leaving}>
            ابدأ الجولة
          </NdButton>
          <button
            type="button"
            onClick={onSkip}
            className="h-11 rounded-xl px-4 text-sm font-bold text-gold-100/70 transition-colors hover:bg-white/5 hover:text-gold-50"
          >
            تخطي
          </button>
        </div>
      </div>
    </div>
  );
}
