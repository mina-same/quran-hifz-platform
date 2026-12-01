import type { BadgeTone } from "./Badge";
import { NdLeaderboard } from "@/redesign/components";

export type LeaderRow = {
  id: string;
  name: string;
  subtitle?: string;
  /** 0–100 used to fill the meter */
  meter: number;
  /** value shown next to the meter (already-formatted string) */
  display: string;
  /** optional reason badge (used on the watchlist) */
  reason?: { tone: BadgeTone; text: string };
};

/** Ranked list of students — new design. `variant="watch"` shows the alert style and reason badge. */
export function Leaderboard(props: { rows: LeaderRow[]; variant?: "leader" | "watch"; emptyText?: string; emptyIcon?: string }) {
  return <NdLeaderboard {...props} />;
}
