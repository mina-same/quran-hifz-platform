import { createFileRoute } from "@tanstack/react-router";
import ndCss from "../redesign/theme.css?url";
import { ComponentsPage } from "../redesign/ComponentsPage";

/** Redesign preview — the new تحفيظ العماير look, rebuilt on shadcn + Tailwind.
 *  Standalone: nothing in the live app imports from src/redesign. */
export const Route = createFileRoute("/components")({
  head: () => ({
    meta: [
      { title: "دليل التصميم الجديد — منصة تحفيظ العماير" },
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
  component: ComponentsPage,
});
