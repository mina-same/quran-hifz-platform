import { NdProgress } from "@/redesign/components";

/** Progress bar — new design. `variant` keeps its old free-form values: "gold" → gold, "red"/"danger" → danger, "green"/"success" → success, anything else → brand. */
export function ProgressBar({ pct, variant }: { pct: number; variant?: string }) {
  const v = variant === "gold" ? "gold" : variant === "red" || variant === "danger" ? "danger" : variant === "green" || variant === "success" ? "success" : "brand";
  return <NdProgress pct={pct} variant={v} />;
}
