import { NdDonut } from "@/redesign/components";

export type DonutSlice = { name: string; value: number; color: string };

/** Donut chart with centred label and legend — new design (shadcn Chart). Colours accept CSS var() strings. */
export function Donut(props: {
  data: DonutSlice[];
  centerNum?: string;
  centerSub?: string;
  size?: number;
  emptyText?: string;
  showLegend?: boolean;
}) {
  return <NdDonut {...props} />;
}
