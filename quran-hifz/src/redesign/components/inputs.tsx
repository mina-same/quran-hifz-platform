import { useRef, useState } from "react";
import type { ReactNode } from "react";
import { format } from "date-fns";
import { arSA } from "date-fns/locale";
import { cn } from "@/lib/utils";
import { toAr } from "@/lib/format";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { Calendar } from "@/components/ui/calendar";
import { InputOTP, InputOTPGroup, InputOTPSlot } from "@/components/ui/input-otp";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Slider } from "@/components/ui/slider";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuShortcut,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { NdAvatar, NdBadge, Ti } from "./primitives";
import { fieldCls } from "./forms";

/* Shared trigger look for anything that opens a popover like a select. */
const triggerCls = cn(fieldCls, "flex w-full items-center justify-between gap-2 border text-start");

/* ── Input with leading icon / trailing addon ─────────────── */
export function NdIconInput({ icon, addon, className, ...rest }: React.ComponentProps<typeof Input> & { icon?: string; addon?: ReactNode }) {
  return (
    <div className="relative">
      {icon && <Ti name={icon} className="pointer-events-none absolute top-1/2 right-3.5 -translate-y-1/2 text-lg text-muted-foreground" />}
      <Input className={cn(fieldCls, icon && "pr-10", addon && "pl-16", className)} {...rest} />
      {addon && <span className="absolute inset-y-1 left-1 grid place-items-center rounded-lg bg-surface-2 px-3 text-xs font-bold text-muted-foreground">{addon}</span>}
    </div>
  );
}

/* ── Password with show/hide ──────────────────────────────── */
export function NdPasswordInput({ className, ...rest }: React.ComponentProps<typeof Input>) {
  const [show, setShow] = useState(false);
  return (
    <div className="relative">
      <Ti name="ti-lock" className="pointer-events-none absolute top-1/2 right-3.5 -translate-y-1/2 text-lg text-muted-foreground" />
      <Input type={show ? "text" : "password"} dir="ltr" className={cn(fieldCls, "pr-10 pl-11 text-right", className)} {...rest} />
      <button
        type="button"
        onClick={() => setShow((s) => !s)}
        aria-label={show ? "إخفاء كلمة المرور" : "إظهار كلمة المرور"}
        className="absolute top-1/2 left-1.5 grid size-8 -translate-y-1/2 place-items-center rounded-lg text-lg text-muted-foreground hover:bg-surface-2 hover:text-foreground"
      >
        <Ti name={show ? "ti-eye-off" : "ti-eye"} />
      </button>
    </div>
  );
}

/* ── Saudi mobile number with fixed +966 prefix ───────────── */
export function NdPhoneInput({ value, onChange, id }: { value: string; onChange: (v: string) => void; id?: string }) {
  return (
    <div dir="ltr" className={cn(fieldCls, "flex items-center gap-0 border p-0 focus-within:border-gold-400 focus-within:ring-4 focus-within:ring-gold-400/25")}>
      <span className="flex h-full items-center gap-1.5 border-e border-input px-3 text-sm font-bold text-muted-foreground">
        <span aria-hidden>🇸🇦</span>+966
      </span>
      <input
        id={id}
        inputMode="tel"
        autoComplete="tel-national"
        placeholder="5x xxx xxxx"
        value={value}
        onChange={(e) => onChange(e.target.value.replace(/[^\d٠-٩ ]/g, "").slice(0, 11))}
        className="h-full min-w-0 flex-1 bg-transparent px-3 text-sm outline-none"
      />
    </div>
  );
}

/* ── Searchable select (Combobox): Popover + Command ──────── */
export type NdOption = { value: string; label: string; hint?: string };

export function NdCombobox({
  options,
  value,
  onChange,
  placeholder = "اختر",
  searchPlaceholder = "ابحث",
  empty = "لا توجد نتائج",
  id,
  disabled,
  className,
  "aria-label": ariaLabel,
}: {
  options: NdOption[];
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  searchPlaceholder?: string;
  empty?: string;
  id?: string;
  disabled?: boolean;
  className?: string;
  "aria-label"?: string;
}) {
  const [open, setOpen] = useState(false);
  const current = options.find((o) => o.value === value);
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button id={id} type="button" role="combobox" aria-expanded={open} aria-label={ariaLabel} disabled={disabled} className={cn(triggerCls, "disabled:cursor-not-allowed disabled:opacity-50", className)}>
          <span className={cn("truncate", !current && "text-muted-foreground")}>{current?.label ?? placeholder}</span>
          <Ti name="ti-selector" className="text-base text-muted-foreground" />
        </button>
      </PopoverTrigger>
      <PopoverContent dir="rtl" className="w-(--radix-popover-trigger-width) rounded-xl p-0 font-almarai" align="start">
        <Command>
          <CommandInput placeholder={searchPlaceholder} className="h-11" />
          <CommandList className="max-h-64">
            <CommandEmpty>{empty}</CommandEmpty>
            <CommandGroup>
              {options.map((o) => (
                <CommandItem
                  key={o.value}
                  value={o.label}
                  onSelect={() => { onChange(o.value); setOpen(false); }}
                  className="gap-2 rounded-lg py-2"
                >
                  <Ti name="ti-check" className={cn("text-base text-brand", o.value === value ? "opacity-100" : "opacity-0")} />
                  <span className="flex-1">{o.label}</span>
                  {o.hint && <span className="text-xs text-muted-foreground">{o.hint}</span>}
                </CommandItem>
              ))}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}

/* ── Multi-select with chips ──────────────────────────────── */
export function NdMultiSelect({
  options,
  value,
  onChange,
  placeholder = "اختر عنصراً أو أكثر",
  id,
}: {
  options: NdOption[];
  value: string[];
  onChange: (v: string[]) => void;
  placeholder?: string;
  id?: string;
}) {
  const [open, setOpen] = useState(false);
  const toggle = (v: string) => onChange(value.includes(v) ? value.filter((x) => x !== v) : [...value, v]);
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button id={id} type="button" role="combobox" aria-expanded={open} className={cn(triggerCls, "h-auto min-h-11 py-1.5")}>
          <span className="flex flex-1 flex-wrap gap-1.5">
            {value.length === 0 && <span className="py-1 text-muted-foreground">{placeholder}</span>}
            {value.map((v) => (
              <span key={v} className="inline-flex items-center gap-1 rounded-full bg-secondary px-2.5 py-0.5 text-xs font-bold text-gold-ink">
                {options.find((o) => o.value === v)?.label}
                <span
                  role="button"
                  tabIndex={0}
                  aria-label="إزالة"
                  onClick={(e) => { e.stopPropagation(); toggle(v); }}
                  onKeyDown={(e) => { if (e.key === "Enter") { e.stopPropagation(); toggle(v); } }}
                  className="grid size-4 place-items-center rounded-full hover:bg-gold-400/30"
                >
                  <Ti name="ti-x" className="text-[11px]" />
                </span>
              </span>
            ))}
          </span>
          <Ti name="ti-chevron-down" className="text-base text-muted-foreground" />
        </button>
      </PopoverTrigger>
      <PopoverContent dir="rtl" className="w-(--radix-popover-trigger-width) rounded-xl p-0 font-almarai" align="start">
        <Command>
          <CommandInput placeholder="ابحث" className="h-11" />
          <CommandList className="max-h-64">
            <CommandEmpty>لا توجد نتائج</CommandEmpty>
            <CommandGroup>
              {options.map((o) => {
                const on = value.includes(o.value);
                return (
                  <CommandItem key={o.value} value={o.label} onSelect={() => toggle(o.value)} className="gap-2.5 rounded-lg py-2">
                    <span className={cn("grid size-4.5 place-items-center rounded-[5px] border", on ? "border-primary bg-primary text-primary-foreground" : "border-input")}>
                      {on && <Ti name="ti-check" className="text-[11px]" />}
                    </span>
                    {o.label}
                  </CommandItem>
                );
              })}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}

/* ── Date picker: Popover + Calendar (Arabic, RTL) ────────── */
export function NdDatePicker({ value, onChange, placeholder = "اختر التاريخ", id }: { value?: Date; onChange: (d?: Date) => void; placeholder?: string; id?: string }) {
  const [open, setOpen] = useState(false);
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button id={id} type="button" className={triggerCls}>
          <span className={cn(!value && "text-muted-foreground")}>{value ? toAr(format(value, "EEEE d MMMM yyyy", { locale: arSA })) : placeholder}</span>
          <Ti name="ti-calendar" className="text-base text-muted-foreground" />
        </button>
      </PopoverTrigger>
      <PopoverContent dir="rtl" className="w-auto rounded-2xl p-2 font-almarai" align="start">
        <Calendar mode="single" selected={value} onSelect={(d) => { onChange(d); setOpen(false); }} locale={arSA} dir="rtl" weekStartsOn={6} />
      </PopoverContent>
    </Popover>
  );
}

/* ── One-time code (login verification) ───────────────────── */
export function NdOtp({ value, onChange, length = 6 }: { value: string; onChange: (v: string) => void; length?: number }) {
  return (
    <div dir="ltr" className="flex justify-center">
      <InputOTP maxLength={length} value={value} onChange={onChange} inputMode="numeric">
        <InputOTPGroup className="gap-2">
          {Array.from({ length }, (_, i) => (
            <InputOTPSlot key={i} index={i} className="size-11 rounded-xl border border-input bg-card text-lg font-extrabold first:rounded-xl last:rounded-xl data-[active=true]:border-gold-400 data-[active=true]:ring-4 data-[active=true]:ring-gold-400/25 sm:size-12" />
          ))}
        </InputOTPGroup>
      </InputOTP>
    </div>
  );
}

/* ── Radio cards (pick one plan / track) ──────────────────── */
export function NdRadioCards({ options, value, onChange, disabled }: { options: { value: string; label: string; desc: string; icon: string }[]; value: string; onChange: (v: string) => void; disabled?: boolean }) {
  return (
    <RadioGroup value={value} onValueChange={onChange} disabled={disabled} dir="rtl" className="grid grid-cols-1 gap-3 sm:grid-cols-2">
      {options.map((o) => {
        const on = o.value === value;
        return (
          <label
            key={o.value}
            className={cn(
              "flex items-start gap-3 rounded-2xl border p-4 transition-colors",
              disabled ? "cursor-not-allowed opacity-75" : "cursor-pointer",
              on ? "border-primary bg-brand-soft" : cn("border-border bg-card", !disabled && "hover:border-gold-400"),
            )}
          >
            <span className={cn("grid size-10 shrink-0 place-items-center rounded-xl text-xl", on ? "bg-primary text-primary-foreground" : "bg-surface-2 text-gold-ink")}>
              <Ti name={o.icon} />
            </span>
            <span className="flex-1">
              <b className="block text-sm font-extrabold">{o.label}</b>
              <span className="text-xs leading-6 text-muted-foreground">{o.desc}</span>
            </span>
            <RadioGroupItem value={o.value} className="mt-1 border-input text-primary" />
          </label>
        );
      })}
    </RadioGroup>
  );
}

/* ── Slider with live value ───────────────────────────────── */
export function NdSlider({ value, onChange, min = 0, max = 100, step = 1, unit = "", label }: { value: number; onChange: (v: number) => void; min?: number; max?: number; step?: number; unit?: string; label: string }) {
  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between text-sm">
        <span className="font-bold">{label}</span>
        <span className="rounded-lg bg-secondary px-2.5 py-0.5 font-extrabold text-gold-ink tabular-nums">{toAr(value)}{unit}</span>
      </div>
      <Slider dir="rtl" value={[value]} min={min} max={max} step={step} onValueChange={(v) => onChange(v[0])} aria-label={label} className="[&_[role=slider]]:size-5 [&_[role=slider]]:border-2 [&_[role=slider]]:border-primary" />
      <div className="flex justify-between text-[11px] text-muted-foreground tabular-nums"><span>{toAr(min)}{unit}</span><span>{toAr(max)}{unit}</span></div>
    </div>
  );
}

/* ── Number stepper (pages / points) ──────────────────────── */
export function NdStepper({ value, onChange, min = 0, max = 999, label }: { value: number; onChange: (v: number) => void; min?: number; max?: number; label: string }) {
  const btn = "grid size-11 place-items-center text-lg text-muted-foreground transition-colors hover:bg-surface-2 hover:text-foreground disabled:opacity-40";
  return (
    <div role="group" aria-label={label} className="inline-flex h-11 items-stretch overflow-hidden rounded-xl border border-input bg-card">
      <button type="button" className={btn} disabled={value >= max} onClick={() => onChange(Math.min(max, value + 1))} aria-label="زيادة"><Ti name="ti-plus" /></button>
      <span className="grid min-w-14 place-items-center border-x border-input px-2 text-base font-extrabold tabular-nums" aria-live="polite">{toAr(value)}</span>
      <button type="button" className={btn} disabled={value <= min} onClick={() => onChange(Math.max(min, value - 1))} aria-label="إنقاص"><Ti name="ti-minus" /></button>
    </div>
  );
}

/* ── Textarea with character counter ──────────────────────── */
export function NdTextareaCounter({ value, onChange, max = 280, id, placeholder }: { value: string; onChange: (v: string) => void; max?: number; id?: string; placeholder?: string }) {
  const left = max - value.length;
  return (
    <div className="relative">
      <Textarea id={id} value={value} maxLength={max} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} className={cn(fieldCls, "min-h-28 py-3 pb-8 leading-7")} />
      <span className={cn("absolute bottom-2.5 left-3.5 text-xs tabular-nums", left < 20 ? "text-warning" : "text-muted-foreground")}>{toAr(left)}</span>
    </div>
  );
}

/* ── File drop zone (recordings, documents) ───────────────── */
export function NdFileDrop({ accept = "audio/*,.pdf", hint = "تسجيل صوتي أو ملف PDF، حتى ٢٠ ميجابايت" }: { accept?: string; hint?: string }) {
  const ref = useRef<HTMLInputElement>(null);
  const [files, setFiles] = useState<File[]>([]);
  const [over, setOver] = useState(false);
  return (
    <div className="flex flex-col gap-3">
      <button
        type="button"
        onClick={() => ref.current?.click()}
        onDragOver={(e) => { e.preventDefault(); setOver(true); }}
        onDragLeave={() => setOver(false)}
        onDrop={(e) => { e.preventDefault(); setOver(false); setFiles((f) => [...f, ...Array.from(e.dataTransfer.files)]); }}
        className={cn(
          "flex flex-col items-center gap-2 rounded-2xl border-2 border-dashed px-4 py-8 text-center transition-colors",
          over ? "border-gold-400 bg-secondary" : "border-input bg-card hover:border-gold-400",
        )}
      >
        <span className="grid size-12 place-items-center rounded-full bg-brand-soft text-2xl text-brand"><Ti name="ti-cloud-upload" /></span>
        <b className="text-sm font-bold">اسحب الملف هنا أو اضغط للاختيار</b>
        <span className="text-xs text-muted-foreground">{hint}</span>
      </button>
      <input ref={ref} type="file" multiple accept={accept} className="sr-only" onChange={(e) => setFiles((f) => [...f, ...Array.from(e.target.files ?? [])])} />
      {files.length > 0 && (
        <ul className="flex flex-col gap-2">
          {files.map((f, i) => (
            <li key={i} className="flex items-center gap-3 rounded-xl border border-border bg-card px-3 py-2 text-sm">
              <Ti name={f.type.startsWith("audio") ? "ti-microphone" : "ti-file-text"} className="text-lg text-gold-ink" />
              <span className="flex-1 truncate">{f.name}</span>
              <span className="text-xs text-muted-foreground tabular-nums">{toAr((f.size / 1024 / 1024).toFixed(1))} م.ب</span>
              <button type="button" aria-label="إزالة الملف" onClick={() => setFiles((all) => all.filter((_, j) => j !== i))} className="grid size-7 place-items-center rounded-lg text-muted-foreground hover:bg-danger-soft hover:text-danger">
                <Ti name="ti-x" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/* ── Dropdown: row actions ────────────────────────────────── */
export function NdActionsMenu({
  items,
  label = "إجراءات",
}: {
  items: ({ label: string; icon: string; onSelect: () => void; danger?: boolean; shortcut?: string } | "separator")[];
  label?: string;
}) {
  return (
    <DropdownMenu dir="rtl">
      <DropdownMenuTrigger asChild>
        <button type="button" aria-label={label} className="grid size-9 place-items-center rounded-lg text-lg text-muted-foreground transition-colors hover:bg-surface-2 hover:text-foreground data-[state=open]:bg-surface-2">
          <Ti name="ti-dots-vertical" />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="min-w-48 rounded-xl p-1.5 font-almarai">
        <DropdownMenuGroup>
          {items.map((it, i) =>
            it === "separator" ? (
              <DropdownMenuSeparator key={i} />
            ) : (
              <DropdownMenuItem key={it.label} onSelect={it.onSelect} className={cn("gap-2.5 rounded-lg py-2", it.danger && "text-danger focus:bg-danger-soft focus:text-danger")}>
                <Ti name={it.icon} className="text-base" />
                {it.label}
                {it.shortcut && <DropdownMenuShortcut>{it.shortcut}</DropdownMenuShortcut>}
              </DropdownMenuItem>
            ),
          )}
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

/* ── Dropdown: signed-in user menu ────────────────────────── */
export function NdUserMenu({ name, role, onSelect }: { name: string; role: string; onSelect: (k: "profile" | "settings" | "theme" | "logout") => void }) {
  return (
    <DropdownMenu dir="rtl">
      <DropdownMenuTrigger asChild>
        <button type="button" className="flex items-center gap-2.5 rounded-xl border border-border bg-card py-1.5 ps-1.5 pe-3 transition-colors hover:border-gold-400 data-[state=open]:border-gold-400">
          <NdAvatar name={name} className="size-8 [&>span]:text-xs" />
          <span className="hidden text-start sm:block">
            <b className="block text-[13px] leading-tight">{name}</b>
            <span className="text-[11px] text-muted-foreground">{role}</span>
          </span>
          <Ti name="ti-chevron-down" className="text-sm text-muted-foreground" />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-60 rounded-xl p-1.5 font-almarai">
        <DropdownMenuLabel className="flex items-center gap-2.5 py-2">
          <NdAvatar name={name} className="size-9" />
          <span><b className="block text-sm">{name}</b><span className="text-xs font-normal text-muted-foreground">{role}</span></span>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuGroup>
          <DropdownMenuItem onSelect={() => onSelect("profile")} className="gap-2.5 rounded-lg py-2"><Ti name="ti-user" className="text-base" />الملف الشخصي</DropdownMenuItem>
          <DropdownMenuItem onSelect={() => onSelect("settings")} className="gap-2.5 rounded-lg py-2"><Ti name="ti-settings" className="text-base" />إعدادات الحساب</DropdownMenuItem>
          <DropdownMenuItem onSelect={() => onSelect("theme")} className="gap-2.5 rounded-lg py-2"><Ti name="ti-moon" className="text-base" />تبديل المظهر</DropdownMenuItem>
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        <DropdownMenuItem onSelect={() => onSelect("logout")} className="gap-2.5 rounded-lg py-2 text-danger focus:bg-danger-soft focus:text-danger"><Ti name="ti-logout" className="text-base" />تسجيل الخروج</DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

/* ── Dropdown: filter with checkboxes ─────────────────────── */
export function NdFilterMenu({ label = "تصفية", options, value, onChange }: { label?: string; options: NdOption[]; value: string[]; onChange: (v: string[]) => void }) {
  return (
    <DropdownMenu dir="rtl">
      <DropdownMenuTrigger asChild>
        <button type="button" className="inline-flex h-9 items-center gap-2 rounded-lg border border-input bg-card px-3 text-sm font-bold transition-colors hover:border-gold-400 data-[state=open]:border-gold-400">
          <Ti name="ti-filter" className="text-base" />
          {label}
          {value.length > 0 && <NdBadge tone="brand" dot={false}>{toAr(value.length)}</NdBadge>}
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="w-56 rounded-xl p-1.5 font-almarai">
        <DropdownMenuLabel className="text-xs text-muted-foreground">{label}</DropdownMenuLabel>
        <DropdownMenuGroup>
          {options.map((o) => (
            <DropdownMenuCheckboxItem
              key={o.value}
              checked={value.includes(o.value)}
              onCheckedChange={(c) => onChange(c ? [...value, o.value] : value.filter((v) => v !== o.value))}
              onSelect={(e) => e.preventDefault()}
              className="rounded-lg py-2"
            >
              {o.label}
            </DropdownMenuCheckboxItem>
          ))}
        </DropdownMenuGroup>
        {value.length > 0 && (
          <>
            <DropdownMenuSeparator />
            <DropdownMenuItem onSelect={() => onChange([])} className="justify-center rounded-lg text-xs font-bold text-muted-foreground">مسح التصفية</DropdownMenuItem>
          </>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
