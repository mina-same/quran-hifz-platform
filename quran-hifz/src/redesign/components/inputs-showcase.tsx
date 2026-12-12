/* Inputs used only by the /components showcase page. Kept out of inputs.tsx
 * on purpose: inputs.tsx is pulled into the main bundle every visitor loads,
 * and these bring heavy dependencies (react-day-picker, date-fns, Radix
 * slider) that no portal page uses. Re-exported from ./index as before. */
import { useRef, useState } from "react";
import { format } from "date-fns";
import { arSA } from "date-fns/locale";
import { cn } from "@/lib/utils";
import { toAr } from "@/lib/format";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import { Slider } from "@/components/ui/slider";
import { Ti } from "./primitives";
import { fieldCls } from "./forms";

/* Same trigger look as the selects in inputs.tsx. */
const triggerCls = cn(fieldCls, "flex w-full items-center justify-between gap-2 border text-start");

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
