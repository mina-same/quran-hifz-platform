import { NdSegmented } from "@/redesign/components";

/** Segmented control used to scope report widgets to a cohort — new design. */
export function ScopeTabs({
  options,
  value,
  onChange,
}: {
  options: { value: string; label: string; icon?: string }[];
  value: string;
  onChange: (v: string) => void;
}) {
  return <NdSegmented options={options} value={value} onChange={onChange} />;
}
