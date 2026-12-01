import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { NdButton, NdSelect, Ti } from "@/redesign/components";
import { useTopbar } from "../../context/useTopbar";
import { Card } from "../../components/common/Card";
import { Alert } from "../../components/common/Alert";

const AR_DIGITS = "٠١٢٣٤٥٦٧٨٩";
const toArabic = (n: number) => String(n).replace(/[0-9]/g, (d) => AR_DIGITS[Number(d)]);
const HW_KINDS = ["حفظ جديد", "مراجعة قريبة", "مراجعة بعيدة", "تحسين تلاوة"];
const pad = (n: number) => (n < 10 ? "٠" : "") + toArabic(n);

export function StudentHomework() {
  useTopbar("ti-microphone", "تسجيل الواجب اليومي");
  const [recording, setRecording] = useState(false);
  const [done, setDone] = useState(false);
  const [secs, setSecs] = useState(0);
  // Was an uncontrolled native select; NdSelect needs a value. Not sent anywhere (as before).
  const [hwKind, setHwKind] = useState(HW_KINDS[0]);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(
    () => () => {
      if (timerRef.current) clearInterval(timerRef.current);
    },
    [],
  );

  function toggleRec() {
    if (!recording) {
      setRecording(true);
      setSecs(0);
      timerRef.current = setInterval(() => setSecs((s) => s + 1), 1000);
    } else {
      setRecording(false);
      if (timerRef.current) clearInterval(timerRef.current);
      setDone(true);
    }
  }

  const m = Math.floor(secs / 60);
  const s = secs % 60;

  return (
    <>
      <Alert tone="warning">
        التسجيل مرة واحدة فقط — يُرسل تلقائياً لأستاذك وولي أمرك فور الإرسال، ولا يمكن إعادته إلا
        بإذن الأستاذ.
      </Alert>
      <Card icon="ti-settings" title="إعداد الواجب">
        <div className="form-grid-2">
          <div className="form-group">
            <label className="form-label" htmlFor="hw-kind">نوع الواجب</label>
            <NdSelect
              id="hw-kind"
              value={hwKind}
              onChange={setHwKind}
              options={HW_KINDS.map((k) => ({ value: k, label: k }))}
            />
          </div>
          <div className="form-group">
            <label className="form-label">السورة / المقطع</label>
            <input className="form-input" placeholder="مثال: البقرة آيات ٢٤٠ إلى ٢٤٥" />
          </div>
        </div>
      </Card>

      {!done && (
        <section className="flex flex-col items-center gap-3 rounded-3xl border border-border bg-card px-6 py-10 text-center">
          <span
            className={cn(
              "arch-top grid h-24 w-20 place-items-center rounded-b-2xl text-4xl transition-colors",
              recording ? "bg-danger-soft text-danger" : "bg-secondary text-gold-ink",
            )}
          >
            <Ti name="ti-microphone" className={cn("mt-4", recording && "animate-pulse")} />
          </span>
          {recording ? (
            <p className="flex items-center gap-2 text-sm font-bold text-danger" role="status">
              <span className="size-2.5 animate-pulse rounded-full bg-danger" />
              يتم التسجيل الآن
            </p>
          ) : (
            <>
              <p className="text-base font-extrabold">اضغط لبدء التسجيل</p>
              <p className="text-sm text-muted-foreground">سيتم الإرسال التلقائي عند الانتهاء</p>
            </>
          )}
          {recording && <p className="text-4xl font-extrabold text-brand tabular-nums" dir="ltr">{pad(m)}:{pad(s)}</p>}
          <NdButton size="lg" variant={recording ? "danger" : "primary"} icon={recording ? "ti-player-stop" : "ti-player-play"} onClick={toggleRec} className="mt-2">
            {recording ? "إيقاف وإرسال" : "ابدأ التسجيل"}
          </NdButton>
        </section>
      )}

      {done && (
        <Alert tone="success">
          <b>تم الإرسال!</b>
          <br />
          📲 أُرسل لولي الأمر • 👨‍🏫 وصل للأستاذ ناصر • 📋 سُجِّل في ملفك
        </Alert>
      )}
    </>
  );
}
