import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { NdAvatar, NdLogo, Ti } from "./primitives";

/* ── Modal — shadcn Dialog (replaces common/Modal.tsx — same props) ── */
export function NdModal({
  open,
  onClose,
  title,
  description,
  children,
  maxWidth = 480,
  footer,
}: {
  open: boolean;
  onClose: () => void;
  title?: ReactNode;
  description?: ReactNode;
  children: ReactNode;
  maxWidth?: number;
  footer?: ReactNode;
}) {
  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent
        dir="rtl"
        style={{ maxWidth }}
        className="gap-0 overflow-hidden rounded-3xl border-0 border-t-4 border-t-gold-400 p-0 [&>button:last-child]:right-auto [&>button:last-child]:left-5 [&>button:last-child]:top-5"
      >
        <DialogHeader className="px-6 pt-6 pb-2 text-start sm:text-start">
          <DialogTitle className={title === undefined ? "sr-only" : "text-lg font-extrabold"}>{title ?? "نافذة"}</DialogTitle>
          {description && <DialogDescription>{description}</DialogDescription>}
        </DialogHeader>
        <div className="px-6 pt-2 pb-5">{children}</div>
        {footer && <DialogFooter className="gap-2 border-t border-border bg-surface-2 px-6 py-4 sm:justify-start sm:space-x-0">{footer}</DialogFooter>}
      </DialogContent>
    </Dialog>
  );
}

/* ── Sidebar (replaces components/Sidebar.tsx) ────────────────
 * Presentational. Takes the same nav shape as config/portals.ts, so wiring it
 * to usePortal() later is a prop swap. */
export type NdNavGroup = { group: string; items: { id: string; icon: string; label: string; dot?: boolean }[] };

export function NdSidebar({
  nav,
  active,
  onSelect,
  portalBadge,
  user,
  dark,
  onToggleTheme,
  onLogout,
  className,
  topSlot,
}: {
  /** extra control under the brand block (e.g. the admin scope selector) */
  topSlot?: ReactNode;
  nav: NdNavGroup[];
  active: string;
  onSelect: (id: string) => void;
  portalBadge: string;
  user: { name: string; role: string };
  dark?: boolean;
  onToggleTheme?: () => void;
  onLogout?: () => void;
  className?: string;
}) {
  return (
    <aside className={cn("relative flex flex-col bg-deeper text-gold-100 dark:border-s dark:border-border", className)}>
      <div className="border-b border-gold-400/15 px-5 pt-5 pb-4">
        <NdLogo tone="gold" height={42} />
        <span className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-gold-400/15 px-3 py-0.5 text-xs font-bold text-gold-300">
          <span className="size-1.5 rounded-full bg-gold-400" />
          {portalBadge}
        </span>
      </div>
      {topSlot && <div className="border-b border-gold-400/15 px-4 py-3">{topSlot}</div>}
      <nav className="flex-1 overflow-y-auto px-3 pt-1 pb-4 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden" aria-label="القائمة الرئيسية">
        {nav.map((g) => (
          <div key={g.group}>
            <div className="mt-4 px-3 pb-1.5 text-[11px] font-bold text-gold-300/55">{g.group}</div>
            {g.items.map((item) => {
              const on = active === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  data-tour={item.id}
                  aria-current={on ? "page" : undefined}
                  onClick={() => onSelect(item.id)}
                  className={cn(
                    "relative flex h-11 items-center gap-3 px-4 text-start text-sm transition-colors",
                    on
                      ? "nd-nav-tab my-1 -me-3 w-[calc(100%+0.75rem)] rounded-s-full bg-background font-extrabold text-brand"
                      : "w-full rounded-full text-gold-50/75 hover:bg-gold-400/10 hover:text-gold-50",
                  )}
                >
                  <Ti name={item.icon} className={cn("text-[19px]", on ? "text-gold-ink" : "text-gold-400/70")} />
                  <span>{item.label}</span>
                  {item.dot && <span className="ms-auto size-[7px] rounded-full bg-gold-400 ring-3 ring-gold-400/20" aria-label="جديد" />}
                </button>
              );
            })}
          </div>
        ))}
      </nav>
      <div className="flex items-center gap-2.5 border-t border-gold-400/15 px-4 py-3.5">
        <NdAvatar name={user.name} className="border-gold-400/40 [&>span]:bg-gold-400/15 [&>span]:text-gold-200" />
        <div className="min-w-0 flex-1">
          <b className="block truncate text-[13px] text-gold-50">{user.name}</b>
          <span className="block truncate text-xs text-gold-300/60">{user.role}</span>
        </div>
        {onToggleTheme && (
          <button type="button" onClick={onToggleTheme} aria-label={dark ? "وضع النهار" : "وضع الليل"} className="grid size-9 place-items-center rounded-lg text-lg text-gold-300 hover:bg-gold-400/10">
            <Ti name={dark ? "ti-sun" : "ti-moon"} />
          </button>
        )}
        {onLogout && (
          <button type="button" onClick={onLogout} aria-label="خروج" className="grid size-9 place-items-center rounded-lg text-lg text-gold-300 hover:bg-gold-400/10">
            <Ti name="ti-logout" />
          </button>
        )}
      </div>
    </aside>
  );
}

/* ── Topbar (replaces components/Topbar.tsx) ──────────────── */
export function NdTopbar({ title, crumb, icon, actions, leading, className }: { title: ReactNode; crumb?: ReactNode; icon?: string; actions?: ReactNode; leading?: ReactNode; className?: string }) {
  return (
    <header className={cn("flex h-16 items-center justify-between gap-4 border-b border-border bg-card/85 px-4 backdrop-blur sm:px-6", className)}>
      <div className="flex min-w-0 items-center gap-3">
        {leading}
        {icon && (
          <span className="grid size-9 place-items-center rounded-xl bg-brand-soft text-brand">
            <Ti name={icon} className="text-lg" />
          </span>
        )}
        <div>
          {crumb && <div className="text-xs text-muted-foreground">{crumb}</div>}
          <h1 className="truncate text-lg leading-tight font-extrabold">{title}</h1>
        </div>
      </div>
      <div className="flex items-center gap-2">{actions}</div>
    </header>
  );
}

export function NdAppShell({ sidebar, topbar, children }: { sidebar: ReactNode; topbar: ReactNode; children: ReactNode }) {
  return (
    <div className="grid grid-cols-1 min-h-[640px] overflow-hidden rounded-3xl border border-border bg-background md:grid-cols-[240px_minmax(0,1fr)] xl:grid-cols-[260px_minmax(0,1fr)]">
      <div className="hidden min-w-0 overflow-hidden md:flex [&>aside]:w-full [&>aside]:min-w-0 [&>aside]:flex-1">{sidebar}</div>
      <div className="flex min-w-0 flex-col overflow-hidden">
        {topbar}
        <div className="flex flex-col gap-5 p-4 sm:p-6">{children}</div>
      </div>
    </div>
  );
}

/* ── Portal screen (replaces components/PortalScreen.tsx) ─────
 * The arch-topped cards echo the logo's mihrab; this is the system's one
 * expressive moment, so everything else stays quiet. */
export type NdPortalKey = "student" | "teacher" | "admin" | "parent";
const PORTAL_CARDS: { id: NdPortalKey; icon: string; title: string; desc: string }[] = [
  { id: "student", icon: "ti-book-2", title: "بوابة الطالب", desc: "حفظك وواجباتك ومواعيد حلقتك" },
  { id: "teacher", icon: "ti-chalkboard", title: "بوابة المعلم", desc: "الحلقات والطلاب والتقييم اليومي" },
  { id: "admin", icon: "ti-layout-dashboard", title: "بوابة الإدارة", desc: "الإشراف والتقارير والإعدادات" },
  { id: "parent", icon: "ti-users", title: "بوابة ولي الأمر", desc: "تقدّم ابنك وحضوره وتسجيلاته" },
];

export function NdPortalScreen({ onSelect }: { onSelect: (k: NdPortalKey) => void }) {
  return (
    <div className="relative overflow-hidden rounded-3xl bg-[radial-gradient(80%_60%_at_50%_0%,var(--nd-deep-glow),var(--nd-deeper)_70%)] px-5 pt-14 pb-10 text-center text-gold-100">
      <div aria-hidden className="pointer-events-none absolute inset-0 bg-[url(/brand/pattern-horizontal.svg)] bg-[length:140px] opacity-[0.05]" />
      <div className="relative">
        <NdLogo tone="gold" height={76} className="mx-auto" />
        <p className="mt-6 font-quran text-2xl text-gold-300">بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ</p>
        <h2 className="mt-1.5 text-2xl font-extrabold text-gold-50 sm:text-[26px]">المنصة التعليمية لجمعية تحفيظ القرآن بالعماير</h2>
        <p className="mt-1.5 text-[15px] text-gold-50/70">اختر بوابتك للدخول</p>
        <div className="mx-auto mt-9 grid max-w-5xl grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {PORTAL_CARDS.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => onSelect(c.id)}
              className="arch-top group flex flex-col items-center gap-2.5 rounded-b-2xl border border-gold-400/25 bg-white/[0.04] px-5 pt-10 pb-7 transition-[transform,background,border-color] duration-500 ease-brand hover:-translate-y-1.5 hover:border-gold-400 hover:bg-gold-400/10"
            >
              <span className="grid size-14 place-items-center rounded-full bg-gold-400/15 text-gold-300 transition-colors group-hover:bg-gold-400 group-hover:text-burgundy-950">
                <Ti name={c.icon} className="text-[26px]" />
              </span>
              <b className="text-base font-extrabold text-gold-50">{c.title}</b>
              <span className="text-[13px] leading-6 text-gold-50/65">{c.desc}</span>
            </button>
          ))}
        </div>
        <p className="mt-10 text-xs text-gold-50/45">تحت إشراف المركز الوطني لتنمية القطاع غير الربحي برقم (٣٤٥٦)</p>
      </div>
    </div>
  );
}
