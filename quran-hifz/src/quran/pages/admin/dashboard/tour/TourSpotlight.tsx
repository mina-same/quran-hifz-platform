import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { NdButton, Ti } from "@/redesign/components";
import { cn } from "@/lib/utils";
import { toAr } from "../../../../../lib/format";
import type { TourStep } from "./steps";

type Box = { top: number; left: number; width: number; height: number };

const PAD = 8; // space between the element and the spotlight ring
const GAP = 14; // space between the ring and the caption
const EDGE = 12; // keep the caption this far inside the viewport
const CARD_W = 340;

const reducedMotion = () =>
  typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

const visible = (el: Element) => {
  const r = el.getBoundingClientRect();
  return r.width > 0 && r.height > 0;
};
/** First visible `[data-tour=id]` (the sidebar exists twice: rail + phone drawer). */
const findTarget = (id: string) =>
  Array.from(document.querySelectorAll(`[data-tour="${id}"]`)).find(visible) ?? null;

/** Where the caption goes: beside sidebar items, else below, else above, else bottom. */
function place(box: Box | null, beside: boolean, cardH: number): { top: number; left: number } {
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const w = Math.min(CARD_W, vw - EDGE * 2);
  const clampX = (x: number) => Math.min(Math.max(x, EDGE), vw - w - EDGE);
  const clampY = (y: number) => Math.min(Math.max(y, EDGE), vh - cardH - EDGE);
  if (!box) return { top: clampY(vh / 2 - cardH / 2), left: clampX(vw / 2 - w / 2) };
  const midX = box.left + box.width / 2 - w / 2;
  if (beside) {
    const left = box.left - PAD - GAP - w; // RTL: the sidebar is on the right, so the caption sits to its left
    if (left >= EDGE) return { top: clampY(box.top + box.height / 2 - cardH / 2), left };
  }
  const below = box.top + box.height + PAD + GAP;
  if (below + cardH <= vh - EDGE) return { top: below, left: clampX(midX) };
  const above = box.top - PAD - GAP - cardH;
  if (above >= EDGE) return { top: above, left: clampX(midX) };
  return { top: vh - cardH - EDGE, left: clampX(midX) };
}

const SPARKS = Array.from({ length: 14 }, (_, n) => {
  const a = (n / 14) * Math.PI * 2;
  const d = 90 + (n % 3) * 30;
  return { dx: `${Math.cos(a) * d}px`, dy: `${Math.sin(a) * d}px`, delay: `${(n % 4) * 60}ms` };
});

/**
 * The walk: dims the page, glides a gold-ringed spotlight to each step's real
 * element and puts a caption card beside it; then a short celebration.
 */
export function TourSpotlight({ steps, onDone }: { steps: TourStep[]; onDone: () => void }) {
  const [i, setI] = useState(0);
  const [ended, setEnded] = useState(false);
  const [box, setBox] = useState<Box | null>(null);
  const [viaMenu, setViaMenu] = useState(false);
  const [cardH, setCardH] = useState(220);
  const elRef = useRef<Element | null>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  const nextRef = useRef<HTMLButtonElement>(null);
  const step = steps[i];
  const last = i === steps.length - 1;

  // Resolve this step's element (menu button on phones for sidebar items) and bring it into view.
  useLayoutEffect(() => {
    if (ended) return;
    let el = findTarget(step.target);
    let menu = false;
    if (!el && step.navItem) {
      el = findTarget("menu");
      menu = !!el;
    }
    elRef.current = el;
    setViaMenu(menu);
    el?.scrollIntoView({ block: "center", inline: "nearest", behavior: reducedMotion() ? "auto" : "smooth" });
  }, [i, ended, step]);

  // Follow the element every frame (covers smooth scroll, page scroll, resize, late layout).
  useEffect(() => {
    if (ended) return;
    let raf = 0;
    const tick = () => {
      const el = elRef.current;
      const r = el && el.isConnected && visible(el) ? el.getBoundingClientRect() : null;
      setBox((prev) => {
        if (!r) return prev === null ? prev : null;
        if (prev && prev.top === r.top && prev.left === r.left && prev.width === r.width && prev.height === r.height) return prev;
        return { top: r.top, left: r.left, width: r.width, height: r.height };
      });
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [ended]);

  // Measure the caption so it can be placed without overflowing.
  useLayoutEffect(() => {
    if (cardRef.current) setCardH(cardRef.current.offsetHeight);
  }, [i, ended, viaMenu]);

  useEffect(() => {
    nextRef.current?.focus({ preventScroll: true });
  }, [i, ended]);

  const go = (n: number) => {
    if (n >= steps.length) return setEnded(true);
    if (n >= 0) setI(n);
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onDone();
      else if (!ended && e.key === "ArrowLeft") go(i + 1); // RTL: left = forward
      else if (!ended && e.key === "ArrowRight") go(i - 1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const beside = !!step.navItem && !viaMenu;
  const pos = place(ended ? null : box, beside, cardH);
  const glide = "transition-all duration-[450ms] ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none";

  return (
    <div dir="rtl" className="font-almarai">
      {/* click shield: the page stays visible but not clickable during the walk */}
      <div className="fixed inset-0 z-[80]" aria-hidden onClick={(e) => e.stopPropagation()} />

      {/* spotlight: a hole whose huge shadow dims everything else */}
      <div
        aria-hidden
        className={cn("pointer-events-none fixed z-[81] rounded-2xl ring-2 ring-gold-400/90", glide, (!box || ended) && "ring-0")}
        style={
          box && !ended
            ? { top: box.top - PAD, left: box.left - PAD, width: box.width + PAD * 2, height: box.height + PAD * 2, boxShadow: "0 0 0 9999px rgb(10 4 6 / 0.62), 0 0 32px 4px rgb(201 177 131 / 0.45)" }
            : { top: window.innerHeight / 2, left: window.innerWidth / 2, width: 0, height: 0, boxShadow: "0 0 0 9999px rgb(10 4 6 / 0.62)" }
        }
      >
        {box && !ended && <span className="absolute inset-0 animate-ping rounded-2xl ring-2 ring-gold-400/50 [animation-duration:2.2s] motion-reduce:hidden" />}
      </div>

      {/* caption card */}
      <div
        ref={cardRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="tour-step-title"
        className={cn("fixed z-[82] rounded-2xl border border-border bg-card p-5 text-card-foreground shadow-2xl", glide)}
        style={{ top: pos.top, left: pos.left, width: Math.min(CARD_W, window.innerWidth - EDGE * 2) }}
      >
        {ended ? (
          <div className="relative flex flex-col items-center gap-3 text-center">
            <span className="relative grid size-16 place-items-center">
              {SPARKS.map((s, n) => (
                <span
                  key={n}
                  aria-hidden
                  className="absolute size-2 rounded-full bg-gold-400 animate-tour-spark motion-reduce:hidden"
                  style={{ ["--dx" as string]: s.dx, ["--dy" as string]: s.dy, animationDelay: s.delay }}
                />
              ))}
              <span className="relative grid size-16 place-items-center rounded-2xl bg-primary text-primary-foreground shadow-lg animate-in zoom-in-50 duration-500 motion-reduce:animate-none">
                <Ti name="ti-confetti" className="text-3xl" />
              </span>
            </span>
            <h2 id="tour-step-title" className="text-lg font-extrabold">أنت جاهز!</h2>
            <p className="text-sm leading-7 text-muted-foreground">هذا كل الجديد. نتمنى لك يوماً مباركاً مع طلابك.</p>
            <NdButton ref={nextRef} icon="ti-rocket" className="mt-1 w-full" onClick={onDone}>
              ابدأ الاستخدام
            </NdButton>
          </div>
        ) : (
          <div key={i} className="flex flex-col gap-3 animate-in fade-in slide-in-from-bottom-2 duration-300 motion-reduce:animate-none">
            <div className="flex items-center gap-3">
              <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-brand-soft text-gold-ink">
                <Ti name={step.icon} className="text-xl" />
              </span>
              <h2 id="tour-step-title" className="min-w-0 flex-1 text-base font-extrabold leading-snug">{step.title}</h2>
              <span className="shrink-0 text-xs font-bold text-muted-foreground tabular-nums">
                {toAr(i + 1)} / {toAr(steps.length)}
              </span>
            </div>
            <p className="text-sm leading-7 text-muted-foreground">{step.body}</p>
            {viaMenu && step.navItem && (
              <p className="flex items-center gap-1.5 rounded-lg bg-surface-2 px-3 py-2 text-xs font-bold">
                <Ti name="ti-menu-2" /> من القائمة: {step.navItem}
              </p>
            )}
            <div className="flex items-center gap-2 pt-1">
              <div className="flex flex-1 gap-1" aria-hidden>
                {steps.map((s, n) => (
                  <span key={s.target} className={cn("h-1.5 rounded-full transition-all duration-300", n === i ? "w-5 bg-primary" : n < i ? "w-1.5 bg-primary/40" : "w-1.5 bg-border")} />
                ))}
              </div>
              <button type="button" onClick={onDone} className="h-9 rounded-lg px-2 text-xs font-bold text-muted-foreground hover:text-foreground">
                تخطي
              </button>
              {i > 0 && (
                <NdButton variant="outline" size="sm" onClick={() => go(i - 1)} aria-label="السابق">
                  <Ti name="ti-arrow-right" />
                </NdButton>
              )}
              <NdButton ref={nextRef} size="sm" icon="ti-arrow-left" onClick={() => go(i + 1)}>
                {last ? "إنهاء" : "التالي"}
              </NdButton>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
