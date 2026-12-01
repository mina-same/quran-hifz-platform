import { NdStatsRow } from "@/redesign/components";

export type Stat = {
  num: string;
  label: string;
  icon: string;
  variant?: "" | "gold" | "blue" | "red";
};

/** Row of stat tiles — new design. */
export function StatsRow({ items }: { items: Stat[] }) {
  return <NdStatsRow items={items} />;
}
