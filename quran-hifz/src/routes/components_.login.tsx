import { createFileRoute } from "@tanstack/react-router";
import ndCss from "../redesign/theme.css?url";
import { LoginPreview } from "../redesign/LoginPreview";

/** Redesign preview of the login page (replaces pages/LoginPage.tsx). */
export const Route = createFileRoute("/components_/login")({
  head: () => ({
    meta: [
      { title: "تسجيل الدخول بالتصميم الجديد — منصة تحفيظ العماير" },
      { name: "robots", content: "noindex" },
    ],
    links: [
      { rel: "stylesheet", href: ndCss },
      {
        rel: "stylesheet",
        href: "https://fonts.googleapis.com/css2?family=Almarai:wght@300;400;700;800&family=Amiri:wght@400;700&display=swap",
      },
    ],
  }),
  component: LoginPreview,
});
