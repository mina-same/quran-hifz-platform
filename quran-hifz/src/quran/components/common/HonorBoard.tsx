import { NdHonorBoard } from "@/redesign/components";

export type HonorRow = { id: string; name: string; subtitle?: string; display: string };

/** Podium for the top three — new design (arch-shaped steps). */
export function HonorBoard(props: { rows: HonorRow[]; emptyText?: string }) {
  return <NdHonorBoard {...props} />;
}
