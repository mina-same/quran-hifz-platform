import { useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { toAr } from "@/lib/format";
import { NdButton, NdLogo, Ti } from "./primitives";

/*
 * Promotional blocks (replaces pages/LandingPage.tsx, section by section).
 * Same copy and data as the live landing page, in the new brand.
 * Motion: one orchestrated hero entrance + count-up on the numbers; nothing
 * else animates on its own. Both respect prefers-reduced-motion.
 */

const reduced = () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/* ── Header ───────────────────────────────────────────────── */
export function NdLandingHeader({ onLogin, dark, onToggleTheme }: { onLogin: () => void; dark?: boolean; onToggleTheme?: () => void }) {
  return (
    <header className="absolute inset-x-0 top-0 z-10">
      <div className="mx-auto flex h-20 max-w-6xl items-center justify-between gap-3 px-4 sm:px-8">
        <NdLogo tone="gold" height={40} />
        <div className="flex items-center gap-1 sm:gap-2">
          {onToggleTheme && (
            <button type="button" onClick={onToggleTheme} aria-label="تبديل المظهر" className="grid size-10 place-items-center rounded-xl text-lg text-gold-200 transition-colors hover:bg-white/10">
              <Ti name={dark ? "ti-sun" : "ti-moon"} />
            </button>
          )}
          <NdButton variant="gold" icon="ti-login-2" onClick={onLogin} aria-label="تسجيل الدخول" className="px-3.5 sm:px-5"><span className="hidden min-[400px]:inline">تسجيل الدخول</span></NdButton>
        </div>
      </div>
    </header>
  );
}

/* ── Hero ─────────────────────────────────────────────────────
 * Keeps the live site's video, under a deep burgundy veil, with the brand
 * pattern and the mihrab arch framing the headline. */
export function NdLandingHero({ onLogin, onMore, video = "/10661535-hd_1920_1080_30fps.mp4" }: { onLogin: () => void; onMore?: () => void; video?: string }) {
  const [shown, setShown] = useState(false);
  useEffect(() => {
    const t = requestAnimationFrame(() => setShown(true));
    return () => cancelAnimationFrame(t);
  }, []);
  const step = (i: number) => ({
    className: cn("transition-[opacity,transform] duration-1000 ease-brand", shown ? "translate-y-0 opacity-100" : "translate-y-4 opacity-0"),
    style: { transitionDelay: `${i * 120}ms` },
  });

  return (
    <section className="relative isolate flex min-h-[640px] items-center overflow-hidden bg-deeper pt-24 pb-28 text-gold-50 sm:min-h-[720px]">
      <video src={video} autoPlay={!reduced()} muted loop playsInline preload="metadata" aria-hidden className="absolute inset-0 -z-20 size-full object-cover opacity-40" />
      <div aria-hidden className="absolute inset-0 -z-10 bg-[linear-gradient(to_bottom,color-mix(in_srgb,var(--nd-deeper)_75%,transparent),color-mix(in_srgb,var(--nd-deeper)_92%,transparent)_70%,var(--nd-deeper))]" />
      <div aria-hidden className="absolute inset-0 -z-10 bg-[url(/brand/pattern-horizontal.svg)] bg-[length:160px] opacity-[0.06]" />

      <div className="mx-auto w-full max-w-6xl px-5 text-center sm:px-8">
        {/* the arch: a thin gold mihrab outline behind the headline */}
        <div aria-hidden className="arch-top pointer-events-none absolute inset-x-0 top-28 mx-auto h-[420px] max-w-[560px] rounded-b-none border border-b-0 border-gold-400/25 sm:top-24" style={{ borderStartStartRadius: "50% 220px", borderStartEndRadius: "50% 220px" }} />

        <p className={cn("relative font-quran text-2xl text-gold-300 sm:text-[28px]", step(0).className)} style={step(0).style}>بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ</p>
        <h1 className={cn("relative mx-auto mt-6 max-w-3xl text-4xl leading-[1.3] font-extrabold text-balance sm:text-6xl sm:leading-[1.25]", step(1).className)} style={step(1).style}>
          منصة متكاملة لإدارة حلقات تحفيظ القرآن
        </h1>
        <p className={cn("relative mx-auto mt-5 max-w-xl text-base leading-8 text-gold-50/75 sm:text-lg", step(2).className)} style={step(2).style}>
          تجمع الطلاب والمعلمين وأولياء الأمور والإدارة في منظومة واحدة لخدمة كتاب الله.
        </p>
        <div className={cn("relative mt-9 flex flex-wrap justify-center gap-3", step(3).className)} style={step(3).style}>
          <NdButton variant="gold" size="lg" icon="ti-login-2" onClick={onLogin}>ادخل إلى بوابتك</NdButton>
          {onMore && (
            <NdButton size="lg" variant="outline" icon="ti-chevron-down" onClick={onMore} className="border-gold-400/40 text-gold-100 hover:bg-white/10 hover:text-gold-50">
              تعرّف على البوابات
            </NdButton>
          )}
        </div>
      </div>
      <div aria-hidden className="absolute inset-x-0 bottom-0 h-px bg-gradient-to-l from-transparent via-gold-400/50 to-transparent" />
    </section>
  );
}

/* ── Count-up numbers ─────────────────────────────────────── */
function useCountUp(target: number) {
  const ref = useRef<HTMLDivElement>(null);
  const [val, setVal] = useState(0);
  useEffect(() => {
    if (reduced()) { setVal(target); return; }
    let raf = 0;
    const ob = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      ob.disconnect();
      let start: number | null = null;
      const tick = (ts: number) => {
        start ??= ts;
        const p = Math.min((ts - start) / 1600, 1);
        setVal(Math.round((1 - Math.pow(1 - p, 3)) * target));
        if (p < 1) raf = requestAnimationFrame(tick);
      };
      raf = requestAnimationFrame(tick);
    }, { threshold: 0.4 });
    if (ref.current) ob.observe(ref.current);
    return () => { ob.disconnect(); cancelAnimationFrame(raf); };
  }, [target]);
  return { ref, val };
}

function Counter({ num, label, icon }: { num: number; label: string; icon: string }) {
  const { ref, val } = useCountUp(num);
  return (
    <div ref={ref} className="flex flex-col items-center gap-1 px-4 py-6 text-center">
      <Ti name={icon} className="mb-2 text-2xl text-gold-ink" />
      <div className="text-4xl font-extrabold text-brand tabular-nums sm:text-5xl">+{toAr(val)}</div>
      <div className="text-sm text-muted-foreground">{label}</div>
    </div>
  );
}

export function NdLandingStats({ items }: { items: { num: number; label: string; icon: string }[] }) {
  return (
    <section className="relative z-10 mx-auto -mt-16 max-w-5xl px-5 sm:px-8">
      <div className="grid grid-cols-2 rounded-3xl border border-border bg-card shadow-[0_30px_60px_-30px_rgb(88_44_54/0.35)] sm:grid-cols-4 [&>*]:border-border sm:[&>*:not(:first-child)]:border-s">
        {items.map((s) => <Counter key={s.label} {...s} />)}
      </div>
    </section>
  );
}

/* ── Section heading ──────────────────────────────────────── */
export function NdSectionHead({ kicker, title, sub }: { kicker?: string; title: string; sub?: string }) {
  return (
    <div className="mx-auto mb-12 flex max-w-2xl flex-col items-center gap-3 text-center">
      {kicker && (
        <span className="flex items-center gap-3 text-sm font-bold text-gold-ink">
          <span className="h-px w-8 bg-gold-400" />
          {kicker}
          <span className="h-px w-8 bg-gold-400" />
        </span>
      )}
      <h2 className="text-3xl leading-snug font-extrabold text-balance sm:text-4xl">{title}</h2>
      {sub && <p className="text-base leading-8 text-muted-foreground">{sub}</p>}
    </div>
  );
}

/* ── Feature row: arch-framed image + benefits ────────────── */
export function NdFeatureRow({
  kicker,
  title,
  desc,
  points,
  image,
  imageAlt,
  badge,
  reverse,
}: {
  kicker: string;
  title: string;
  desc: string;
  points: string[];
  image: string;
  imageAlt: string;
  badge: { icon: string; text: string };
  reverse?: boolean;
}) {
  return (
    <div className={cn("grid items-center gap-10 lg:grid-cols-2 lg:gap-16", reverse && "lg:[&>*:first-child]:order-2")}>
      <div className="mx-auto w-full max-w-md px-5 sm:px-0">
      <div className="relative isolate">
        <div className="arch-mask aspect-[4/5] overflow-hidden bg-secondary">
          <img src={image} alt={imageAlt} loading="lazy" className="size-full object-cover" />
        </div>
        <div aria-hidden className="arch-mask absolute inset-0 -z-10 -translate-x-4 translate-y-4 border border-gold-400/60 bg-secondary" />
        <span className="absolute bottom-6 -start-4 inline-flex items-center gap-2 rounded-2xl bg-deep px-4 py-3 dark:border dark:border-gold-400/30 text-sm font-bold text-gold-100 shadow-lg sm:-start-6">
          <Ti name={badge.icon} className="text-lg text-gold-400" />
          {badge.text}
        </span>
      </div>
      </div>
      <div className="flex flex-col gap-4">
        <span className="text-sm font-bold text-gold-ink">{kicker}</span>
        <h3 className="text-3xl leading-snug font-extrabold sm:text-4xl">{title}</h3>
        <p className="max-w-[60ch] text-base leading-8 text-muted-foreground">{desc}</p>
        <ul className="mt-2 grid grid-cols-1 gap-3 sm:grid-cols-2">
          {points.map((p) => (
            <li key={p} className="flex items-start gap-2.5 text-[15px]">
              <span className="mt-1 grid size-5 shrink-0 place-items-center rounded-full bg-brand-soft text-brand">
                <Ti name="ti-check" className="text-xs" />
              </span>
              {p}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

/* ── Portal cards with feature lists ──────────────────────── */
export function NdPortalFeatures({ items, onOpen }: { items: { icon: string; title: string; features: string[] }[]; onOpen: () => void }) {
  return (
    <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
      {items.map((p, i) => {
        const hero = i === 0;
        return (
          <button
            key={p.title}
            type="button"
            onClick={onOpen}
            className={cn(
              "arch-top group flex flex-col rounded-b-3xl border px-6 pt-12 pb-6 text-start transition-[transform,border-color,box-shadow] duration-500 ease-brand hover:-translate-y-1.5",
              hero
                ? "border-transparent bg-deep text-gold-50 shadow-[0_30px_60px_-30px_rgb(88_44_54/0.6)] dark:border-gold-400/40"
                : "border-border bg-card hover:border-gold-400 hover:shadow-[0_30px_60px_-30px_rgb(88_44_54/0.35)]",
            )}
          >
            <span className={cn("mx-auto grid size-16 place-items-center rounded-full text-[28px]", hero ? "bg-gold-400/15 text-gold-300" : "bg-brand-soft text-brand")}>
              <Ti name={p.icon} />
            </span>
            <h3 className={cn("mt-5 text-center text-lg font-extrabold", hero && "text-gold-50")}>{p.title}</h3>
            <ul className="mt-5 flex flex-1 flex-col gap-2.5 text-sm">
              {p.features.map((f) => (
                <li key={f} className={cn("flex items-center gap-2", hero ? "text-gold-50/80" : "text-muted-foreground")}>
                  <Ti name="ti-check" className={hero ? "text-gold-400" : "text-gold-ink"} />
                  {f}
                </li>
              ))}
            </ul>
            <span className={cn("mt-6 inline-flex items-center gap-2 border-t pt-4 text-sm font-bold", hero ? "border-gold-400/20 text-gold-300" : "border-border text-brand")}>
              دخول {p.title}
              <Ti name="ti-arrow-left" className="transition-transform group-hover:-translate-x-1" />
            </span>
          </button>
        );
      })}
    </div>
  );
}

/* ── Memorisation tracks ──────────────────────────────────── */
export function NdTracks({ items }: { items: { name: string; desc: string; icon: string; juz: number }[] }) {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {items.map((m) => (
        <div key={m.name} className="relative overflow-hidden rounded-3xl border border-border bg-card p-6">
          <div className="flex items-center justify-between">
            <span className="grid size-12 place-items-center rounded-2xl bg-secondary text-2xl text-gold-ink"><Ti name={m.icon} /></span>
            <span className="text-4xl font-extrabold text-brand/15 tabular-nums">{toAr(m.juz)}</span>
          </div>
          <h3 className="mt-5 text-lg font-extrabold text-brand">{m.name}</h3>
          <p className="mt-1 text-sm leading-7 text-muted-foreground">{m.desc}</p>
          <div className="mt-5 flex gap-[3px]" aria-label={`${toAr(m.juz)} من ٣٠ جزءاً`}>
            {Array.from({ length: 30 }, (_, i) => (
              <span key={i} className={cn("h-1.5 flex-1 rounded-full", i < m.juz ? "bg-gold-400" : "bg-surface-2")} />
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

/* ── How it works (a real sequence, so it is numbered) ────── */
export function NdSteps({ items }: { items: { title: string; desc: string; icon: string }[] }) {
  return (
    <ol className="relative grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-4">
      <span aria-hidden className="absolute inset-x-[12%] top-7 hidden h-px bg-gradient-to-l from-gold-400/0 via-gold-400/70 to-gold-400/0 lg:block" />
      {items.map((h, i) => (
        <li key={h.title} className="relative flex flex-col items-center text-center">
          <span className="relative grid size-14 place-items-center rounded-full border-2 border-gold-400 bg-background text-xl font-extrabold text-brand tabular-nums">
            {toAr(i + 1)}
          </span>
          <Ti name={h.icon} className="mt-5 text-2xl text-gold-ink" />
          <h3 className="mt-2 text-base font-extrabold">{h.title}</h3>
          <p className="mt-1 max-w-[30ch] text-sm leading-7 text-muted-foreground">{h.desc}</p>
        </li>
      ))}
    </ol>
  );
}

/* ── Testimonials ─────────────────────────────────────────── */
export function NdTestimonials({ items }: { items: { name: string; role: string; quote: string }[] }) {
  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
      {items.map((t, i) => (
        <figure key={t.name} className={cn("flex flex-col rounded-3xl border p-7", i === 1 ? "border-gold-400/60 bg-secondary" : "border-border bg-card")}>
          <span aria-hidden className="font-quran text-6xl leading-none text-gold-400">”</span>
          <blockquote className="mt-2 flex-1 text-[15px] leading-8">{t.quote}</blockquote>
          <figcaption className="mt-6 flex items-center gap-3 border-t border-border pt-5">
            <span className="grid size-11 place-items-center rounded-full bg-deep text-sm font-extrabold text-gold-200">{t.name.split(" ").slice(0, 2).map((w) => w[0]).join("")}</span>
            <span>
              <b className="block text-sm font-extrabold">{t.name}</b>
              <span className="text-xs text-muted-foreground">{t.role}</span>
            </span>
          </figcaption>
        </figure>
      ))}
    </div>
  );
}

/* ── Closing call to action ───────────────────────────────── */
export function NdCtaBanner({ onLogin }: { onLogin: () => void }) {
  return (
    <section className="relative isolate overflow-hidden rounded-[2rem] bg-deep px-6 py-16 text-center text-gold-50 sm:px-12 dark:border dark:border-gold-400/25">
      <div aria-hidden className="absolute inset-0 -z-10 bg-[url(/brand/pattern-horizontal.svg)] bg-[length:140px] opacity-[0.07]" />
      <img src="/brand/symbol-gold.png" alt="" aria-hidden className="absolute -bottom-16 -left-10 -z-10 h-72 w-auto opacity-10" />
      <p className="font-quran text-2xl text-gold-300">﴿ وَلَقَدْ يَسَّرْنَا الْقُرْآنَ لِلذِّكْرِ فَهَلْ مِن مُّدَّكِرٍ ﴾</p>
      <h2 className="mt-5 text-3xl font-extrabold sm:text-4xl">ابدأ متابعة حلقتك اليوم</h2>
      <p className="mx-auto mt-3 max-w-lg text-base leading-8 text-gold-50/75">سجّل دخولك لتتابع الحفظ والحضور والتقارير من مكان واحد.</p>
      <NdButton variant="gold" size="lg" icon="ti-login-2" className="mt-8" onClick={onLogin}>تسجيل الدخول</NdButton>
    </section>
  );
}

/* ── Footer ───────────────────────────────────────────────── */
export function NdLandingFooter() {
  return (
    <footer className="border-t border-border">
      <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-5 py-8 text-center sm:flex-row sm:px-8 sm:text-start">
        <NdLogo height={40} className="dark:hidden" />
        <NdLogo height={40} tone="gold" className="hidden dark:block" />
        <div className="text-sm text-muted-foreground">
          <p className="font-bold text-foreground">جمعية تحفيظ القرآن الكريم بالعماير</p>
          <p>تحت إشراف المركز الوطني لتنمية القطاع غير الربحي برقم (٣٤٥٦)</p>
        </div>
      </div>
    </footer>
  );
}

export function NdLandingSection({ id, children, tint }: { id?: string; children: ReactNode; tint?: boolean }) {
  return (
    <section id={id} className={cn("scroll-mt-20 py-20 sm:py-28", tint && "bg-surface-2")}>
      <div className="mx-auto max-w-6xl px-5 sm:px-8">{children}</div>
    </section>
  );
}

/* ── Mobile app promo with a phone built in CSS (no screenshot needed) ── */
export function NdAppPromo({ points }: { points: { icon: string; text: string }[] }) {
  return (
    <div className="grid grid-cols-1 items-center gap-12 overflow-hidden rounded-[2rem] border border-border bg-card p-6 sm:p-10 lg:grid-cols-[1.1fr_1fr] lg:p-14">
      <div className="flex flex-col gap-5">
        <span className="text-sm font-bold text-gold-ink">تطبيق الجوال</span>
        <h3 className="text-3xl leading-snug font-extrabold sm:text-4xl">الحلقة في جيبك</h3>
        <p className="max-w-[52ch] text-base leading-8 text-muted-foreground">تطبيق المنصة على الجوال لولي الأمر والمعلم والطالب: إشعار فوري بالحضور والتقييم، وتسجيل التسميع بالصوت.</p>
        <ul className="flex flex-col gap-3">
          {points.map((p) => (
            <li key={p.text} className="flex items-center gap-3 text-[15px]">
              <span className="grid size-9 place-items-center rounded-xl bg-brand-soft text-lg text-brand"><Ti name={p.icon} /></span>
              {p.text}
            </li>
          ))}
        </ul>
        <div className="mt-2 flex flex-wrap gap-3">
          <a href="#" className="inline-flex h-12 items-center gap-2.5 rounded-xl bg-foreground px-5 text-background transition-opacity hover:opacity-90">
            <Ti name="ti-brand-apple" className="text-2xl" />
            <span className="text-start leading-tight"><span className="block text-[10px] opacity-75">حمّل من</span><b className="text-sm">App Store</b></span>
          </a>
          <a href="#" className="inline-flex h-12 items-center gap-2.5 rounded-xl bg-foreground px-5 text-background transition-opacity hover:opacity-90">
            <Ti name="ti-brand-google-play" className="text-2xl" />
            <span className="text-start leading-tight"><span className="block text-[10px] opacity-75">احصل عليه من</span><b className="text-sm">Google Play</b></span>
          </a>
        </div>
      </div>
      {/* phone */}
      <div className="relative mx-auto">
        <div aria-hidden className="arch-top absolute -inset-x-10 top-8 -bottom-20 rounded-b-none bg-secondary" style={{ borderStartStartRadius: "50% 180px", borderStartEndRadius: "50% 180px" }} />
        <div className="relative w-[250px] rounded-[2.5rem] border-[10px] border-burgundy-950 bg-background shadow-2xl dark:border-[#4d2a33]">
          <div className="mx-auto mt-2 h-5 w-24 rounded-full bg-burgundy-950 dark:bg-[#4d2a33]" />
          <div className="flex flex-col gap-3 p-4">
            <div className="flex items-center justify-between">
              <span className="text-[11px] text-muted-foreground">مساء الخير</span>
              <Ti name="ti-bell" className="text-muted-foreground" />
            </div>
            <b className="text-sm">عبدالله الحميداني</b>
            <div className="rounded-2xl bg-deep p-3 text-gold-50">
              <span className="text-[10px] text-gold-300">المحفوظ</span>
              <p className="text-2xl font-extrabold tabular-nums">٢٢ <span className="text-xs font-bold text-gold-300">جزءاً</span></p>
              <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/15"><div className="mr-0 ml-auto h-full w-[73%] rounded-full bg-gold-400" /></div>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div className="rounded-xl bg-surface-2 p-2.5"><span className="text-[10px] text-muted-foreground">الحضور</span><p className="text-base font-extrabold">٩٨٪</p></div>
              <div className="rounded-xl bg-surface-2 p-2.5"><span className="text-[10px] text-muted-foreground">النقاط</span><p className="text-base font-extrabold text-gold-ink">١٢٤٠</p></div>
            </div>
            <div className="rounded-xl border border-border p-2.5">
              <span className="text-[10px] text-muted-foreground">واجب اليوم</span>
              <p className="text-xs font-bold">سورة الملك ١–١٥</p>
            </div>
            <div className="mt-1 flex justify-around border-t border-border pt-2.5 text-lg text-muted-foreground">
              <Ti name="ti-home" className="text-brand" /><Ti name="ti-book" /><Ti name="ti-calendar" /><Ti name="ti-user" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ── Announcements / news cards ───────────────────────────── */
export function NdNewsCards({ items }: { items: { title: string; date: string; tag: string; image: string; excerpt: string }[] }) {
  const [first, ...rest] = items;
  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-[1.3fr_1fr]">
      <a href="#" className="group relative isolate flex min-h-80 flex-col justify-end overflow-hidden rounded-3xl p-6 text-gold-50">
        <img src={first.image} alt="" loading="lazy" className="absolute inset-0 -z-20 size-full object-cover transition-transform duration-700 ease-brand group-hover:scale-105" />
        <span aria-hidden className="absolute inset-0 -z-10 bg-gradient-to-t from-burgundy-950/90 via-burgundy-950/45 to-transparent" />
        <span className="mb-3 w-fit rounded-full bg-gold-400 px-3 py-0.5 text-xs font-bold text-burgundy-950">{first.tag}</span>
        <h3 className="text-2xl leading-snug font-extrabold">{first.title}</h3>
        <p className="mt-2 max-w-[56ch] text-sm leading-7 text-white/80">{first.excerpt}</p>
        <time className="mt-3 text-xs text-white/60">{first.date}</time>
      </a>
      <div className="flex flex-col gap-4">
        {rest.map((n) => (
          <a key={n.title} href="#" className="group flex gap-4 rounded-2xl border border-border bg-card p-3 transition-colors hover:border-gold-400">
            <img src={n.image} alt="" loading="lazy" className="size-24 shrink-0 rounded-xl object-cover" />
            <div className="flex min-w-0 flex-col justify-center gap-1">
              <span className="text-xs font-bold text-gold-ink">{n.tag}</span>
              <h3 className="text-[15px] leading-7 font-bold group-hover:text-brand">{n.title}</h3>
              <time className="text-xs text-muted-foreground">{n.date}</time>
            </div>
          </a>
        ))}
      </div>
    </div>
  );
}
