import { useState } from "react";
import type { FormEvent } from "react";
import { cn } from "@/lib/utils";
import { Label } from "@/components/ui/label";
import { NdAlert, NdButton, NdLogo, Ti } from "./primitives";
import { NdIconInput, NdOtp, NdPasswordInput } from "./inputs";
import { NdCheckbox } from "./forms";

/*
 * Login (replaces pages/LoginPage.tsx + components/LoginIntro.tsx).
 * Same fields and validation messages as the live page. Split screen on
 * desktop: form on the start side, brand panel on the end side; on phones the
 * form comes first because signing in is why the visitor is here.
 */

const INTRO = [
  { icon: "ti-book-2", title: "حفظ القرآن الكريم نور لحياتك", desc: "نساعدك على حفظ كتاب الله وتدبره خطوة بخطوة بإذن الله." },
  { icon: "ti-calendar-check", title: "متابعة يومية وتشجيع مستمر", desc: "خطط يومية مرنة، وإحصائيات تساعدك على الاستمرار وتحقيق أهدافك." },
  { icon: "ti-users", title: "اجعل القرآن جزءاً من يومك", desc: "منصة تجمع لك الأدوات والمجتمع لتعيش رحلة حفظ مميزة." },
];

export type NdLoginStage = "login" | "otp" | "forgot";

export function NdLoginPage({
  onLogin,
  onBack,
  dark,
  onToggleTheme,
}: {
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

  return (
    <div className="grid grid-cols-1 min-h-[100svh] bg-background lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)]">
      {/* Form side */}
      <div className="flex flex-col px-5 py-6 sm:px-10">
        <div className="flex items-center justify-between">
          {onBack ? (
            <NdButton variant="ghost" size="sm" icon="ti-arrow-right" onClick={onBack}>العودة</NdButton>
          ) : <span />}
          {onToggleTheme && <NdButton variant="ghost" size="sm" iconOnly icon={dark ? "ti-sun" : "ti-moon"} aria-label="تبديل المظهر" onClick={onToggleTheme} />}
        </div>

        <div className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center py-10">
          <NdLogo height={56} className="dark:hidden" />
          <NdLogo height={56} tone="gold" className="hidden dark:block" />

          {stage === "login" && (
            <>
              <h1 className="mt-8 text-[28px] leading-tight font-extrabold">تسجيل الدخول</h1>
              <p className="mt-2 text-sm text-muted-foreground">أدخل بريدك وكلمة المرور للوصول إلى بوابتك.</p>
              <form onSubmit={submit} noValidate className="mt-8 flex flex-col gap-5">
                <div className="flex flex-col gap-1.5" data-invalid={!!errors.email || undefined}>
                  <Label htmlFor="nd-email" className="text-[13px] font-bold">البريد الإلكتروني</Label>
                  <NdIconInput id="nd-email" icon="ti-mail" type="email" dir="ltr" autoComplete="email" placeholder="you@example.com" className="text-right" value={email} onChange={(e) => setEmail(e.target.value)} aria-invalid={!!errors.email} />
                  {errors.email && <p className="flex items-center gap-1 text-xs text-danger"><Ti name="ti-alert-circle" />{errors.email}</p>}
                </div>
                <div className="flex flex-col gap-1.5" data-invalid={!!errors.password || undefined}>
                  <div className="flex items-center justify-between">
                    <Label htmlFor="nd-password" className="text-[13px] font-bold">كلمة المرور</Label>
                    <button type="button" onClick={() => setStage("forgot")} className="text-xs font-bold text-brand hover:underline">نسيت كلمة المرور؟</button>
                  </div>
                  <NdPasswordInput id="nd-password" autoComplete="current-password" placeholder="••••••••" value={password} onChange={(e) => setPassword(e.target.value)} aria-invalid={!!errors.password} />
                  {errors.password && <p className="flex items-center gap-1 text-xs text-danger"><Ti name="ti-alert-circle" />{errors.password}</p>}
                </div>
                <NdCheckbox checked={remember} onChange={setRemember} label="تذكرني على هذا الجهاز" />
                {errors.server && <NdAlert tone="danger" icon="ti-shield-x">{errors.server}</NdAlert>}
                <NdButton type="submit" size="lg" disabled={busy} icon={busy ? "ti-loader-2 animate-spin" : "ti-login-2"} className="w-full">
                  {busy ? "جارٍ التحقق" : "دخول"}
                </NdButton>
              </form>
              <p className="mt-6 text-center text-xs leading-6 text-muted-foreground">
                ليس لديك حساب؟ يُنشئ حسابك مشرف الحلقة أو إدارة الجمعية.
              </p>
            </>
          )}

          {stage === "otp" && (
            <>
              <h1 className="mt-8 text-[28px] leading-tight font-extrabold">رمز التحقق</h1>
              <p className="mt-2 text-sm text-muted-foreground">أرسلنا رمزاً من ٦ أرقام إلى جوالك المنتهي بـ ٤٥٦٧.</p>
              <div className="mt-8 flex flex-col gap-5">
                <NdOtp value={otp} onChange={setOtp} />
                <NdButton size="lg" disabled={otp.length < 6} icon="ti-shield-check" className="w-full">تأكيد الرمز</NdButton>
                <button type="button" onClick={() => setStage("login")} className="text-sm font-bold text-brand hover:underline">العودة لتسجيل الدخول</button>
              </div>
            </>
          )}

          {stage === "forgot" && (
            <>
              <h1 className="mt-8 text-[28px] leading-tight font-extrabold">استعادة كلمة المرور</h1>
              <p className="mt-2 text-sm text-muted-foreground">أدخل بريدك وسنرسل لك رمزاً لإعادة تعيين كلمة المرور.</p>
              <div className="mt-8 flex flex-col gap-5">
                <NdIconInput icon="ti-mail" type="email" dir="ltr" placeholder="you@example.com" className="text-right" value={email} onChange={(e) => setEmail(e.target.value)} aria-label="البريد الإلكتروني" />
                <NdButton size="lg" icon="ti-send" onClick={() => setStage("otp")} className="w-full">إرسال الرمز</NdButton>
                <button type="button" onClick={() => setStage("login")} className="text-sm font-bold text-brand hover:underline">العودة لتسجيل الدخول</button>
              </div>
            </>
          )}
        </div>

        <p className="text-center text-[11px] text-muted-foreground">تحت إشراف المركز الوطني لتنمية القطاع غير الربحي برقم (٣٤٥٦)</p>
      </div>

      {/* Brand side */}
      <aside className="relative isolate hidden overflow-hidden bg-deeper p-10 text-gold-50 lg:flex lg:flex-col lg:justify-between dark:border-s dark:border-border">
        <div aria-hidden className="absolute inset-0 -z-10 bg-[radial-gradient(70%_50%_at_50%_0%,var(--nd-deep-glow),transparent)]" />
        <div aria-hidden className="absolute inset-0 -z-10 bg-[url(/brand/pattern-horizontal.svg)] bg-[length:150px] opacity-[0.06]" />
        <p className="font-quran text-2xl text-gold-300">بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ</p>

        <div className="relative mx-auto w-full max-w-md">
          <div aria-hidden className="arch-top mx-auto h-56 w-48 rounded-b-none border border-b-0 border-gold-400/40" style={{ borderStartStartRadius: "50% 110px", borderStartEndRadius: "50% 110px" }}>
            <img src="/brand/symbol-gold.png" alt="" className="mx-auto mt-12 h-28 w-auto" />
          </div>
          <ul className="mt-10 flex flex-col gap-5">
            {INTRO.map((it) => (
              <li key={it.title} className="flex gap-4">
                <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-gold-400/15 text-xl text-gold-300"><Ti name={it.icon} /></span>
                <span>
                  <b className="block text-base font-extrabold">{it.title}</b>
                  <span className="text-sm leading-7 text-gold-50/70">{it.desc}</span>
                </span>
              </li>
            ))}
          </ul>
        </div>

        <p className={cn("font-quran text-xl leading-loose text-gold-200/90")}>﴿ وَلَقَدْ يَسَّرْنَا الْقُرْآنَ لِلذِّكْرِ فَهَلْ مِن مُّدَّكِرٍ ﴾</p>
      </aside>
    </div>
  );
}
