import type { ReactNode } from "react";
import { toAr } from "../../../../lib/format";

/** Numbered step heading for the plan form; its cards follow directly (no extra wrapper card). */
export function PlanSection({
  n,
  id,
  title,
  desc,
  children,
}: {
  n: number;
  id: string;
  title: string;
  desc?: string;
  children: ReactNode;
}) {
  return (
    <section id={id} aria-labelledby={`${id}-title`} className="flex scroll-mt-4 flex-col gap-4">
      <header className="flex items-center gap-3">
        <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-brand-soft text-base font-extrabold text-brand">
          {toAr(n)}
        </span>
        <div className="min-w-0">
          <h2 id={`${id}-title`} className="text-lg font-extrabold leading-tight">
            {title}
          </h2>
          {desc && <p className="text-[13px] text-muted-foreground">{desc}</p>}
        </div>
      </header>
      {children}
    </section>
  );
}

/** Scroll to a section without touching the hash (the app routes on `#<page>`). */
export function scrollToSection(id: string) {
  document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
}
