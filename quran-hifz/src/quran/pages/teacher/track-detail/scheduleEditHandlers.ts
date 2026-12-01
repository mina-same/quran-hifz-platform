import { toast } from "sonner";
import {
  type useGenerateSchedule,
  type useUpdateScheduleEntry,
  type RangePoint,
  type ScheduleEntry,
  type QuranPlan,
} from "../../../api/quran-plans";
import { type Dispatch, type SetStateAction } from "react";

/* ─── plan-schedule day-edit handlers of TeacherTrackDetail ─── */
export function createScheduleEditHandlers({
  openPlanSection,
  setOpenPlanSection,
  linkedPlan,
  generateSchedule,
  updateScheduleEntry,
  editingDay,
  setEditingDay,
  dayRangeStart,
  setDayRangeStart,
  dayRangeEnd,
  setDayRangeEnd,
  dayPageStart,
  setDayPageStart,
  dayPageEnd,
  setDayPageEnd,
  dayJuz,
  setDayJuz,
  setDayError,
}: {
  openPlanSection: "link" | "schedule" | null;
  setOpenPlanSection: Dispatch<SetStateAction<"link" | "schedule" | null>>;
  linkedPlan: QuranPlan | undefined;
  generateSchedule: ReturnType<typeof useGenerateSchedule>;
  updateScheduleEntry: ReturnType<typeof useUpdateScheduleEntry>;
  editingDay: ScheduleEntry | null;
  setEditingDay: Dispatch<SetStateAction<ScheduleEntry | null>>;
  dayRangeStart: RangePoint;
  setDayRangeStart: Dispatch<SetStateAction<RangePoint>>;
  dayRangeEnd: RangePoint;
  setDayRangeEnd: Dispatch<SetStateAction<RangePoint>>;
  dayPageStart: number;
  setDayPageStart: Dispatch<SetStateAction<number>>;
  dayPageEnd: number;
  setDayPageEnd: Dispatch<SetStateAction<number>>;
  dayJuz: number;
  setDayJuz: Dispatch<SetStateAction<number>>;
  setDayError: Dispatch<SetStateAction<string>>;
}) {
  // True while the day-edit panel is open and its fields differ from the day
  // it was opened with — i.e. there's something that would be silently lost
  // by switching tabs/sections, editing a different day, or regenerating.
  function isDayEditDirty(): boolean {
    if (!editingDay) return false;
    return (
      dayRangeStart.surahNumber !== editingDay.surahStart ||
      dayRangeStart.ayah !== editingDay.ayahStart ||
      dayRangeEnd.surahNumber !== editingDay.surahEnd ||
      dayRangeEnd.ayah !== editingDay.ayahEnd ||
      dayPageStart !== editingDay.pageStart ||
      dayPageEnd !== editingDay.pageEnd ||
      dayJuz !== editingDay.juz
    );
  }
  /** Asks for confirmation before discarding an in-progress, unsaved day edit.
   * Returns true when it's safe to proceed (nothing to lose, or the teacher
   * confirmed discarding it). */
  function guardDiscardDayEdit(): boolean {
    if (!isDayEditDirty()) return true;
    return window.confirm(
      "لديك تعديل غير محفوظ على توزيع أحد الأيام — سيتم فقده إذا واصلت. هل تريد تجاهل التعديل والمتابعة؟",
    );
  }

  // First time anyone opens the schedule table, freeze it into the DB
  // automatically so it's a real record from that point on (see
  // generateSchedule in quran-plan.controller.ts).
  function handleScheduleToggle() {
    if (!guardDiscardDayEdit()) return;
    const opening = openPlanSection !== "schedule";
    setOpenPlanSection(opening ? "schedule" : null);
    setEditingDay(null);
    if (opening && linkedPlan && !linkedPlan.scheduleIsPersisted) {
      generateSchedule.mutate(linkedPlan._id, {
        onError: (e) => toast.error((e as Error).message),
      });
    }
  }

  function startEditDay(entry: ScheduleEntry) {
    if (editingDay?.occurrenceIndex === entry.occurrenceIndex) return;
    if (!guardDiscardDayEdit()) return;
    setEditingDay(entry);
    setDayRangeStart({ surahNumber: entry.surahStart, ayah: entry.ayahStart });
    setDayRangeEnd({ surahNumber: entry.surahEnd, ayah: entry.ayahEnd });
    setDayPageStart(entry.pageStart);
    setDayPageEnd(entry.pageEnd);
    setDayJuz(entry.juz);
    setDayError("");
  }

  function handleRegenerateSchedule() {
    if (!linkedPlan || !guardDiscardDayEdit()) return;
    setEditingDay(null);
    generateSchedule.mutate(linkedPlan._id, { onError: (e) => toast.error((e as Error).message) });
  }

  async function saveEditDay() {
    if (!linkedPlan || !editingDay) return;
    const startsBeforeEnd =
      dayRangeStart.surahNumber < dayRangeEnd.surahNumber ||
      (dayRangeStart.surahNumber === dayRangeEnd.surahNumber &&
        dayRangeStart.ayah <= dayRangeEnd.ayah);
    if (!startsBeforeEnd) {
      setDayError("نقطة البداية يجب أن تسبق نقطة النهاية");
      return;
    }
    if (dayPageStart > dayPageEnd) {
      setDayError("صفحة البداية يجب أن تسبق صفحة النهاية");
      return;
    }
    setDayError("");
    try {
      await updateScheduleEntry.mutateAsync({
        id: linkedPlan._id,
        occurrenceIndex: editingDay.occurrenceIndex,
        surahStart: dayRangeStart.surahNumber,
        ayahStart: dayRangeStart.ayah,
        surahEnd: dayRangeEnd.surahNumber,
        ayahEnd: dayRangeEnd.ayah,
        pageStart: dayPageStart,
        pageEnd: dayPageEnd,
        juz: dayJuz,
      });
      setEditingDay(null);
    } catch (e) {
      setDayError((e as Error).message);
    }
  }

  return {
    isDayEditDirty,
    guardDiscardDayEdit,
    handleScheduleToggle,
    startEditDay,
    handleRegenerateSchedule,
    saveEditDay,
  };
}
