import { type Dispatch, type SetStateAction } from "react";
import { toast } from "sonner";
import { type TeachingContext } from "../../../components/common/ContextPicker";
import { planCoversStudent } from "../../../components/common/IndividualPlanPanel";
import {
  type ScheduleEntry,
  type RangePoint,
  type PlanType,
  type QuranPlan,
} from "../../../api/quran-plans";
import {
  useUpsertOpenWard,
  useDeleteOpenWard,
  type OpenWardType,
  type OpenWardEntry,
} from "../../../api/open-ward";
import { savedOpenWardTypes, type WardDirection } from "../../../lib/openWard";
import { openWardComplete, type OpenWardValue } from "../../../components/common/OpenWardPicker";
import { useBulkEvaluate, type BulkEvaluateRecord } from "../../../api/evaluations";
import { useRecordStudentOccurrence } from "../../../api/student-plan-progress";
import { dayDeltaAyahs } from "../../../lib/quranRange";
import { type StudentEval } from "./helpers";

export type SaveStudentCtx = {
  isFutureDay: boolean;
  selected: TeachingContext | null;
  evalFor: (studentId: string) => StudentEval;
  openPlan: boolean;
  linkedPlan: QuranPlan | undefined;
  openTypes: OpenWardType[];
  openWardFor: (studentId: string, type: OpenWardType) => OpenWardValue | undefined;
  setLastSavedId: Dispatch<SetStateAction<string | null>>;
  bulkEvaluate: ReturnType<typeof useBulkEvaluate>;
  teacherId: string | undefined;
  effectiveDate: string;
  openEntries: OpenWardEntry[];
  deleteOpenWard: ReturnType<typeof useDeleteOpenWard>;
  upsertOpenWard: ReturnType<typeof useUpsertOpenWard>;
  wardDirectionFor: (
    studentId: string,
    type: OpenWardType,
    withToday?: boolean,
  ) => WardDirection | undefined;
  setOpenWardEdits: Dispatch<SetStateAction<Record<string, OpenWardValue>>>;
  setWardDirEdits: Dispatch<SetStateAction<Record<string, WardDirection>>>;
  assignmentsForStudent: (studentId: string) => (ScheduleEntry & { type: PlanType })[];
  completedPointFor: (
    studentId: string,
    forAssignment: ScheduleEntry & { type: PlanType },
  ) => RangePoint;
  reversedForStudent: (studentId: string, type: PlanType) => boolean;
  recordOccurrence: ReturnType<typeof useRecordStudentOccurrence>;
};

export function createSaveStudent(ctx: SaveStudentCtx) {
  const {
    isFutureDay,
    selected,
    evalFor,
    openPlan,
    linkedPlan,
    openTypes,
    openWardFor,
    setLastSavedId,
    bulkEvaluate,
    teacherId,
    effectiveDate,
    openEntries,
    deleteOpenWard,
    upsertOpenWard,
    wardDirectionFor,
    setOpenWardEdits,
    setWardDirEdits,
    assignmentsForStudent,
    completedPointFor,
    reversedForStudent,
    recordOccurrence,
  } = ctx;
  function saveStudent(studentId: string, studentName: string) {
    if (isFutureDay || !selected) return;
    const e = evalFor(studentId);
    // Open-ward plan: a present student's day can't be saved until every type
    // due has a range or an explicit «لم يُسمِّع اليوم».
    if (
      openPlan &&
      e.attendanceStatus === "حاضر" &&
      linkedPlan &&
      planCoversStudent(linkedPlan, studentId)
    ) {
      const missing = openTypes.filter((t) => !openWardComplete(openWardFor(studentId, t)));
      if (missing.length > 0) {
        toast.error(
          `حدّد ما حفظه ${studentName} (${missing.join("، ")}) أو اختر «لم يُسمِّع اليوم»`,
        );
        return;
      }
    }
    const records: BulkEvaluateRecord[] = [
      {
        student: studentId,
        attendanceStatus: e.attendanceStatus,
        scores: e.scores,
      },
    ];
    setLastSavedId(studentId);
    const toastId = toast.loading("جاري حفظ الحضور والتقييم...");
    bulkEvaluate.mutate(
      {
        teacher: teacherId!,
        track: selected.id,
        date: effectiveDate,
        records,
      },
      {
        onSuccess: () => {
          if (openPlan && linkedPlan) {
            // An absent student has no ward record — the evaluation holds the
            // absence. A day first saved as present and then switched to absent
            // still carries its entries, so those are removed here.
            if (e.attendanceStatus !== "حاضر" && planCoversStudent(linkedPlan, studentId)) {
              const stale = savedOpenWardTypes(openEntries, studentId, effectiveDate);
              (async () => {
                for (const t of stale) {
                  try {
                    await deleteOpenWard.mutateAsync({
                      planId: linkedPlan._id,
                      studentId,
                      type: t,
                      date: effectiveDate,
                    });
                  } catch (err) {
                    toast.error(`${t} — ${studentName}: ${(err as Error).message}`, {
                      id: toastId,
                    });
                    return;
                  }
                }
                toast.success("تم الحفظ بنجاح", { id: toastId });
              })();
              return;
            }
            if (
              e.attendanceStatus !== "حاضر" ||
              openTypes.length === 0 ||
              !planCoversStudent(linkedPlan, studentId)
            ) {
              toast.success("تم الحفظ بنجاح", { id: toastId });
              return;
            }
            (async () => {
              for (const t of openTypes) {
                const v = openWardFor(studentId, t)!;
                try {
                  const res = await upsertOpenWard.mutateAsync({
                    planId: linkedPlan._id,
                    studentId,
                    type: t,
                    date: effectiveDate,
                    status: v.status,
                    ...(v.status === "recorded"
                      ? { from: v.from, to: v.to, direction: wardDirectionFor(studentId, t, true) }
                      : {}),
                  });
                  if (res.overlapWarning) {
                    toast.warning(`${t}: هذا المقطع أو جزء منه مسجَّل من قبل لـ ${studentName}`);
                  }
                } catch (err) {
                  // Leave the edits in place so the teacher can retry.
                  toast.error(`${t} — ${studentName}: ${(err as Error).message}`, { id: toastId });
                  return;
                }
              }
              setOpenWardEdits((prev) => {
                const next = { ...prev };
                for (const t of openTypes) delete next[`${studentId}::${t}`];
                return next;
              });
              setWardDirEdits((prev) => {
                const next = { ...prev };
                for (const t of openTypes) delete next[`${studentId}::${t}`];
                return next;
              });
              toast.success("تم حفظ الحضور والتقييم والورد", { id: toastId });
            })();
            return;
          }

          // Feed the day's outcome into each of the student's individual plan
          // overlays so an absence or a partial completion gets redistributed
          // across their remaining days — one `record` call per ward due today
          // (usually one, but up to two when حفظ/مراجعة share the weekday), only
          // meaningful when there's an assigned portion. The first (and, on a
          // normal single-type day, only) assignment resolves through the same
          // shared toast the save action started with; any further assignment
          // gets its own toast labeled by type, since more than one ward outcome
          // no longer fits in a single message.
          const studentAssignments =
            linkedPlan && planCoversStudent(linkedPlan, studentId)
              ? assignmentsForStudent(studentId)
              : [];
          if (!linkedPlan || studentAssignments.length === 0) {
            toast.success("تم الحفظ بنجاح", { id: toastId });
            return;
          }

          // Awaited sequentially (not fired in parallel via .forEach) so that
          // two never-before-seen-progress-doc assignments for the same
          // student (e.g. حفظ + مراجعة sharing this weekday) don't race the
          // server's findOne→create init path in the same tick.
          (async () => {
            for (let i = 0; i < studentAssignments.length; i++) {
              const studentAssignment = studentAssignments[i];
              const thisToastId = i === 0 ? toastId : toast.loading("جاري حفظ الحضور والتقييم...");
              const typeLabel = studentAssignments.length > 1 ? `${studentAssignment.type} — ` : "";
              const completedPoint = completedPointFor(studentId, studentAssignment);
              // Signed in the plan's own direction — for a reverse plan the undone part
              // is the low side of the day's slice, not the high one. Negative = fell
              // short of the day's ward, positive = recited past it.
              const delta = dayDeltaAyahs(
                studentAssignment,
                reversedForStudent(studentId, studentAssignment.type),
                completedPoint,
              );
              const status =
                e.attendanceStatus !== "حاضر" ? "absent" : delta < 0 ? "partial" : "done";

              if (status === "done" && delta === 0) {
                toast.success(`${typeLabel}تم حفظ الحضور والتقييم بنجاح`, { id: thisToastId });
                try {
                  await recordOccurrence.mutateAsync({
                    planId: linkedPlan._id,
                    studentId,
                    type: studentAssignment.type,
                    occurrenceIndex: studentAssignment.occurrenceIndex,
                    status,
                  });
                } catch {
                  // Matches prior behavior for this branch: no onError was
                  // attached, so a failure here was silent — just don't let
                  // it block recording the remaining assignments.
                }
                continue;
              }

              toast.loading(
                typeLabel +
                  (status === "absent"
                    ? `جاري إضافة الورد الغائب إلى خطة ${studentName}...`
                    : delta > 0
                      ? `جاري تعديل باقي أيام خطة ${studentName} بعد التسميع الإضافي...`
                      : `جاري إضافة الورد الناقص إلى خطة ${studentName}...`),
                { id: thisToastId },
              );
              try {
                const res = await recordOccurrence.mutateAsync({
                  planId: linkedPlan._id,
                  studentId,
                  type: studentAssignment.type,
                  occurrenceIndex: studentAssignment.occurrenceIndex,
                  status,
                  // Sent for an over-achievement too (status "done"), so the server can
                  // take the surplus off the student's remaining days.
                  completedThroughSurah:
                    status === "absent" ? undefined : completedPoint.surahNumber,
                  completedThroughAyah: status === "absent" ? undefined : completedPoint.ayah,
                });
                toast.success(
                  typeLabel +
                    (status === "absent"
                      ? `تم الحفظ، وتم توزيع الورد الغائب على باقي أيام خطة ${studentName}`
                      : delta > 0
                        ? `تم الحفظ، وتم خصم الورد الإضافي من باقي أيام خطة ${studentName}`
                        : `تم الحفظ، وتم توزيع الورد الناقص على باقي أيام خطة ${studentName}`),
                  { id: thisToastId },
                );
                if (res.data.overflowPages > 0) {
                  toast.warning(
                    `${typeLabel}لا يوجد مكان كافٍ لتوزيع كل الورد الناقص — أضف يومًا جديدًا لخطة ${studentName}`,
                  );
                }
              } catch (err) {
                toast.error((err as Error).message, { id: thisToastId });
              }
            }
          })();
        },
        onError: (err) => toast.error((err as Error).message, { id: toastId }),
      },
    );
  }
  return saveStudent;
}
