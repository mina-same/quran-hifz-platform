import { useAuth } from "../context/AuthContext";
import { useTheme } from "../context/ThemeContext";
import { ApiError } from "../../lib/api";
import { NdLoginPage } from "@/redesign/components";

/**
 * Login — new design (src/redesign/components/auth.tsx).
 * Same sign-in as before: AuthContext.login, the API's Arabic error message on
 * failure, and the same field rules (valid email, password ≥ 6) enforced in
 * NdLoginPage. Password recovery stays hidden until the backend supports it.
 */
export function LoginPage({ onBack }: { onBack?: () => void }) {
  const { login } = useAuth();
  const { theme, toggleTheme } = useTheme();

  async function handleLogin(email: string, password: string) {
    try {
      await login(email, password);
    } catch (err) {
      throw new Error(err instanceof ApiError ? err.message : "حدث خطأ غير متوقع، حاول مرة أخرى");
    }
  }

  return (
    <NdLoginPage
      onLogin={handleLogin}
      onBack={onBack}
      dark={theme === "dark"}
      onToggleTheme={toggleTheme}
      showRecovery={false}
    />
  );
}
