import type { ReactNode } from "react";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";

/** Left side-sheet form layout (RTL): header, scrolling body, sticky footer. */
export function FormSheet({
  open,
  onOpenChange,
  title,
  children,
  footer,
  wide,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: ReactNode;
  children: ReactNode;
  footer: ReactNode;
  /** Wider panel for long forms (e.g. a track). */
  wide?: boolean;
}) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="left"
        dir="rtl"
        className={`flex w-full flex-col gap-0 p-0 ${wide ? "sm:max-w-xl" : "sm:max-w-md"} [&>button:first-child]:right-auto [&>button:first-child]:left-3 [&>button:first-child]:top-3 [&>button:first-child]:grid [&>button:first-child]:size-11 [&>button:first-child]:place-items-center`}
      >
        <SheetHeader className="border-b border-border px-5 py-4 pe-16 text-start sm:text-start">
          <SheetTitle className="text-lg font-extrabold">{title}</SheetTitle>
        </SheetHeader>

        <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto px-5 py-5">
          {children}
        </div>

        <div className="flex gap-2.5 border-t border-border bg-surface-2 px-5 py-4">{footer}</div>
      </SheetContent>
    </Sheet>
  );
}
