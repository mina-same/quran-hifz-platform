import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { usePortal } from "../../../context/PortalContext";
import { STUDENT_PROFILE_ID_KEY } from "../../../api/students";

/** A student's name rendered as a link to their profile page. The id is handed
 * off via sessionStorage (the hash router has no per-page params). */
export function StudentNameLink({
  id,
  children,
  className,
}: {
  id: string;
  children: ReactNode;
  className?: string;
}) {
  const { showPage } = usePortal();
  return (
    <button
      type="button"
      onClick={() => {
        sessionStorage.setItem(STUDENT_PROFILE_ID_KEY, id);
        showPage("studentprofile");
      }}
      className={cn(
        "inline-flex min-h-11 max-w-full items-center text-start font-bold text-foreground underline-offset-4 hover:text-primary hover:underline focus-visible:underline focus-visible:outline-none",
        className,
      )}
    >
      {children}
    </button>
  );
}
