import { NdScoreInput } from "@/redesign/components";

/** A criterion's grade, typed — decimals allowed (2.5), clamped to 0..max, over-max shown in red. New design, same behaviour. */
export function ScoreInput(props: { value: number; max: number; onChange: (n: number) => void; disabled?: boolean; label: string }) {
  return <NdScoreInput {...props} />;
}
