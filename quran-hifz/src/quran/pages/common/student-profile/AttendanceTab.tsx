import { useMemo } from "react";
import type { EvaluationRecord } from "../../../api/evaluations";
import { todayKey, shiftDay } from "../../../lib/dailyReport";
import {
  NdAttendanceCalendar,
  NdCard,
  NdEmpty,
  NdStatsRow,
  type NdAttendanceDay,
} from "@/redesign/components";
import { toAr } from "@/lib/format";
import { summarizeEvaluations } from "./profileStats";

const WINDOW_DAYS = 60;

/** Last ~60 days of attendanceStatus from the student's evaluations. One
 * student per day: present 1/1 or 0/1; excused days are left out (off). */
export function AttendanceTab({ evaluations }: { evaluations: EvaluationRecord[] }) {
  const today = todayKey();
  const recent = useMemo(() => {
    const from = shiftDay(today, -WINDOW_DAYS);
    return evaluations.filter((e) => e.date.slice(0, 10) >= from);
  }, [evaluations, today]);
  const days: NdAttendanceDay[] = useMemo(
    () =>
      recent.map((e) => ({
        date: e.date.slice(0, 10),
        present: e.attendanceStatus === "حاضر" ? 1 : 0,
        total: 1,
        off: e.attendanceStatus === "مستأذن",
      })),
    [recent],
  );
  const s = summarizeEvaluations(recent);
  const absenceRate =
    s.present + s.absent ? Math.round((s.absent / (s.present + s.absent)) * 100) : 0;

  if (recent.length === 0) {
    return (
      <NdEmpty icon="ti-calendar-off">لا توجد سجلات حضور في آخر {toAr(WINDOW_DAYS)} يومًا</NdEmpty>
    );
  }
  return (
    <div className="grid gap-4">
      <NdStatsRow
        items={[
          { num: toAr(s.present), label: "حاضر", icon: "ti-circle-check", variant: "success" },
          { num: toAr(s.absent), label: "غائب", icon: "ti-circle-x", variant: "danger" },
          { num: toAr(s.excused), label: "مستأذن", icon: "ti-clock-pause", variant: "gold" },
          {
            num: `${toAr(absenceRate)}٪`,
            label: "نسبة الغياب",
            icon: "ti-percentage",
            variant: "info",
          },
        ]}
      />
      <NdCard icon="ti-calendar-stats" title={`خريطة الحضور — آخر ${toAr(WINDOW_DAYS)} يومًا`}>
        <div className="p-3 sm:p-4">
          <NdAttendanceCalendar days={days} today={today} />
        </div>
      </NdCard>
    </div>
  );
}
