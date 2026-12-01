import { NdDaysPicker, ND_WEEK_DAYS } from "@/redesign/components";

export const WEEK_DAYS = ND_WEEK_DAYS;

/** Weekday chips — new design. Days another plan type owns are shown but not selectable. */
export function DaysOfWeekPicker(props: { value: string[]; onChange: (days: string[]) => void; disabledDays?: string[] }) {
  return <NdDaysPicker {...props} />;
}
