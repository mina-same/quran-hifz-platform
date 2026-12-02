import type { PlanForm } from "./usePlanForm";
import { toAr } from "../../../../lib/format";
import { Card } from "../../../components/common/Card";
import { DaysOfWeekPicker } from "../../../components/common/DaysOfWeekPicker";
import { SurahPointFields } from "../../../components/common/SurahRangePicker";
import { countRangeAyahs, pageRangeOfAyahRange } from "../../../lib/quranRange";
import { NdBadge, Ti } from "@/redesign/components";

export function SegmentCards({ form, updateSegment }: Pick<PlanForm, "form" | "updateSegment">) {
  return (
    <>
      {/* One card per selected type: its own days and range. حفظ and مراجعة
          may share the same weekday — each segment's days are picked
          independently, with no cross-segment restriction. */}
      {form.segments.map((seg) => {
        const segPages = pageRangeOfAyahRange(seg.rangeStart, seg.rangeEnd);
        const segReversed =
          seg.rangeStart.surahNumber > seg.rangeEnd.surahNumber ||
          (seg.rangeStart.surahNumber === seg.rangeEnd.surahNumber &&
            seg.rangeStart.ayah > seg.rangeEnd.ayah);
        return (
          <Card
            key={seg.type}
            icon={seg.type === "مراجعة" ? "ti-refresh" : "ti-book-2"}
            title={seg.type}
            headerExtra={
              <NdBadge tone={seg.days.length ? "neutral" : "danger"} dot={false}>
                {seg.days.length ? `${toAr(seg.days.length)} أيام في الأسبوع` : "لم تُحدَّد الأيام"}
              </NdBadge>
            }
          >
            <div className="flex flex-col gap-5">
              <div className="flex flex-col gap-2">
                <span className="text-[13px] font-bold">أيام {seg.type}</span>
                <DaysOfWeekPicker value={seg.days} onChange={(days) => updateSegment(seg.type, { days })} />
              </div>

              {!form.openWard && (
                <div className="flex flex-col gap-3 border-t border-border pt-5">
                  <span className="text-[13px] font-bold">نطاق {seg.type} (من - إلى)</span>
                  <div className="flex flex-col gap-3">
                    <SurahPointFields
                      label="من"
                      value={seg.rangeStart}
                      onChange={(v) => updateSegment(seg.type, { rangeStart: v })}
                    />
                    <SurahPointFields
                      label="إلى"
                      value={seg.rangeEnd}
                      onChange={(v) => updateSegment(seg.type, { rangeEnd: v })}
                    />
                  </div>
                  <div className="flex flex-wrap gap-x-5 gap-y-1 rounded-xl bg-surface-2 px-4 py-3 text-[13px] text-muted-foreground">
                    <span>
                      عدد الآيات: <b className="text-foreground">{toAr(countRangeAyahs(seg.rangeStart, seg.rangeEnd))}</b>
                    </span>
                    <span>
                      عدد الصفحات: <b className="text-foreground">{toAr(segPages.pageCount)}</b> (صفحة {toAr(segPages.pageStart)}
                      {segPages.pageEnd !== segPages.pageStart ? ` إلى ${toAr(segPages.pageEnd)}` : ""})
                    </span>
                    {segReversed && (
                      <span className="flex w-full items-center gap-1.5 font-bold text-warning">
                        <Ti name="ti-arrow-back-up" />
                        نطاق بالعكس — من نهاية المصحف نحو البداية.
                      </span>
                    )}
                  </div>
                </div>
              )}
            </div>
          </Card>
        );
      })}
    </>
  );
}
