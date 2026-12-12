import type { ComponentProps, CSSProperties, ReactNode } from "react";
import { NdDoodle, doodleFor } from "./doodles";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Skeleton } from "@/components/ui/skeleton";

/** Tabler icon (the app's existing icon font), so old `icon: "ti-…"` props carry over unchanged. */
export function Ti({ name, className }: { name: string; className?: string }) {
  return <i className={cn("ti leading-none", name, className)} aria-hidden />;
}

/* ── Logo ─────────────────────────────────────────────────────
 * Official artwork only (copied 1:1 from the main site's /public/brand).
 * Brand rule: never recolour, stretch, rotate or add effects, so only
 * height is configurable. Gold is for burgundy backgrounds. */
export function NdLogo({
  variant = "horizontal",
  tone = "color",
  height = 48,
  className,
}: {
  variant?: "horizontal" | "stacked" | "symbol";
  tone?: "color" | "gold";
  height?: number;
  className?: string;
}) {
  const src =
    variant === "symbol"
      ? `/brand/symbol-${tone}.png`
      : variant === "stacked"
        ? "/brand/logo-stacked-color.png"
        : `/brand/logo-horizontal-${tone}.png`;
  return (
    <img
      src={src}
      alt={variant === "symbol" ? "" : "جمعية تحفيظ القرآن بالعماير"}
      draggable={false}
      className={cn("block w-auto max-w-none select-none", className)}
      style={{ height }}
    />
  );
}

/** Loading state: the brand symbol rising into view from its base, on a loop
 * (the main site's ArchReveal motion; artwork never altered). Without `tone`
 * it shows the colour symbol in light mode and the gold one in dark mode.
 * Replaces «جارٍ التحميل» text. */
export function NdLoader({ size = 40, tone, className }: { size?: number; tone?: "color" | "gold"; className?: string }) {
  const anim = "animate-arch-rise motion-reduce:animate-pulse";
  return (
    <div role="status" aria-label="جارٍ التحميل" className={cn("flex justify-center py-4", className)}>
      {tone ? (
        <NdLogo variant="symbol" tone={tone} height={size} className={anim} />
      ) : (
        <>
          <NdLogo variant="symbol" tone="color" height={size} className={cn(anim, "dark:hidden")} />
          <NdLogo variant="symbol" tone="gold" height={size} className={cn(anim, "hidden dark:block")} />
        </>
      )}
    </div>
  );
}

/* ── Button — shadcn Button + brand variants ───────────────────
 * replaces .topbar-btn / .btn-primary / .btn-ghost */
const BTN: Record<string, string> = {
  primary: "",
  gold: "bg-gold-400 text-burgundy-950 hover:bg-gold-300 shadow-none",
  outline: "border-input bg-transparent text-brand hover:bg-secondary hover:border-gold-400",
  ghost: "text-muted-foreground hover:bg-surface-2 hover:text-foreground",
  danger: "bg-danger-soft text-danger shadow-none hover:bg-danger hover:text-white",
};
export function NdButton({
  variant = "primary",
  size = "md",
  icon,
  iconOnly,
  className,
  children,
  ...rest
}: Omit<ComponentProps<typeof Button>, "variant" | "size"> & {
  variant?: keyof typeof BTN;
  size?: "sm" | "md" | "lg";
  icon?: string;
  iconOnly?: boolean;
}) {
  return (
    <Button
      type="button"
      variant={variant === "outline" ? "outline" : variant === "ghost" ? "ghost" : "default"}
      size={iconOnly ? "icon" : size === "sm" ? "sm" : size === "lg" ? "lg" : "default"}
      className={cn(
        "rounded-xl font-bold transition-[background,color,border-color,transform] duration-200 ease-brand active:translate-y-px",
        size === "md" && !iconOnly && "h-10 px-5",
        size === "lg" && "h-12 px-7 text-[15px]",
        size === "sm" && "rounded-lg",
        iconOnly && size === "sm" && "size-8",
        iconOnly && size !== "sm" && "size-10",
        BTN[variant],
        className,
      )}
      {...rest}
    >
      {icon && <Ti name={icon} className="text-lg" />}
      {children}
    </Button>
  );
}

/* ── Badge — shadcn Badge + status tones (replaces common/Badge.tsx) ── */
export type NdTone = "brand" | "gold" | "success" | "warning" | "danger" | "info" | "neutral";
/** Old tone names keep working, so pages can switch with no prop changes. */
const OLD_TONES: Record<string, NdTone> = { green: "success", blue: "info", red: "danger", brown: "brand", gray: "neutral" };
const TONE_CLS: Record<NdTone, string> = {
  brand: "bg-brand-soft text-brand",
  gold: "bg-secondary text-gold-ink",
  success: "bg-success-soft text-success",
  warning: "bg-warning-soft text-warning",
  danger: "bg-danger-soft text-danger",
  info: "bg-info-soft text-info",
  neutral: "bg-surface-2 text-muted-foreground",
};
export function NdBadge({ tone = "brand", dot = true, children, style }: { tone?: NdTone | "green" | "blue" | "red" | "brown" | "gray"; dot?: boolean; children?: ReactNode; style?: CSSProperties }) {
  const t = OLD_TONES[tone] ?? (tone as NdTone);
  return (
    <Badge variant="outline" style={style} className={cn("gap-1.5 rounded-full border-transparent px-2.5 py-0.5 text-xs font-bold", TONE_CLS[t])}>
      {dot && <span className="size-1.5 rounded-full bg-current opacity-80" />}
      {children}
    </Badge>
  );
}

/* ── Card — shadcn Card (replaces common/Card.tsx, same props) ── */
export function NdCard({
  title,
  icon,
  headerExtra,
  children,
  className,
  style,
}: {
  title?: ReactNode;
  icon?: string;
  headerExtra?: ReactNode;
  children: ReactNode;
  className?: string;
  style?: CSSProperties;
}) {
  return (
    <Card className={cn("gap-0 rounded-2xl border-border py-0 shadow-none", className)} style={style}>
      {title !== undefined && (
        <CardHeader className="flex flex-row items-center justify-between gap-3 space-y-0 border-b border-border px-5 py-4">
          <CardTitle className="flex items-center gap-2.5 text-base font-extrabold">
            {icon && (
              <span className="grid size-8 place-items-center rounded-lg bg-brand-soft text-brand">
                <Ti name={icon} className="text-[17px]" />
              </span>
            )}
            {title}
          </CardTitle>
          {headerExtra}
        </CardHeader>
      )}
      <CardContent className="px-5 py-5">{children}</CardContent>
    </Card>
  );
}

/* ── Bento tile (replaces common/BentoTile.tsx) ───────────── */
export function NdBentoTile({
  label,
  icon,
  span,
  tall,
  feature,
  badge,
  children,
  className,
  tour,
}: {
  label?: ReactNode;
  icon?: string;
  span?: "2" | "4";
  /** `data-tour` marker for the «ما الجديد» walk. */
  tour?: string;
  tall?: boolean;
  /** burgundy hero tile — one per grid */
  feature?: boolean;
  badge?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div
      data-tour={tour}
      className={cn(
        className,
        "relative flex flex-col gap-3 overflow-hidden rounded-2xl border p-5",
        feature ? "border-transparent bg-deep text-gold-50 dark:border-gold-400/25" : "border-border bg-card",
        span === "2" && "sm:col-span-2",
        span === "4" && "sm:col-span-2 lg:col-span-4",
        tall && "lg:row-span-2",
      )}
    >
      {feature && (
        <img src="/brand/symbol-gold.png" alt="" aria-hidden className="pointer-events-none absolute -bottom-14 -left-10 h-56 w-auto opacity-[0.12]" />
      )}
      {label !== undefined && (
        <div className={cn("relative flex items-center gap-2 text-[13px] font-bold", feature ? "text-gold-300" : "text-muted-foreground")}>
          {icon && <Ti name={icon} className={cn("text-[17px]", feature ? "text-gold-400" : "text-gold-ink")} />}
          <span>{label}</span>
          {badge && <span className="ms-auto">{badge}</span>}
        </div>
      )}
      <div className="relative flex-1">{children}</div>
    </div>
  );
}

export function NdBentoGrid({ children }: { children: ReactNode }) {
  return <div className="grid auto-rows-[minmax(150px,auto)] grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">{children}</div>;
}

/* ── Stats row (replaces common/StatsRow.tsx, same item shape) ── */
export type NdStat = {
  num: string;
  label: string;
  icon: string;
  /** old names "gold" | "blue" | "red" still accepted */
  variant?: "" | "gold" | "blue" | "red" | "info" | "danger" | "success";
  trend?: { text: string; up?: boolean };
};
const STAT_TONE: Record<string, { icon: string; bar: string }> = {
  "": { icon: "bg-brand-soft text-brand", bar: "bg-brand" },
  gold: { icon: "bg-secondary text-gold-ink", bar: "bg-gold-400" },
  blue: { icon: "bg-info-soft text-info", bar: "bg-info" },
  info: { icon: "bg-info-soft text-info", bar: "bg-info" },
  red: { icon: "bg-danger-soft text-danger", bar: "bg-danger" },
  danger: { icon: "bg-danger-soft text-danger", bar: "bg-danger" },
  success: { icon: "bg-success-soft text-success", bar: "bg-success" },
};
export function NdStatsRow({ items }: { items: NdStat[] }) {
  return (
    <div className="@container">
    <div className="grid grid-cols-2 gap-3 sm:gap-4 @3xl:grid-cols-4">
      {items.map((s, i) => {
        const t = STAT_TONE[s.variant ?? ""];
        return (
          <div key={i} className="flex min-w-0 flex-col justify-between gap-4 rounded-2xl border border-border bg-card p-4 sm:p-5">
            <div className="flex items-center gap-2.5 text-[13px] font-bold text-muted-foreground">
              <span className={cn("grid size-8 shrink-0 place-items-center rounded-lg", t.icon)}>
                <Ti name={s.icon} className="text-[17px]" />
              </span>
              <span className="min-w-0 leading-5">{s.label}</span>
            </div>
            <div className="flex flex-wrap items-end justify-between gap-x-3 gap-y-1">
              <div className="min-w-0 text-[26px] leading-tight font-extrabold tabular-nums [overflow-wrap:anywhere] sm:text-3xl">{s.num}</div>
              {s.trend && (
                <span className={cn("inline-flex items-center gap-1 pb-1 text-xs font-bold", s.trend.up ? "text-success" : "text-danger")}>
                  <Ti name={s.trend.up ? "ti-trending-up" : "ti-trending-down"} />
                  {s.trend.text}
                </span>
              )}
            </div>
          </div>
        );
      })}
    </div>
    </div>
  );
}

/* ── Info row (replaces common/HalqaRow.tsx) ──────────────── */
export function NdInfoRow({ label, value, icon, valueClassName, valueStyle }: { label: ReactNode; value: ReactNode; icon?: string; valueClassName?: string; valueStyle?: CSSProperties }) {
  return (
    <div className="flex items-center justify-between gap-4 border-b border-dashed border-input py-3 text-sm last:border-b-0">
      <span className="inline-flex items-center gap-2 text-muted-foreground">
        {icon && <Ti name={icon} className="text-base text-gold-ink" />}
        {label}
      </span>
      <span className={cn("font-bold", valueClassName)} style={valueStyle}>{value}</span>
    </div>
  );
}

/* ── Progress — shadcn Progress (replaces common/ProgressBar.tsx) ── */
const PROG: Record<string, string> = {
  brand: "bg-surface-2 [&>div]:bg-brand",
  gold: "bg-surface-2 [&>div]:bg-gold-400",
  success: "bg-surface-2 [&>div]:bg-success",
  danger: "bg-surface-2 [&>div]:bg-danger",
};
export function NdProgress({ pct, variant = "brand", className }: { pct: number; variant?: "brand" | "gold" | "success" | "danger"; className?: string }) {
  const v = Math.max(0, Math.min(100, pct));
  return <Progress value={v} className={cn("h-2 -scale-x-100 [&>div]:rounded-full [&>div]:duration-700 [&>div]:ease-brand", PROG[variant], className)} />;
}

/* ── Ayah bar (replaces common/AyahBar.tsx) ───────────────── */
export function NdAyahBar({ children = "﴿ وَلَقَدْ يَسَّرْنَا الْقُرْآنَ لِلذِّكْرِ فَهَلْ مِن مُّدَّكِرٍ ﴾" }: { children?: ReactNode }) {
  return (
    <div className="relative flex items-center gap-4 overflow-hidden rounded-2xl bg-deep px-5 py-4 dark:border dark:border-gold-400/20">
      <span className="h-px flex-1 bg-gradient-to-l from-gold-400/60 to-transparent" />
      <p className="text-center font-quran text-xl leading-loose text-gold-100 sm:text-[22px]">{children}</p>
      <span className="h-px flex-1 bg-gradient-to-r from-gold-400/60 to-transparent" />
    </div>
  );
}

/* ── Alert — shadcn Alert (replaces common/Alert.tsx) ─────── */
type AlertTone = "info" | "success" | "warning" | "danger";
const ALERT: Record<AlertTone, { icon: string; cls: string }> = {
  info: { icon: "ti-info-circle", cls: "border-info/30 bg-info-soft [&>i]:text-info [&_strong]:text-info" },
  success: { icon: "ti-circle-check", cls: "border-success/30 bg-success-soft [&>i]:text-success [&_strong]:text-success" },
  warning: { icon: "ti-alert-triangle", cls: "border-warning/30 bg-warning-soft [&>i]:text-warning [&_strong]:text-warning" },
  danger: { icon: "ti-alert-octagon", cls: "border-danger/30 bg-danger-soft [&>i]:text-danger [&_strong]:text-danger" },
};
export function NdAlert({ tone, icon, title, children, style }: { tone: AlertTone; icon?: string; title?: ReactNode; children: ReactNode; style?: CSSProperties }) {
  return (
    <Alert style={style} className={cn("flex gap-3 rounded-xl border px-4 py-3 text-foreground", ALERT[tone].cls)} role={tone === "danger" ? "alert" : "status"}>
      <Ti name={icon ?? ALERT[tone].icon} className="mt-0.5 text-xl" />
      <div>
        {title && <AlertTitle className="mb-0.5 font-bold">{title}</AlertTitle>}
        <AlertDescription className="text-sm leading-7">{children}</AlertDescription>
      </div>
    </Alert>
  );
}

/* ── Segmented tabs — shadcn Tabs (replaces common/ScopeTabs.tsx) ── */
export function NdSegmented({
  options,
  value,
  onChange,
}: {
  options: { value: string; label: string; icon?: string }[];
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <Tabs value={value} onValueChange={onChange} dir="rtl">
      <TabsList className="h-auto flex-wrap gap-1 rounded-xl border border-border bg-surface-2 p-1">
        {options.map((o) => (
          <TabsTrigger
            key={o.value}
            value={o.value}
            className="h-9 gap-1.5 rounded-lg px-4 font-bold text-muted-foreground data-[state=active]:bg-card data-[state=active]:text-brand data-[state=active]:shadow-sm"
          >
            {o.icon && <Ti name={o.icon} />}
            {o.label}
          </TabsTrigger>
        ))}
      </TabsList>
    </Tabs>
  );
}

/* ── Avatar / Empty / Skeleton ────────────────────────────── */
export function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "؟";
  if (parts.length === 1) return parts[0].slice(0, 2);
  return (parts[0][0] ?? "") + (parts[1][0] ?? "");
}

export function NdAvatar({ name, className }: { name: string; className?: string }) {
  return (
    <Avatar className={cn("size-10 border border-gold-300/80", className)}>
      <AvatarFallback className="bg-secondary text-sm font-extrabold text-gold-ink">{initials(name)}</AvatarFallback>
    </Avatar>
  );
}

/** Empty state: the icon sits in a small mihrab arch. */
export function NdEmpty({ icon = "ti-mood-empty", children, action }: { icon?: string; children: ReactNode; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center gap-4 px-4 py-10 text-center">
      <NdDoodle name={doodleFor(icon)} />
      <div className="max-w-sm text-sm leading-7 text-muted-foreground [&_b]:text-foreground">{children}</div>
      {action && <div className="mt-1">{action}</div>}
    </div>
  );
}

export function NdSkeleton({ className }: { className?: string }) {
  return <Skeleton className={cn("rounded-lg bg-surface-2", className)} />;
}
