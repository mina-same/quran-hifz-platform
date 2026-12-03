import { useParentChildren } from "../api/parent";
import { useParentContext } from "../context/ParentContext";
import type { ParentChild } from "../api/parent";
import { NdLoader, splitHalqaTitle } from "@/redesign/components";
import { pct } from "@/lib/format";

const LOGO_SRC = "/brand/logo-horizontal-gold.png"; // official logo, gold version for dark backgrounds

export function ChildSelector({ onBack }: { onBack: () => void }) {
  const { data: children, isLoading, isError } = useParentChildren();
  const { setActiveChild } = useParentContext();

  return (
    <div className="fixed inset-0 z-[60] flex flex-col items-center overflow-auto bg-deeper px-4 py-10 text-gold-50">
      <div
        aria-hidden
        className="pointer-events-none fixed inset-0 bg-[url(/brand/pattern-horizontal.svg)] bg-[length:150px] opacity-[0.06]"
      />
      <div
        aria-hidden
        className="pointer-events-none fixed inset-x-0 top-0 h-[60%] bg-[radial-gradient(55%_60%_at_50%_20%,var(--nd-deep-glow),transparent)]"
      />

      <div className="relative my-auto flex w-full max-w-3xl flex-col items-center gap-8">
        <div className="flex flex-col items-center gap-3 text-center">
          <img src={LOGO_SRC} alt="جمعية تحفيظ القرآن بالعماير" className="h-16 w-auto" />
          <h1 className="mt-2 text-2xl font-extrabold">الجمعية الخيرية لتحفيظ القرآن</h1>
          <p className="text-sm text-gold-50/70">اختر ابنك لمتابعة أدائه</p>
        </div>

        {isLoading && <NdLoader tone="gold" />}
        {isError && (
          <p className="text-center text-sm text-gold-50/90">
            فشل تحميل قائمة الأبناء. تحقق من الاتصال وأعد المحاولة.
          </p>
        )}
        {children && children.length === 0 && (
          <p className="text-sm text-gold-50/80">لا يوجد طلاب مرتبطون بحسابك.</p>
        )}

        <div className="flex w-full flex-wrap justify-center gap-4 [&>button]:w-full [&>button]:sm:w-[calc(50%-0.5rem)] [&>button]:lg:w-[calc(33.333%-0.7rem)]">
          {(children ?? []).map((child: ParentChild) => {
            const track = typeof child.track === "object" ? child.track : undefined;
            const masjid =
              track?.masjid && typeof track.masjid === "object" ? track.masjid.name : undefined;
            const halqa = track?.title ? splitHalqaTitle(track.title, masjid).name : undefined;
            const initials = child.name.trim().charAt(0);
            return (
              <button
                key={child._id}
                type="button"
                onClick={() => setActiveChild(child)}
                className="group flex flex-col items-center gap-2 rounded-3xl border border-gold-400/25 bg-white/[0.05] px-5 py-7 text-center transition-[transform,background,border-color] duration-300 hover:-translate-y-1 hover:border-gold-400 hover:bg-gold-400/10 focus-visible:outline-2 focus-visible:outline-gold-400"
              >
                <span className="grid size-16 place-items-center rounded-full bg-gold-400/15 text-2xl font-extrabold text-gold-200 transition-colors group-hover:bg-gold-400 group-hover:text-burgundy-950">
                  {initials}
                </span>
                <b className="mt-1 text-base font-extrabold">{child.name}</b>
                {child.path && (
                  <span className="rounded-full bg-white/10 px-3 py-1 text-xs text-gold-200">
                    {child.path}
                  </span>
                )}
                {halqa && (
                  <span className="flex items-center gap-1 text-xs text-gold-50/75">
                    <i className="ti ti-building-mosque" aria-hidden /> {halqa}
                    {masjid ? ` · ${masjid}` : ""}
                  </span>
                )}
                <span className="mt-1 text-xs text-gold-50/60">
                  الحضور{" "}
                  <b className="font-extrabold text-gold-200 tabular-nums">
                    {pct(child.attendancePct ?? 0)}
                  </b>
                </span>
                <span className="mt-2 inline-flex items-center gap-1 text-xs font-bold text-gold-300 opacity-0 transition-opacity group-hover:opacity-100">
                  متابعة <i className="ti ti-arrow-left" aria-hidden />
                </span>
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={onBack}
          className="inline-flex h-10 items-center gap-2 rounded-xl border border-gold-400/35 px-5 text-sm font-bold text-gold-100 transition-colors hover:bg-white/10"
        >
          <i className="ti ti-arrow-right" aria-hidden />
          العودة للبوابات
        </button>
      </div>
    </div>
  );
}
