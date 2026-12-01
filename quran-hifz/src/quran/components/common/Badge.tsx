import type { CSSProperties, ReactNode } from "react";
import { NdBadge } from "@/redesign/components";

export type BadgeTone = "green" | "gold" | "blue" | "red" | "brown" | "gray";

/** Status badge — new design (NdBadge maps these tone names to brand/status tones). */
export function Badge({ children, tone = "green", style }: { children?: ReactNode; tone?: BadgeTone; style?: CSSProperties }) {
  return <NdBadge tone={tone} style={style}>{children}</NdBadge>;
}
