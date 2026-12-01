import type { ReactNode, CSSProperties } from "react";
import { NdAlert } from "@/redesign/components";

type Tone = "info" | "success" | "warning" | "danger";

/** Inline alert — new design. Same props as before. */
export function Alert({ tone, icon, children, style }: { tone: Tone; icon?: string; children: ReactNode; style?: CSSProperties }) {
  return <NdAlert tone={tone} icon={icon} style={style}>{children}</NdAlert>;
}
