import { useState } from "react";
import type { FormEvent, ReactNode } from "react";
import { Label } from "@/components/ui/label";
import { NdAlert, NdButton, Ti } from "./primitives";
import { NdIconInput, NdOtp, NdPasswordInput } from "./inputs";
import { NdCheckbox } from "./forms";

/*
 * Login (replaces pages/LoginPage.tsx + components/LoginIntro.tsx).
 * Same fields and validation messages as the live page.
 *
 * One focal point: a single card topped by the mihrab arch from the logo,
 * centred on the deep brand surface. The arch peak holds the symbol; nothing
 * else on the page competes with the form.
 */

const TRUST = [
  { icon: "ti-calendar-check", text: "متابعة يومية" },
  { icon: "ti-report-analytics", text: "تقارير فورية" },
  { icon: "ti-shield-lock", text: "حساب آمن" },
];

export type NdLoginStage = "login" | "otp" | "forgot";

function StageHead({ title, sub }: { title: string; sub: ReactNode }) {
  return (
    <div className="text-center">
      <h1 className="text-2xl leading-tight font-extrabold sm:text-[26px]">{title}</h1>
      <p className="mt-2 text-sm leading-7 text-muted-foreground">{sub}</p>
    </div>
  );
}

export function NdLoginPage({
  onLogin,
  onBack,
  dark,
  onToggleTheme,
  showRecovery = true,
}: {
  /** hide "forgot password" until the backend supports password recovery */
  showRecovery?: boolean;
  /** resolve = success; throw Error(message) = show it */
  onLogin: (email: string, password: string) => Promise<void>;
  onBack?: () => void;
  dark?: boolean;
  onToggleTheme?: () => void;
}) {
  const [stage, setStage] = useState<NdLoginStage>("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [remember, setRemember] = useState(true);
  const [otp, setOtp] = useState("");
  const [errors, setErrors] = useState<{ email?: string; password?: string; server?: string }>({});
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    const next: typeof errors = {};
    if (!/^\S+@\S+\.\S+$/.test(email)) next.email = "بريد إلكتروني غير صحيح";
    if (password.length < 6) next.password = "كلمة المرور ٦ أحرف على الأقل";
    setErrors(next);
    if (next.email || next.password) return;
    setBusy(true);
    try {
      await onLogin(email, password);
    } catch (err) {
      setErrors({ server: err instanceof Error ? err.message : "حدث خطأ غير متوقع، حاول مرة أخرى" });
    } finally {
      setBusy(false);
    }
  }

  const iconBtn = "grid size-10 place-items-center rounded-xl text-lg text-gold-200 transition-colors hover:bg-white/10";

  return (
    <div className="relative isolate flex min-h-[100svh] flex-col overflow-hidden bg-deeper text-gold-50">
      {/* brand surface: pattern + one soft glow behind the card */}
      <div aria-hidden className="absolute inset-0 -z-10 bg-[url(/brand/pattern-horizontal.svg)] bg-[length:150px] opacity-[0.06]" />
      <div aria-hidden className="absolute inset-x-0 top-0 -z-10 h-[70%] bg-[radial-gradient(55%_60%_at_50%_30%,var(--nd-deep-glow),transparent)]" />

      <header className="flex items-center justify-between px-4 pt-4 sm:px-8 sm:pt-6">
        {onBack ? (
          <button type="button" onClick={onBack} className="inline-flex h-10 items-center gap-2 rounded-xl px-3 text-sm font-bold text-gold-200 transition-colors hover:bg-white/10">
            <Ti name="ti-arrow-right" className="text-lg" />
            العودة للرئيسية
          </button>
        ) : <span />}
        {onToggleTheme && (
          <button type="button" onClick={onToggleTheme} aria-label={dark ? "الوضع النهاري" : "الوضع الليلي"} className={iconBtn}>
            <Ti name={dark ? "ti-sun" : "ti-moon"} />
          </button>
        )}
      </header>

      <main className="flex flex-1 flex-col items-center justify-center px-4 pt-6 pb-10 sm:pt-4">
        {/* the arch card */}
        <div className="relative w-full max-w-[440px]">
          {/* gold outline arch sitting just behind the card */}
          <div
            aria-hidden
            className="absolute -inset-2.5 -z-10 border border-gold-400/35"
            style={{ borderRadius: "50% 50% 28px 28px / 170px 170px 28px 28px" }}
          />
          <div
            className="relative overflow-hidden bg-card text-card-foreground shadow-[0_40px_80px_-30px_rgb(0_0_0/0.55)]"
            style={{ borderRadius: "50% 50% 22px 22px / 160px 160px 22px 22px" }}
          >
            <div className="flex flex-col gap-7 px-6 pt-14 pb-8 sm:px-9">
              {/* symbol in the arch peak */}
              <div className="flex flex-col items-center gap-3">
                <img src="/brand/symbol-color.png" alt="" className="h-16 w-auto dark:hidden" />
                <img src="/brand/symbol-gold.png" alt="" className="hidden h-16 w-auto dark:block" />
                <p className="font-quran text-lg text-gold-ink">بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ</p>
              </div>

              {stage === "login" && (
                <>
                  <StageHead title="مرحباً بك" sub="سجّل دخولك إلى المنصة التعليمية لجمعية تحفيظ القرآن بالعماير." />
                  <form onSubmit={submit} noValidate className="flex flex-col gap-5">
                    <div className="flex flex-col gap-1.5">
                      <Label htmlFor="nd-email" className="text-[13px] font-bold">البريد الإلكتروني</Label>
                      <NdIconInput id="nd-email" icon="ti-mail" type="email" dir="ltr" autoComplete="email" placeholder="you@example.com" className="h-12 text-right" value={email} onChange={(e) => setEmail(e.target.value)} aria-invalid={!!errors.email} />
                      {errors.email && <p className="flex items-center gap-1 text-xs text-danger"><Ti name="ti-alert-circle" />{errors.email}</p>}
                    </div>
                    <div className="flex flex-col gap-1.5">
                      <div className="flex items-center justify-between">
                        <Label htmlFor="nd-password" className="text-[13px] font-bold">كلمة المرور</Label>
                        {showRecovery && (
                          <button type="button" onClick={() => setStage("forgot")} className="text-xs font-bold text-brand underline-offset-4 hover:underline">نسيت كلمة المرور؟</button>
                        )}
                      </div>
                      <NdPasswordInput id="nd-password" autoComplete="current-password" placeholder="••••••••" className="h-12" value={password} onChange={(e) => setPassword(e.target.value)} aria-invalid={!!errors.password} />
                      {errors.password && <p className="flex items-center gap-1 text-xs text-danger"><Ti name="ti-alert-circle" />{errors.password}</p>}
                    </div>
                    <NdCheckbox checked={remember} onChange={setRemember} label="تذكرني على هذا الجهاز" />
                    {errors.server && <NdAlert tone="danger" icon="ti-shield-x">{errors.server}</NdAlert>}
                    <NdButton type="submit" size="lg" disabled={busy} icon={busy ? "ti-loader-2 animate-spin" : "ti-login-2"} className="h-12 w-full text-base">
                      {busy ? "جارٍ التحقق" : "تسجيل الدخول"}
                    </NdButton>
                  </form>
                  <p className="-mt-2 text-center text-xs leading-6 text-muted-foreground">
                    ليس لديك حساب؟ يُنشئه لك مشرف الحلقة أو إدارة الجمعية.
                  </p>
                </>
              )}

              {stage === "forgot" && (
                <>
                  <StageHead title="استعادة كلمة المرور" sub="أدخل بريدك وسنرسل لك رمزاً لإعادة تعيين كلمة المرور." />
                  <div className="flex flex-col gap-5">
                    <NdIconInput icon="ti-mail" type="email" dir="ltr" placeholder="you@example.com" className="h-12 text-right" value={email} onChange={(e) => setEmail(e.target.value)} aria-label="البريد الإلكتروني" />
                    <NdButton size="lg" icon="ti-send" onClick={() => setStage("otp")} className="h-12 w-full text-base">إرسال الرمز</NdButton>
                    <button type="button" onClick={() => setStage("login")} className="text-sm font-bold text-brand hover:underline">العودة لتسجيل الدخول</button>
                  </div>
                </>
              )}

              {stage === "otp" && (
                <>
                  <StageHead title="رمز التحقق" sub={<>أرسلنا رمزاً من ٦ أرقام إلى جوالك المنتهي بـ <b dir="ltr">٤٥٦٧</b></>} />
                  <div className="flex flex-col gap-5">
                    <NdOtp value={otp} onChange={setOtp} />
                    <NdButton size="lg" disabled={otp.length < 6} icon="ti-shield-check" className="h-12 w-full text-base">تأكيد الرمز</NdButton>
                    <p className="text-center text-xs text-muted-foreground">لم يصلك الرمز؟ <button type="button" className="font-bold text-brand hover:underline">أعد الإرسال</button></p>
                    <button type="button" onClick={() => setStage("login")} className="text-sm font-bold text-brand hover:underline">العودة لتسجيل الدخول</button>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>

        {/* quiet reassurance under the card */}
        <ul className="mt-8 flex flex-wrap justify-center gap-x-6 gap-y-2 text-[13px] text-gold-100/75">
          {TRUST.map((t) => (
            <li key={t.text} className="flex items-center gap-1.5"><Ti name={t.icon} className="text-base text-gold-400" />{t.text}</li>
          ))}
        </ul>
      </main>

      <footer className="flex flex-col items-center gap-1 px-4 pb-6 text-center">
        <p className="font-quran text-lg text-gold-300/90">﴿ وَلَقَدْ يَسَّرْنَا الْقُرْآنَ لِلذِّكْرِ فَهَلْ مِن مُّدَّكِرٍ ﴾</p>
        <p className="text-[11px] text-gold-100/50">جمعية تحفيظ القرآن الكريم بالعماير · تحت إشراف المركز الوطني لتنمية القطاع غير الربحي برقم (٣٤٥٦)</p>
      </footer>
    </div>
  );
}
