import { useEffect, useId, useState } from "react";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { parseDecimalText } from "@/quran/lib/decimal";
import { SURAHS } from "@/quran/data/surahs";
import { toAr } from "@/lib/format";
import { NdButton } from "./primitives";

/** Shared look for every text-like control. */
export const fieldCls =
  "h-11 rounded-xl border-input bg-card px-3.5 text-sm font-normal shadow-none transition-[border-color,box-shadow] hover:border-gold-500 focus-visible:border-gold-400 focus-visible:ring-4 focus-visible:ring-gold-400/25 aria-[invalid=true]:border-danger aria-[invalid=true]:ring-danger/15";

/* ── Field (replaces .form-group / .form-label) ───────────── */
export function NdField({ label, hint, error, children }: { label: ReactNode; hint?: ReactNode; error?: ReactNode; children: (id: string) => ReactNode }) {
  const id = useId();
  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={id} className="text-[13px] font-bold">{label}</Label>
      {children(id)}
      {error ? <p className="text-xs text-danger">{error}</p> : hint ? <p className="text-xs text-muted-foreground">{hint}</p> : null}
    </div>
  );
}

export function NdInput({ ltr, className, ...rest }: React.ComponentProps<typeof Input> & { ltr?: boolean }) {
  return <Input dir={ltr ? "ltr" : undefined} className={cn(fieldCls, ltr && "text-right", className)} {...rest} />;
}

export function NdTextarea({ className, ...rest }: React.ComponentProps<typeof Textarea>) {
  return <Textarea className={cn(fieldCls, "min-h-24 py-3 leading-7", className)} {...rest} />;
}

export function NdSelect({
  id,
  value,
  onChange,
  options,
  placeholder,
  disabled,
  className,
  "aria-label": ariaLabel,
}: {
  id?: string;
  value: string;
  onChange: (v: string) => void;
  options: { value: string; label: string }[];
  placeholder?: string;
  disabled?: boolean;
  className?: string;
  "aria-label"?: string;
}) {
  return (
    <Select value={value} onValueChange={onChange} dir="rtl" disabled={disabled}>
      <SelectTrigger id={id} aria-label={ariaLabel} className={cn(fieldCls, "w-full justify-between", className)}>
        <SelectValue placeholder={placeholder} />
      </SelectTrigger>
      <SelectContent className="max-h-72 rounded-xl">
        {options.map((o) => (
          <SelectItem key={o.value} value={o.value} className="rounded-lg">{o.label}</SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

export function NdCheckbox({ label, checked, onChange }: { label: ReactNode; checked: boolean; onChange: (v: boolean) => void }) {
  const id = useId();
  return (
    <div className="flex items-center gap-2.5">
      <Checkbox id={id} checked={checked} onCheckedChange={(v) => onChange(v === true)} className="size-5 rounded-md border-input data-[state=checked]:border-primary" />
      <Label htmlFor={id} className="text-sm font-normal">{label}</Label>
    </div>
  );
}

export function NdSwitch({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  const id = useId();
  return (
    <div className="flex items-center gap-2.5">
      <Switch id={id} checked={checked} onCheckedChange={onChange} dir="ltr" className="-scale-x-100" />
      <Label htmlFor={id} className="text-sm font-normal">{label}</Label>
    </div>
  );
}

/* ── Score input (replaces common/ScoreInput.tsx — same behaviour) ──
 * Decimals (2.5) and Arabic digits accepted; typed text kept locally so "2."
 * isn't snapped; an over-max grade stays visible in red; only max is passed on. */
export function NdScoreInput({
  value,
  max,
  onChange,
  disabled,
  label,
}: {
  value: number;
  max: number;
  onChange: (n: number) => void;
  disabled?: boolean;
  label: string;
}) {
  const [text, setText] = useState(String(value));
  const over = !disabled && parseDecimalText(text).value > max;
  useEffect(() => {
    if (Math.min(parseDecimalText(text).value, max) !== value) setText(String(value));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);
  return (
    <span className="inline-flex items-center gap-2">
      <Input
        type="text"
        inputMode="decimal"
        value={disabled ? "" : text}
        placeholder="٠"
        disabled={disabled}
        aria-label={`درجة ${label} من ${max}`}
        aria-invalid={over}
        className={cn(fieldCls, "h-10 w-[72px] px-2 text-center text-base font-extrabold tabular-nums")}
        onChange={(e) => {
          const parsed = parseDecimalText(e.target.value);
          setText(parsed.text);
          onChange(Math.min(parsed.value, max));
        }}
      />
      <span className={cn("text-[13px] font-bold", over ? "text-danger" : "text-muted-foreground")}>
        {over ? `الحد الأقصى ${toAr(max)}` : `/ ${toAr(max)}`}
      </span>
    </span>
  );
}

/* ── Days of week — shadcn ToggleGroup (replaces common/DaysOfWeekPicker.tsx) ── */
export const ND_WEEK_DAYS = ["السبت", "الأحد", "الاثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة"];

export function NdDaysPicker({ value, onChange, disabledDays = [] }: { value: string[]; onChange: (d: string[]) => void; disabledDays?: string[] }) {
  const selectable = ND_WEEK_DAYS.filter((d) => !disabledDays.includes(d));
  const allSelected = selectable.length > 0 && selectable.every((d) => value.includes(d));
  return (
    <div className="flex flex-col items-start gap-2.5">
      <ToggleGroup
        type="multiple"
        dir="rtl"
        value={value}
        onValueChange={(v) => onChange(v.filter((d) => !disabledDays.includes(d)))}
        className="flex flex-wrap justify-start gap-2"
        aria-label="أيام الأسبوع"
      >
        {ND_WEEK_DAYS.map((day) => {
          const taken = disabledDays.includes(day);
          return (
            <ToggleGroupItem
              key={day}
              value={day}
              disabled={taken}
              title={taken ? "هذا اليوم مُسنَد لنوع آخر" : undefined}
              className={cn(
                "h-9 rounded-full border border-input bg-card px-4 text-[13px] font-bold text-muted-foreground transition-colors hover:border-gold-400 hover:bg-card",
                "data-[state=on]:border-primary data-[state=on]:bg-primary data-[state=on]:text-primary-foreground",
                taken && "border-dashed opacity-45",
              )}
            >
              {day}
            </ToggleGroupItem>
          );
        })}
      </ToggleGroup>
      <NdButton variant="ghost" size="sm" icon={allSelected ? "ti-square-off" : "ti-checks"} onClick={() => onChange(allSelected ? [] : selectable)}>
        {allSelected ? "إلغاء تحديد الكل" : "تحديد الكل"}
      </NdButton>
    </div>
  );
}

/* ── Surah range point (replaces common/SurahRangePicker.tsx) ─ */
export type NdRangePoint = { surahNumber: number; ayah: number };

const SURAH_OPTIONS = SURAHS.map((s) => ({ value: String(s.number), label: `${toAr(s.number)}. ${s.name}` }));

export function NdSurahPoint({ label, value, onChange }: { label: string; value: NdRangePoint; onChange: (v: NdRangePoint) => void }) {
  const surah = SURAHS.find((s) => s.number === value.surahNumber) ?? SURAHS[0];
  const ayahOptions = Array.from({ length: surah.ayahCount }, (_, i) => ({ value: String(i + 1), label: toAr(i + 1) }));
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
      <NdField label={`${label}: السورة`}>
        {(id) => (
          <NdSelect
            id={id}
            value={String(value.surahNumber)}
            options={SURAH_OPTIONS}
            onChange={(v) => {
              const n = Number(v);
              const s = SURAHS.find((x) => x.number === n) ?? SURAHS[0];
              onChange({ surahNumber: n, ayah: Math.min(value.ayah, s.ayahCount) });
            }}
          />
        )}
      </NdField>
      <NdField label={`${label}: الآية`} hint={`السورة ${toAr(surah.ayahCount)} آية`}>
        {(id) => <NdSelect id={id} value={String(value.ayah)} options={ayahOptions} onChange={(v) => onChange({ ...value, ayah: Number(v) })} />}
      </NdField>
    </div>
  );
}
