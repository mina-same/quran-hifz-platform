import type { ReactNode, CSSProperties } from "react";
import { NdInfoRow } from "@/redesign/components";

/** Label / value row — new design. */
export function HalqaRow({ label, value, valueStyle }: { label: ReactNode; value: ReactNode; valueStyle?: CSSProperties }) {
  return <NdInfoRow label={label} value={value} valueStyle={valueStyle} />;
}
