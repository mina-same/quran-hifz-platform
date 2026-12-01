import { useEffect, useState } from "react";
import { usePortal } from "../../context/PortalContext";
import { useTopbar } from "../../context/useTopbar";
import { useTracks } from "../../api/tracks";
import { DailyReportComposer } from "../../components/common/DailyReportComposer";
import { Alert } from "../../components/common/Alert";
import { NdButton, NdCombobox } from "@/redesign/components";
import { shiftDay, todayKey } from "../../lib/dailyReport";

/** «التقرير اليومي» — pick a halqa + day, then edit and send its report. */
export function TeacherDailyReport() {
  const { user, showPage } = usePortal();
  const teacherId = user?.role === "teacher" ? (user?.profileId as string | undefined) : undefined;
  const { data: tracks = [], isLoading: loadingTracks } = useTracks(undefined, teacherId);
  const [trackId, setTrackId] = useState<string>("");
  const [date, setDate] = useState(todayKey());
  const today = todayKey();

  useEffect(() => {
    if (!trackId && tracks.length) setTrackId(tracks[0]._id);
  }, [tracks, trackId]);

  useTopbar("ti-report", "التقرير اليومي للحلقة");

  if (!loadingTracks && tracks.length === 0) {
    return <Alert tone="info">لا توجد حلقات مرتبطة بحسابك بعد.</Alert>;
  }

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-end gap-4 rounded-2xl border border-border bg-card p-5">
        <label className="flex w-full min-w-0 flex-col gap-1.5 text-[12.5px] font-bold text-muted-foreground sm:w-auto">
          <span>الحلقة</span>
          <NdCombobox
            aria-label="الحلقة"
            className="text-foreground sm:min-w-[220px]"
            value={trackId}
            onChange={(v) => setTrackId(v)}
            options={tracks.map((t) => ({ value: t._id, label: t.title }))}
          />
        </label>
        <label className="flex w-full min-w-0 flex-col gap-1.5 text-[12.5px] font-bold text-muted-foreground sm:w-auto">
          <span>التاريخ</span>
          <div className="flex items-center gap-1.5">
            <NdButton variant="outline" iconOnly icon="ti-chevron-right" className="shrink-0" onClick={() => setDate(shiftDay(date, -1))} aria-label="اليوم السابق" />
            <input className="form-input min-w-0 flex-1 sm:w-40 sm:flex-none" type="date" value={date} max={today} onChange={(e) => e.target.value && setDate(e.target.value)} />
            <NdButton variant="outline" iconOnly icon="ti-chevron-left" className="shrink-0" onClick={() => setDate(shiftDay(date, 1))} disabled={date >= today} aria-label="اليوم التالي" />
          </div>
        </label>
      </div>

      {trackId && <DailyReportComposer key={`${trackId}:${date}`} trackId={trackId} date={date} onGoRecord={() => showPage("attendance")} />}
    </div>
  );
}
