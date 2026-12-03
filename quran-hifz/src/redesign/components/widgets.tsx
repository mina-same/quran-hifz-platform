import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { toAr } from "@/lib/format";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Breadcrumb, BreadcrumbItem, BreadcrumbLink, BreadcrumbList, BreadcrumbPage, BreadcrumbSeparator } from "@/components/ui/breadcrumb";
import { NdAvatar, NdBadge, NdButton, NdProgress, Ti, type NdTone } from "./primitives";

/* ── Activity timeline (replaces parent/ParentTimeline) ───── */
export type NdTimelineItem = { id: string; icon: string; tone?: NdTone; title: ReactNode; meta: string; body?: ReactNode };
const TL_TONE: Record<string, string> = {
  brand: "bg-brand-soft text-brand",
  gold: "bg-secondary text-gold-ink",
  success: "bg-success-soft text-success",
  warning: "bg-warning-soft text-warning",
  danger: "bg-danger-soft text-danger",
  info: "bg-info-soft text-info",
  neutral: "bg-surface-2 text-muted-foreground",
};
export function NdTimeline({ items }: { items: NdTimelineItem[] }) {
  return (
    <ol className="relative flex flex-col">
      {items.map((it, i) => (
        <li key={it.id} className="relative flex gap-4 pb-6 last:pb-0">
          {i < items.length - 1 && <span aria-hidden className="absolute top-10 right-[19px] bottom-0 w-px bg-border" />}
          <span className={cn("relative z-10 grid size-10 shrink-0 place-items-center rounded-full text-lg ring-4 ring-card", TL_TONE[it.tone ?? "brand"])}>
            <Ti name={it.icon} />
          </span>
          <div className="min-w-0 flex-1 pt-1.5">
            <div className="flex flex-wrap items-baseline justify-between gap-x-3">
              <p className="text-sm font-bold">{it.title}</p>
              <time className="text-xs text-muted-foreground">{it.meta}</time>
            </div>
            {it.body && <div className="mt-1.5 text-sm leading-7 text-muted-foreground">{it.body}</div>}
          </div>
        </li>
      ))}
    </ol>
  );
}

/* ── Student profile card ─────────────────────────────────── */
export function NdStudentCard({
  name,
  halqa,
  track,
  juz,
  attendance,
  points,
  status,
  onOpen,
}: {
  name: string;
  halqa: string;
  track: string;
  juz: number;
  attendance: number;
  points: number;
  status: { tone: NdTone; text: string };
  onOpen?: () => void;
}) {
  return (
    <article className="flex flex-col gap-4 rounded-2xl border border-border bg-card p-5 transition-[border-color,box-shadow] hover:border-gold-400 hover:shadow-[0_20px_40px_-24px_rgb(88_44_54/0.35)]">
      <div className="flex items-start gap-3">
        <NdAvatar name={name} className="size-12 [&>span]:text-base" />
        <div className="min-w-0 flex-1">
          <h3 className="truncate text-base font-extrabold">{name}</h3>
          <p className="truncate text-xs text-muted-foreground">حلقة {halqa}</p>
        </div>
        <NdBadge tone={status.tone}>{status.text}</NdBadge>
      </div>
      <div>
        <div className="mb-1.5 flex items-center justify-between text-xs">
          <span className="text-muted-foreground">{track}</span>
          <b className="tabular-nums">{toAr(juz)} / {toAr(30)} جزءاً</b>
        </div>
        <NdProgress pct={(juz / 30) * 100} variant="gold" />
      </div>
      <dl className="grid grid-cols-2 gap-2 text-center">
        <div className="rounded-xl bg-surface-2 py-2.5">
          <dt className="text-[11px] text-muted-foreground">الحضور</dt>
          <dd className="text-base font-extrabold tabular-nums">{toAr(attendance)}٪</dd>
        </div>
        <div className="rounded-xl bg-surface-2 py-2.5">
          <dt className="text-[11px] text-muted-foreground">النقاط</dt>
          <dd className="text-base font-extrabold text-gold-ink tabular-nums">{toAr(points)}</dd>
        </div>
      </dl>
      {onOpen && <NdButton variant="outline" size="sm" icon="ti-user" onClick={onOpen} className="w-full">ملف الطالب</NdButton>}
    </article>
  );
}

/* ── Notifications list ───────────────────────────────────── */
export type NdNotification = { id: string; icon: string; tone?: NdTone; title: string; time: string; unread?: boolean };
export function NdNotifications({ items, onReadAll }: { items: NdNotification[]; onReadAll?: () => void }) {
  const unread = items.filter((n) => n.unread).length;
  return (
    <div className="flex flex-col">
      <div className="flex items-center justify-between pb-3">
        <span className="text-sm text-muted-foreground">{unread ? `${toAr(unread)} غير مقروءة` : "لا جديد"}</span>
        {onReadAll && unread > 0 && <button type="button" onClick={onReadAll} className="text-xs font-bold text-brand hover:underline">تعليم الكل كمقروء</button>}
      </div>
      <ul className="flex flex-col gap-1">
        {items.map((n) => (
          <li key={n.id} className={cn("flex items-start gap-3 rounded-xl p-3 transition-colors hover:bg-surface-2", n.unread && "bg-secondary/60")}>
            <span className={cn("grid size-9 shrink-0 place-items-center rounded-xl text-base", TL_TONE[n.tone ?? "brand"])}><Ti name={n.icon} /></span>
            <div className="min-w-0 flex-1">
              <p className={cn("text-sm leading-6", n.unread ? "font-bold" : "text-muted-foreground")}>{n.title}</p>
              <time className="text-xs text-muted-foreground">{n.time}</time>
            </div>
            {n.unread && <span className="mt-2 size-2 shrink-0 rounded-full bg-gold-400" aria-label="غير مقروءة" />}
          </li>
        ))}
      </ul>
    </div>
  );
}

/* ── Week schedule (replaces student/StudentSchedule grid) ── */
export type NdSession = { day: string; time: string; title: string; place: string; kind: "hifz" | "review" | "test" };
const KIND = {
  hifz: { cls: "border-s-series-1 bg-brand-soft", label: "حفظ" },
  review: { cls: "border-s-series-2 bg-secondary", label: "مراجعة" },
  test: { cls: "border-s-series-3 bg-info-soft", label: "اختبار" },
};
export function NdWeekSchedule({ sessions, days = ["الأحد", "الاثنين", "الثلاثاء", "الأربعاء", "الخميس"], today }: { sessions: NdSession[]; days?: string[]; today?: string }) {
  return (
    <div className="-mx-1 overflow-x-auto px-1 pb-1">
      <div className="grid min-w-[640px] gap-2" style={{ gridTemplateColumns: `repeat(${days.length}, minmax(0, 1fr))` }}>
        {days.map((d) => (
          <div key={d} className={cn("flex flex-col gap-2 rounded-2xl p-2", d === today ? "bg-secondary ring-1 ring-gold-400/60" : "bg-surface-2")}>
            <div className="flex items-center justify-between px-1.5 pt-1 text-xs font-bold">
              {d}
              {d === today && <span className="rounded-full bg-primary px-2 py-0.5 text-[10px] text-primary-foreground">اليوم</span>}
            </div>
            {sessions.filter((s) => s.day === d).map((s, i) => (
              <div key={i} className={cn("rounded-xl border-s-[3px] p-2.5", KIND[s.kind].cls)}>
                <p className="text-[11px] text-muted-foreground tabular-nums">{s.time}</p>
                <p className="text-[13px] leading-6 font-bold">{s.title}</p>
                <p className="flex items-center gap-1 text-[11px] text-muted-foreground"><Ti name="ti-map-pin" />{s.place}</p>
              </div>
            ))}
            {sessions.every((s) => s.day !== d) && <p className="px-1.5 pb-2 text-[11px] text-muted-foreground">لا حلقات</p>}
          </div>
        ))}
      </div>
      <div className="mt-3 flex flex-wrap gap-4 text-xs text-muted-foreground">
        {Object.entries(KIND).map(([k, v]) => (
          <span key={k} className="flex items-center gap-1.5"><span className={cn("h-3 w-1 rounded-full", k === "hifz" ? "bg-series-1" : k === "review" ? "bg-series-2" : "bg-series-3")} />{v.label}</span>
        ))}
      </div>
    </div>
  );
}

/* ── Reward store item (replaces student/StudentStore card) ── */
/** A reward the student saves points toward. Without `onRedeem` it shows
 *  status only (no redeem backend): «متاح» or how many points are missing. */
export function NdRewardCard({ title, cost, balance, icon, stock, onRedeem }: { title: string; cost: number; balance: number; icon: string; stock?: number; onRedeem?: () => void }) {
  const can = balance >= cost && stock !== 0;
  const pct = Math.min(100, (balance / cost) * 100);
  const fmt = (n: number) => toAr(Number.isInteger(n) ? n : Number(n.toFixed(2))).replace(".", "٫");
  return (
    <article className={cn("flex flex-col overflow-hidden rounded-2xl border bg-card transition-shadow hover:shadow-[0_12px_30px_-18px_rgb(46_20_25/0.45)]", can ? "border-gold-400/70" : "border-border")}>
      <div className={cn("relative grid h-28 place-items-center", can ? "bg-gradient-to-br from-gold-100 to-gold-300" : "bg-secondary")}>
        <span className={cn("grid size-16 place-items-center rounded-2xl text-3xl", can ? "bg-card text-gold-ink shadow-[0_8px_20px_-10px_rgb(220_182_106/0.9)]" : "bg-card/70 text-gold-ink/70")}>
          <Ti name={icon} />
        </span>
        {can && <span className="absolute top-2.5 right-2.5"><NdBadge tone="success" dot={false}>متاح لك</NdBadge></span>}
        {stock !== undefined && <span className="absolute top-2.5 left-2.5"><NdBadge tone={stock === 0 ? "neutral" : "success"} dot={false}>{stock === 0 ? "نفدت" : `متبقٍ ${toAr(stock)}`}</NdBadge></span>}
      </div>
      <div className="flex flex-1 flex-col gap-3 p-4">
        <h3 className="text-sm font-extrabold">{title}</h3>
        <p className="flex items-center gap-1 text-lg font-extrabold text-gold-ink tabular-nums"><Ti name="ti-star-filled" className="text-base" />{toAr(cost)} <span className="text-xs font-bold text-muted-foreground">نقطة</span></p>
        <div className="mt-auto flex flex-col gap-1.5">
          <NdProgress pct={pct} variant="gold" className="h-1.5" />
          <span className={cn("text-xs font-bold tabular-nums", can ? "text-success" : "text-muted-foreground")}>
            {stock === 0 ? "غير متوفر حالياً" : can ? "رصيدك يكفي — اطلبها من أستاذك" : `ينقصك ${fmt(cost - balance)} نقطة`}
          </span>
        </div>
        {onRedeem && (
          <NdButton size="sm" variant={can ? "primary" : "outline"} disabled={!can} onClick={onRedeem} className="w-full">
            {stock === 0 ? "غير متوفر" : can ? "استبدال" : "ادّخر نقاطك"}
          </NdButton>
        )}
      </div>
    </article>
  );
}

/* ── Plan steps (a real sequence: setup flow) ─────────────── */
export function NdProgressSteps({ steps, current }: { steps: string[]; current: number }) {
  return (
    <ol className="flex items-center gap-2" aria-label="مراحل الإعداد">
      {steps.map((s, i) => {
        const state = i < current ? "done" : i === current ? "now" : "next";
        return (
          <li key={s} className="flex flex-1 items-center gap-2" aria-current={state === "now" ? "step" : undefined}>
            <span
              className={cn(
                "grid size-8 shrink-0 place-items-center rounded-full text-sm font-extrabold tabular-nums",
                state === "done" && "bg-primary text-primary-foreground",
                state === "now" && "border-2 border-gold-400 bg-secondary text-gold-ink",
                state === "next" && "bg-surface-2 text-muted-foreground",
              )}
            >
              {state === "done" ? <Ti name="ti-check" /> : toAr(i + 1)}
            </span>
            <span className={cn("hidden text-[13px] whitespace-nowrap md:inline", state === "next" ? "text-muted-foreground" : "font-bold")}>{s}</span>
            {i < steps.length - 1 && <span className={cn("h-px flex-1", i < current ? "bg-primary" : "bg-border")} />}
          </li>
        );
      })}
    </ol>
  );
}

/* ── FAQ — shadcn Accordion ───────────────────────────────── */
export function NdFaq({ items }: { items: { q: string; a: ReactNode }[] }) {
  return (
    <Accordion type="single" collapsible dir="rtl" className="flex flex-col gap-3">
      {items.map((it, i) => (
        <AccordionItem key={i} value={`q${i}`} className="rounded-2xl border border-border bg-card px-5 data-[state=open]:border-gold-400/60">
          <AccordionTrigger className="gap-4 py-4 text-start text-[15px] font-bold hover:no-underline">{it.q}</AccordionTrigger>
          <AccordionContent className="pb-5 text-sm leading-8 text-muted-foreground">{it.a}</AccordionContent>
        </AccordionItem>
      ))}
    </Accordion>
  );
}

/* ── Breadcrumb — shadcn Breadcrumb ───────────────────────── */
export function NdBreadcrumb({ items }: { items: { label: string; href?: string }[] }) {
  return (
    <Breadcrumb>
      <BreadcrumbList className="text-[13px]">
        {items.map((it, i) => (
          <span key={it.label} className="contents">
            <BreadcrumbItem>
              {it.href ? <BreadcrumbLink href={it.href}>{it.label}</BreadcrumbLink> : <BreadcrumbPage className="font-bold">{it.label}</BreadcrumbPage>}
            </BreadcrumbItem>
            {i < items.length - 1 && <BreadcrumbSeparator className="[&>svg]:rotate-180" />}
          </span>
        ))}
      </BreadcrumbList>
    </Breadcrumb>
  );
}

/* ── Halqa card — one look for every "pick / open a halqa" grid ──
 * (teacher «مساراتي», «الحضور والتقييم», group homework). */

/** «الإتقان ب - دار خديجة» + masjid «دار خديجة» → name «الإتقان ب», place «دار خديجة». */
export function splitHalqaTitle(title: string, place?: string): { name: string; place?: string } {
  if (!place) return { name: title };
  const i = title.lastIndexOf(" - ");
  if (i > 0 && title.slice(i + 3).trim() === place.trim()) return { name: title.slice(0, i).trim(), place };
  return { name: title, place };
}

/** Arabic counted noun: ١ طالب واحد، ٢ طالبان، ٣–١٠ طلاب، ١١+ طالباً. */
function studentsWord(n: number): string {
  if (n === 1) return "طالب واحد";
  if (n === 2) return "طالبان";
  if (n >= 3 && n <= 10) return `${toAr(n)} طلاب`;
  return `${toAr(n)} طالباً`;
}

export type NdHalqaFact = { icon: string; label: string; value: ReactNode };

export function NdHalqaCard({
  title,
  place,
  badges,
  facts = [],
  students,
  maxStudents,
  children,
  actionLabel,
  actionIcon = "ti-arrow-left",
  onOpen,
}: {
  title: string;
  /** Masjid / دار name (or «أونلاين»); dropped from the title when it repeats it. */
  place?: string;
  badges?: ReactNode;
  facts?: NdHalqaFact[];
  students?: number;
  /** With a max the students line becomes a capacity bar. */
  maxStudents?: number;
  /** Extra block under the facts (e.g. today's portion). */
  children?: ReactNode;
  /** Shows a full-width primary button; without it the whole card is the target. */
  actionLabel?: string;
  actionIcon?: string;
  onOpen: () => void;
}) {
  const { name, place: where } = splitHalqaTitle(title, place);
  const fill = maxStudents ? Math.min(100, Math.round(((students ?? 0) / maxStudents) * 100)) : 0;
  return (
    <article
      role="button"
      tabIndex={0}
      onClick={onOpen}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onOpen();
        }
      }}
      className="group flex min-w-0 cursor-pointer flex-col rounded-2xl border border-border bg-card p-5 transition-[border-color,box-shadow] duration-200 ease-brand hover:border-gold-400 hover:shadow-[0_10px_28px_-16px_rgb(90_30_45/0.35)] focus-visible:border-gold-400 focus-visible:outline-none"
    >
      <header className="flex items-start gap-3.5">
        <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-brand-soft text-brand">
          <Ti name="ti-building-mosque" className="text-lg" />
        </span>
        <div className="min-w-0 flex-1">
          <h3 className="text-base leading-6 font-extrabold break-words text-foreground">{name}</h3>
          {where && (
            <p className="mt-0.5 flex items-center gap-1 text-[13px] text-muted-foreground">
              <Ti name="ti-map-pin" className="shrink-0 text-gold-ink" />
              <span className="min-w-0 break-words">{where}</span>
            </p>
          )}
          {badges && <div className="mt-2 flex flex-wrap gap-1.5">{badges}</div>}
        </div>
        {!actionLabel && (
          <Ti name="ti-chevron-left" className="mt-1 shrink-0 text-lg text-muted-foreground transition-colors group-hover:text-gold-ink" />
        )}
      </header>

      {facts.length > 0 && (
        <div className="mt-4 flex flex-wrap gap-2">
          {facts.map((f) => (
            <span key={f.label} className="inline-flex max-w-full items-center gap-1.5 rounded-full bg-surface-2 px-3 py-1.5 text-xs">
              <Ti name={f.icon} className="shrink-0 text-gold-ink" />
              <span className="text-muted-foreground">{f.label}</span>
              <b className="min-w-0 font-bold text-foreground">{f.value}</b>
            </span>
          ))}
        </div>
      )}

      {students !== undefined && (
        <div className="mt-4">
          <div className="mb-1.5 flex items-center justify-between gap-2 text-xs">
            <span className="inline-flex items-center gap-1 text-muted-foreground">
              <Ti name="ti-users" /> الطلاب
            </span>
            <b className="text-foreground tabular-nums">
              {maxStudents ? `${toAr(students)} / ${toAr(maxStudents)}` : studentsWord(students)}
            </b>
          </div>
          {maxStudents ? <NdProgress pct={fill} variant={fill >= 90 ? "danger" : "brand"} /> : null}
        </div>
      )}

      {children && <div className="mt-4">{children}</div>}

      {actionLabel && (
        <div className="mt-auto pt-5">
          <NdButton
            icon={actionIcon}
            className="w-full"
            onClick={(e) => {
              e.stopPropagation();
              onOpen();
            }}
          >
            {actionLabel}
          </NdButton>
        </div>
      )}
    </article>
  );
}
