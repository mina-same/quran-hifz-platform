import type { PlanForm } from "./usePlanForm";
import { Card } from "../../../components/common/Card";
import { Badge } from "../../../components/common/Badge";
import { Pagination } from "../../../components/common/Pagination";
import { SortTh } from "../../../components/common/TableTools";
import { surahName } from "../../../lib/quranRange";
import { fmtDate } from "./helpers";
import { toAr } from "../../../../lib/format";
import { NdAlert, Ti } from "@/redesign/components";

export function SchedulePreviewCard({
  form,
  schedulePreview,
  openPreview,
  previewTbl,
  openPreviewTbl,
  previewShortfall,
  previewDayCount,
}: Pick<
  PlanForm,
  | "form"
  | "schedulePreview"
  | "openPreview"
  | "previewTbl"
  | "openPreviewTbl"
  | "previewShortfall"
  | "previewDayCount"
>) {
  return (
    <>
      {/* ── Live schedule preview ── */}
      <Card icon="ti-calendar-stats" title="التقسيمة اليومية (معاينة)">
        {form.openWard ? (
          openPreview.length === 0 ? (
            <p className="my-4 flex flex-col items-center gap-2 text-center text-[13px] text-muted-foreground">
              <Ti name="ti-calendar-search" className="text-2xl text-gold-ink" />
              اختر الأيام وتاريخ البداية والانتهاء لعرض أيام الخطة
            </p>
          ) : (
            <>
              <div className="mb-3 flex flex-wrap items-center gap-2 rounded-xl bg-surface-2 px-3 py-2.5 text-xs text-muted-foreground">
                <Ti name="ti-info-circle" className="text-brand" />
                <span>
                  عدد الأيام: <strong className="text-foreground">{toAr(previewDayCount)}</strong>
                </span>
                <span>· يُسجَّل ما يحفظه الطالب في كل حلقة</span>
              </div>
              <div className="tbl-wrap" style={{ maxHeight: 360, overflowY: "auto" }}>
                <table className="tbl">
                  <thead>
                    <tr>
                      <SortTh t={openPreviewTbl} k="idx">
                        #
                      </SortTh>
                      <SortTh t={openPreviewTbl} k="type">
                        النوع
                      </SortTh>
                      <SortTh t={openPreviewTbl} k="date">
                        التاريخ
                      </SortTh>
                      <th>الورد</th>
                    </tr>
                  </thead>
                  <tbody>
                    {openPreviewTbl.pageRows.map((s) => (
                      <tr key={`${s.type}-${s.occurrenceIndex}`}>
                        <td>{s.occurrenceIndex}</td>
                        <td>
                          <Badge tone={s.type === "مراجعة" ? "blue" : "brown"}>{s.type}</Badge>
                        </td>
                        <td>{fmtDate(s.date)}</td>
                        <td className="text-muted-foreground">يُسجَّل في الحلقة</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="tbl-pager">
                <Pagination
                  page={openPreviewTbl.page}
                  pageSize={openPreviewTbl.pageSize}
                  total={openPreviewTbl.total}
                  onChange={openPreviewTbl.setPage}
                />
              </div>
            </>
          )
        ) : schedulePreview.length === 0 ? (
          <p className="my-4 flex flex-col items-center gap-2 text-center text-[13px] text-muted-foreground">
            <Ti name="ti-calendar-search" className="text-2xl text-gold-ink" />
            اختر النطاق والأيام وتاريخ البداية والانتهاء لعرض تقسيمة الوِرد على الأيام
          </p>
        ) : (
          <>
            <div className="mb-3 flex flex-wrap items-center gap-2 rounded-xl bg-surface-2 px-3 py-2.5 text-xs text-muted-foreground">
                <Ti name="ti-info-circle" className="text-brand" />
              <span>
                عدد الأيام: <strong className="text-foreground">{toAr(previewDayCount)}</strong>
              </span>
              {form.segments.length > 1 && (
                <span>· {form.segments.map((sg) => sg.type).join("، ")}</span>
              )}
            </div>
            {previewShortfall && (
              <NdAlert tone="warning" title="المدة لا تكفي" style={{ marginBottom: 12 }}>
                عدد الأيام المطلوب أكبر من عدد صفحات النطاق — بعض الأيام لن يكون لها نصيب. قلّل عدد
                الأيام أو وسّع النطاق.
              </NdAlert>
            )}
            <div className="tbl-wrap" style={{ maxHeight: 360, overflowY: "auto" }}>
              <table className="tbl">
                <thead>
                  <tr>
                    <SortTh t={previewTbl} k="idx">
                      #
                    </SortTh>
                    <SortTh t={previewTbl} k="type">
                      النوع
                    </SortTh>
                    <SortTh t={previewTbl} k="date">
                      التاريخ
                    </SortTh>
                    <SortTh t={previewTbl} k="juz">
                      الجزء
                    </SortTh>
                    <th>من</th>
                    <th>إلى</th>
                    <SortTh t={previewTbl} k="pages">
                      الصفحات
                    </SortTh>
                  </tr>
                </thead>
                <tbody>
                  {/* occurrenceIndex restarts per segment, so a row's key
                      pairs it with the type. */}
                  {previewTbl.pageRows.map((s) => {
                    // For a reverse plan, show "من" as the point nearer the plan's
                    // start (rangeStart side) and "إلى" nearer its end — i.e. swap
                    // the natural low→high slice endpoints so the columns read in
                    // the plan's own direction, not mushaf order.
                    // Direction is a property of the segment, so it is resolved
                    // per row — مراجعة may run forward while حفظ runs backward.
                    const rowReversed = (() => {
                      const sg = form.segments.find((x) => x.type === s.type);
                      if (!sg) return false;
                      return (
                        sg.rangeStart.surahNumber > sg.rangeEnd.surahNumber ||
                        (sg.rangeStart.surahNumber === sg.rangeEnd.surahNumber &&
                          sg.rangeStart.ayah > sg.rangeEnd.ayah)
                      );
                    })();
                    const from = rowReversed
                      ? { surah: s.surahEnd, ayah: s.ayahEnd, page: s.pageEnd }
                      : { surah: s.surahStart, ayah: s.ayahStart, page: s.pageStart };
                    const to = rowReversed
                      ? { surah: s.surahStart, ayah: s.ayahStart, page: s.pageStart }
                      : { surah: s.surahEnd, ayah: s.ayahEnd, page: s.pageEnd };
                    return (
                      <tr key={`${s.type}-${s.occurrenceIndex}`}>
                        <td>{s.occurrenceIndex}</td>
                        <td>
                          <Badge tone={s.type === "مراجعة" ? "blue" : "brown"}>{s.type}</Badge>
                        </td>
                        <td>{fmtDate(s.date)}</td>
                        <td>
                          <Badge tone="green">جزء {s.juz}</Badge>
                        </td>
                        <td>
                          {surahName(from.surah)} : {from.ayah}
                        </td>
                        <td>
                          {surahName(to.surah)} : {to.ayah}
                        </td>
                        <td>{from.page === to.page ? from.page : `${from.page} - ${to.page}`}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <div className="tbl-pager">
              <Pagination
                page={previewTbl.page}
                pageSize={previewTbl.pageSize}
                total={previewTbl.total}
                onChange={previewTbl.setPage}
              />
            </div>
          </>
        )}
      </Card>
    </>
  );
}
