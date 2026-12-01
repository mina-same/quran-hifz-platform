import { useMemo } from "react";
import type { EvaluationRecord } from "../../../api/evaluations";
import type { computeJuzRows } from "../../../components/common/StudentReportPanel";
import {
  NdAreaTrend,
  NdCard,
  NdEmpty,
  NdSkillRadar,
  NdTimeline,
  type NdTimelineItem,
} from "@/redesign/components";
import { JuzGrid } from "./JuzGrid";
import { ATT_TONE, dayLabel, num, radarFrom } from "./profileStats";

export function OverviewTab({
  juzRows,
  evaluations,
}: {
  juzRows: ReturnType<typeof computeJuzRows>;
  evaluations: EvaluationRecord[];
}) {
  const trend = useMemo(
    () => evaluations.slice(-30).map((e) => ({ date: dayLabel(e.date, false), total: e.total })),
    [evaluations],
  );
  const radar = useMemo(() => radarFrom(evaluations), [evaluations]);
  const recent: NdTimelineItem[] = useMemo(
    () =>
      evaluations
        .slice(-6)
        .reverse()
        .map((e) => ({
          id: e._id,
          icon:
            e.attendanceStatus === "حاضر"
              ? "ti-circle-check"
              : e.attendanceStatus === "غائب"
                ? "ti-circle-x"
                : "ti-clock-pause",
          tone: ATT_TONE[e.attendanceStatus],
          title: `${e.attendanceStatus} — ${num(e.total)}/${num(e.totalMax ?? 10)}`,
          meta: dayLabel(e.date),
          body: e.note || undefined,
        })),
    [evaluations],
  );

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <NdCard icon="ti-book-2" title="خريطة الأجزاء" className="lg:col-span-2">
        <div className="p-4 sm:p-5">
          <JuzGrid rows={juzRows} />
        </div>
      </NdCard>
      <NdCard icon="ti-chart-area-line" title="تطور الدرجات">
        <div className="p-3 sm:p-4">
          {trend.length ? (
            <NdAreaTrend data={trend} xKey="date" yKey="total" label="الدرجة" domain={[0, 10]} />
          ) : (
            <NdEmpty icon="ti-chart-line">لا توجد تقييمات بعد</NdEmpty>
          )}
        </div>
      </NdCard>
      <NdCard icon="ti-chart-radar" title="المهارات">
        <div className="p-3 sm:p-4">
          {radar.length ? (
            <NdSkillRadar data={radar} />
          ) : (
            <NdEmpty icon="ti-chart-radar">لا توجد تقييمات بعد</NdEmpty>
          )}
        </div>
      </NdCard>
      <NdCard icon="ti-history" title="آخر النشاطات" className="lg:col-span-2">
        <div className="p-4 sm:p-5">
          {recent.length ? (
            <NdTimeline items={recent} />
          ) : (
            <NdEmpty icon="ti-history">لا يوجد نشاط بعد</NdEmpty>
          )}
        </div>
      </NdCard>
    </div>
  );
}
