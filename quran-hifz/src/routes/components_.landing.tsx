import { createFileRoute } from "@tanstack/react-router";
import ndCss from "../redesign/theme.css?url";
import { LandingPreview } from "../redesign/LandingPreview";

/** Redesign preview of the public landing page (replaces pages/LandingPage.tsx). */
export const Route = createFileRoute("/components_/landing")({
  head: () => ({
    meta: [
      { title: "الصفحة التعريفية بالتصميم الجديد — منصة تحفيظ العماير" },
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
  component: LandingPreview,
});
