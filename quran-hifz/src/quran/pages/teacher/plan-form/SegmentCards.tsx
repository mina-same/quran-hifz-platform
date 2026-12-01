import type { PlanForm } from "./usePlanForm";
import { Card } from "../../../components/common/Card";
import { DaysOfWeekPicker } from "../../../components/common/DaysOfWeekPicker";
import { SurahPointFields } from "../../../components/common/SurahRangePicker";
import { countRangeAyahs, pageRangeOfAyahRange } from "../../../lib/quranRange";

export function SegmentCards({ form, updateSegment }: Pick<PlanForm, "form" | "updateSegment">) {
  return (
    <>
      {/* ── One card per selected type: its own days and range. حفظ and مراجعة
             may now share the same weekday — each segment's days are picked
             independently, with no cross-segment restriction. ── */}
      {form.segments.map((seg) => {
        const segPages = pageRangeOfAyahRange(seg.rangeStart, seg.rangeEnd);
        const segReversed =
          seg.rangeStart.surahNumber > seg.rangeEnd.surahNumber ||
          (seg.rangeStart.surahNumber === seg.rangeEnd.surahNumber &&
            seg.rangeStart.ayah > seg.rangeEnd.ayah);
        return (
          <Card key={seg.type} icon="ti-target" title={seg.type}>
            <div style={{ fontSize: 11, color: "var(--text3)", fontWeight: 700, marginBottom: 8 }}>
              الأيام
            </div>
            <DaysOfWeekPicker
              value={seg.days}
              onChange={(days) => updateSegment(seg.type, { days })}
            />

            {!form.openWard && (
              <div
                style={{
                  marginTop: 18,
                  paddingTop: 16,
                  borderTop: "1px solid var(--border)",
                  display: "flex",
                  flexDirection: "column",
                  gap: 12,
                }}
              >
                <div style={{ fontSize: 11, color: "var(--text3)", fontWeight: 700 }}>
                  نطاق {seg.type} (من - إلى)
                </div>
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
                <div
                  style={{
                    borderRadius: 10,
                    padding: "10px 12px",
                    background: "var(--cream)",
                    fontSize: 13,
                    color: "var(--text2)",
                  }}
                >
                  عدد الآيات: {countRangeAyahs(seg.rangeStart, seg.rangeEnd)} — عدد الصفحات:{" "}
                  {segPages.pageCount} (صفحة {segPages.pageStart}
                  {segPages.pageEnd !== segPages.pageStart ? ` إلى ${segPages.pageEnd}` : ""})
                  {segReversed && (
                    <div style={{ marginTop: 6, color: "#92400e", fontWeight: 600 }}>
                      <i className="ti ti-arrow-back-up" style={{ marginLeft: 4 }} />
                      نطاق بالعكس — من نهاية المصحف نحو البداية.
                    </div>
                  )}
                </div>
              </div>
            )}
          </Card>
        );
      })}
    </>
  );
}
