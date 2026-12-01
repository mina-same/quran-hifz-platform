import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Toaster } from "@/components/ui/sonner";
import { NdLoginPage } from "./components";

/** Preview of the new login page. Wrong password = any password other than "123456". */
export function LoginPreview() {
  const [dark, setDark] = useState(false);
  useEffect(() => {
    document.documentElement.classList.toggle("dark", dark);
    return () => document.documentElement.classList.remove("dark");
  }, [dark]);
  return (
    <div dir="rtl" lang="ar" className="nd-root min-h-screen bg-background font-almarai text-foreground">
      <Toaster position="top-center" dir="rtl" />
      <NdLoginPage
        dark={dark}
        onToggleTheme={() => setDark((d) => !d)}
        onBack={() => history.back()}
        onLogin={async (_email, password) => {
          await new Promise((r) => setTimeout(r, 900));
          if (password !== "123456") throw new Error("البريد أو كلمة المرور غير صحيحة. تحقق منهما ثم أعد المحاولة.");
          toast.success("تم تسجيل الدخول");
        }}
      />
    </div>
  );
}
