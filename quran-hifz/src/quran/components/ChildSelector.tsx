import { useParentChildren } from "../api/parent";
import { useParentContext } from "../context/ParentContext";
import type { ParentChild } from "../api/parent";

const LOGO_SRC = "/brand/logo-horizontal-gold.png"; // official logo, gold version for dark backgrounds

export function ChildSelector({ onBack }: { onBack: () => void }) {
  const { data: children, isLoading, isError } = useParentChildren();
  const { setActiveChild } = useParentContext();

  return (
    <div className="fixed inset-0 z-[60] flex flex-col items-center overflow-auto bg-deeper px-4 py-10 text-gold-50">
      <div aria-hidden className="pointer-events-none fixed inset-0 bg-[url(/brand/pattern-horizontal.svg)] bg-[length:150px] opacity-[0.06]" />
      <div aria-hidden className="pointer-events-none fixed inset-x-0 top-0 h-[60%] bg-[radial-gradient(55%_60%_at_50%_20%,var(--nd-deep-glow),transparent)]" />

      <div className="relative my-auto flex w-full max-w-3xl flex-col items-center gap-8">
        <div className="flex flex-col items-center gap-3 text-center">
          <img src={LOGO_SRC} alt="جمعية تحفيظ القرآن بالعماير" className="h-16 w-auto" />
          <h1 className="mt-2 text-2xl font-extrabold">الجمعية الخيرية لتحفيظ القرآن</h1>
          <p className="text-sm text-gold-50/70">اختر ابنك لمتابعة أدائه</p>
        </div>

        {isLoading && (
          <p className="flex items-center gap-2 text-sm text-gold-50/80" role="status">
            <i className="ti ti-loader-2 animate-spin" aria-hidden />
            جارٍ التحميل...
          </p>
        )}
        {isError && <p className="text-center text-sm text-gold-50/90">فشل تحميل قائمة الأبناء. تحقق من الاتصال وأعد المحاولة.</p>}
        {children && children.length === 0 && <p className="text-sm text-gold-50/80">لا يوجد طلاب مرتبطون بحسابك.</p>}

        <div className="grid w-full grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {(children ?? []).map((child: ParentChild) => {
            const trackName = typeof child.track === "object" ? child.track.title : child.track;
            const initials = child.name.slice(0, 2);
            return (
              <button
                key={child._id}
                type="button"
                onClick={() => setActiveChild(child)}
                className="arch-top group flex flex-col items-center gap-2 rounded-b-2xl border border-gold-400/25 bg-white/[0.05] px-5 pt-10 pb-6 text-center transition-[transform,background,border-color] duration-300 hover:-translate-y-1 hover:border-gold-400 hover:bg-gold-400/10"
              >
                <span className="grid size-16 place-items-center rounded-full bg-gold-400/15 text-xl font-extrabold text-gold-200 transition-colors group-hover:bg-gold-400 group-hover:text-burgundy-950">
                  {initials}
                </span>
                <b className="mt-1 text-base font-extrabold">{child.name}</b>
                <span className="text-xs text-gold-50/70">{child.path}</span>
                <span className="mt-1 rounded-full bg-white/10 px-3 py-1 text-xs tabular-nums">
                  {child.progressPages} صفحة • {child.attendancePct}٪ حضور
                </span>
                <span className="text-xs text-gold-300/80">{trackName}</span>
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
