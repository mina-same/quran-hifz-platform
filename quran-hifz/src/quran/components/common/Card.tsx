import type { ReactNode, CSSProperties } from "react";
import { NdCard } from "@/redesign/components";

/** Section card — new design. Same props as before. */
export function Card({
  title,
  icon,
  headerExtra,
  children,
  style,
  className,
}: {
  title?: ReactNode;
  icon?: string;
  headerExtra?: ReactNode;
  children: ReactNode;
  style?: CSSProperties;
  className?: string;
}) {
  return (
    <NdCard title={title} icon={icon} headerExtra={headerExtra} style={style} className={className}>
      {children}
    </NdCard>
  );
}
