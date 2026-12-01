import type { ReactNode } from "react";

/** Titled group of form fields — new design. */
export function FormSection({ label, icon, children }: { label: string; icon: string; children: ReactNode }) {
  return (
    <section className="mb-6">
      <div className="mb-3 flex items-center gap-2 border-b border-border pb-2">
        <i className={`ti ${icon} text-base text-gold-ink`} aria-hidden />
        <span className="text-[13px] font-extrabold text-muted-foreground">{label}</span>
      </div>
      {children}
    </section>
  );
}
