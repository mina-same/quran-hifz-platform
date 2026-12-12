import { useEffect, useState } from "react";

/** Bump the version to show the tour again after the next round of changes. */
const KEY = "qh_whats_new_2026_12b";
const EVENT = "qh:whats-new-seen";
const keyOf = (userId: string) => `${KEY}:${userId}`;

/** True when this user hasn't seen the current tour on this browser. */
export function shouldShowWhatsNew(userId?: string): boolean {
  if (!userId || typeof window === "undefined") return false;
  try {
    return localStorage.getItem(keyOf(userId)) !== "1";
  } catch {
    return false;
  }
}

/** Remember the tour as seen and tell listeners (e.g. the sidebar's «جديد» dot). */
export function markWhatsNewSeen(userId: string): void {
  try {
    localStorage.setItem(keyOf(userId), "1");
  } catch {
    /* private mode: the tour just shows again next time */
  }
  window.dispatchEvent(new Event(EVENT));
}

/** Live «seen» flag for this user; updates when the tour is closed. */
export function useWhatsNewSeen(userId?: string): boolean {
  const [seen, setSeen] = useState(() => !shouldShowWhatsNew(userId));
  useEffect(() => {
    setSeen(!shouldShowWhatsNew(userId));
    const on = () => setSeen(!shouldShowWhatsNew(userId));
    window.addEventListener(EVENT, on);
    return () => window.removeEventListener(EVENT, on);
  }, [userId]);
  return seen;
}
