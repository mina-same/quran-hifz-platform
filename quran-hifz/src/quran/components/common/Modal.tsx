import type { ReactNode } from "react";
import { NdModal } from "@/redesign/components";

/** Dialog — new design (shadcn Dialog: Esc and outside click close it, focus returns to the trigger). Same props as before. */
export function Modal({
  open,
  onClose,
  title,
  children,
  maxWidth = 480,
  footer,
}: {
  open: boolean;
  onClose: () => void;
  title?: ReactNode;
  children: ReactNode;
  maxWidth?: number;
  footer?: ReactNode;
}) {
  return (
    <NdModal open={open} onClose={onClose} title={title} maxWidth={maxWidth} footer={footer}>
      {children}
    </NdModal>
  );
}
