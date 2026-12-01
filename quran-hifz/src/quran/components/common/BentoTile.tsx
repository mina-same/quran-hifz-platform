import type { ReactNode } from "react";
import { NdBentoTile } from "@/redesign/components";

/** Bento-grid tile — new design. Same props as before (`span`, `tall`, `badge`). */
export function BentoTile(props: {
  label?: ReactNode;
  icon?: string;
  span?: "2" | "4";
  tall?: boolean;
  badge?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return <NdBentoTile {...props} />;
}
