import { NdSurahPoint, type NdRangePoint } from "@/redesign/components";

export type RangePoint = NdRangePoint;

/** Surah + ayah selectors for one end of a range — new design. */
export function SurahPointFields(props: { label: string; value: RangePoint; onChange: (v: RangePoint) => void }) {
  return <NdSurahPoint {...props} />;
}
