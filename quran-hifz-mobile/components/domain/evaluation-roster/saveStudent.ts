import type { BulkEvaluateRecord } from '@/lib/queries/evaluations';
import type { QuranPlan } from '@/lib/queries/quranPlan';
import { savedOpenWardTypes } from '@/lib/openWard';
import { openWardComplete } from '@/components/domain/OpenWardPicker';
import { dayDeltaAyahs } from '@/lib/quranRange';
import { success, warning, error } from '@/lib/haptics';
import { toast } from '@/components/ui/Toast';
import type { RosterState } from './useRosterState';

/** Saves one student's attendance + evaluation, then records the day's ward:
 * open-ward ranges, or the reached point fed back into their individual plan. */
export function makeSaveStudent(r: RosterState, { teacherId, readOnly, linkedPlan }: {
  teacherId?: string;
  readOnly?: boolean;
  linkedPlan?: QuranPlan;
}) {
  const {
    isFutureDay, evalFor, openPlan, planCoversStudent, openTypes, openWardFor, setLastSavedId, bulkEvaluate,
    contextFilter, effectiveDate, openEntries, deleteOpenWard, upsertOpenWard, wardDirectionFor, setOpenWardEdits,
    setWardDirEdits, assignmentsForStudent, completedPointFor, reversedForStudent, recordOccurrence,
  } = r;

  return function saveStudent(studentId: string, studentName: string) {
  if (isFutureDay || !teacherId || readOnly) return;
  const e = evalFor(studentId);
  // Open-ward plan: a present student's day can't be saved until every type
  // due has a range or an explicit «لم يُسمِّع اليوم».
  if (openPlan && e.attendanceStatus === 'حاضر' && planCoversStudent(studentId)) {
    const missing = openTypes.filter((t) => !openWardComplete(openWardFor(studentId, t)));
    if (missing.length > 0) {
      error();
      toast.error(`حدّد ما حفظه ${studentName} (${missing.join('، ')}) أو اختر «لم يُسمِّع اليوم»`);
      return;
    }
  }
  const records: BulkEvaluateRecord[] = [{
    student: studentId,
    attendanceStatus: e.attendanceStatus,
    scores: e.scores,
  }];
  setLastSavedId(studentId);
  const toastId = toast.loading('جاري حفظ الحضور والتقييم...');
  bulkEvaluate.mutate(
    { teacher: teacherId, ...contextFilter, date: effectiveDate, records },
    {
      onSuccess: () => {
        success();
        if (openPlan && linkedPlan) {
          // An absent student has no ward record — the evaluation holds the
          // absence. A day first saved as present and then switched to absent
          // still carries its entries, so those are removed here.
          if (e.attendanceStatus !== 'حاضر' && planCoversStudent(studentId)) {
            const stale = savedOpenWardTypes(openEntries, studentId, effectiveDate);
            (async () => {
              for (const t of stale) {
                try {
                  await deleteOpenWard.mutateAsync({ planId: linkedPlan._id, studentId, type: t, date: effectiveDate });
                } catch (err) {
                  error();
                  toast.error(`${t} — ${studentName}: ${(err as Error).message}`, { id: toastId });
                  return;
                }
              }
              toast.success('تم الحفظ بنجاح', { id: toastId });
            })();
            return;
          }
          if (e.attendanceStatus !== 'حاضر' || openTypes.length === 0 || !planCoversStudent(studentId)) {
            toast.success('تم الحفظ بنجاح', { id: toastId });
            return;
          }
          (async () => {
            for (const t of openTypes) {
              const v = openWardFor(studentId, t)!;
              try {
                const r = await upsertOpenWard.mutateAsync({
                  planId: linkedPlan._id, studentId, type: t, date: effectiveDate, status: v.status,
                  ...(v.status === 'recorded'
                    ? { from: v.from, to: v.to, direction: wardDirectionFor(studentId, t, true) }
                    : {}),
                });
                if (r.overlapWarning) {
                  warning();
                  toast.warning(`${t}: هذا المقطع أو جزء منه مسجَّل من قبل لـ ${studentName}`);
                }
              } catch (err) {
                // Leave the edits in place so the teacher can retry.
                error();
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
            toast.success('تم حفظ الحضور والتقييم والورد', { id: toastId });
          })();
          return;
        }
        // Feed the day's outcome into each of the student's individual plan
        // overlays so an absence or a partial completion gets redistributed
        // across their remaining days — one `record` call per ward due
        // today (usually one, but up to two when حفظ/مراجعة share the
        // weekday), only meaningful when there's an assigned portion. The
        // first assignment resolves through the save's own toast; any
        // further one gets its own toast labeled by type.
        const studentAssignments = linkedPlan && planCoversStudent(studentId) ? assignmentsForStudent(studentId) : [];
        if (!linkedPlan || studentAssignments.length === 0) {
          toast.success('تم الحفظ بنجاح', { id: toastId });
          return;
        }
        // Awaited sequentially (not fired in parallel via .forEach) so that
        // two never-before-seen-progress-doc assignments for the same
        // student (e.g. حفظ + مراجعة sharing this weekday) don't race the
        // server's findOne→create init path in the same tick.
        (async () => {
          for (let i = 0; i < studentAssignments.length; i++) {
            const assignment = studentAssignments[i];
            const thisToastId = i === 0 ? toastId : toast.loading('جاري حفظ الحضور والتقييم...');
            const typeLabel = studentAssignments.length > 1 ? `${assignment.type} — ` : '';
            const completedPoint = completedPointFor(studentId, assignment);
            // Signed in the plan's own direction: negative = fell short of the
            // day's ward, positive = recited past it.
            const delta = dayDeltaAyahs(assignment, reversedForStudent(studentId, assignment.type), completedPoint);
            const status = e.attendanceStatus !== 'حاضر' ? 'absent' : delta < 0 ? 'partial' : 'done';
            if (status === 'done' && delta === 0) {
              toast.success(`${typeLabel}تم حفظ الحضور والتقييم بنجاح`, { id: thisToastId });
              try {
                await recordOccurrence.mutateAsync(
                  { planId: linkedPlan._id, studentId, type: assignment.type, occurrenceIndex: assignment.occurrenceIndex, status },
                );
              } catch {
                // Same as web: a failure here is silent — it just mustn't
                // block recording the remaining assignments.
              }
              continue;
            }
            toast.loading(
              typeLabel + (status === 'absent'
                ? `جاري إضافة الورد الغائب إلى خطة ${studentName}...`
                : delta > 0
                  ? `جاري تعديل باقي أيام خطة ${studentName} بعد التسميع الإضافي...`
                  : `جاري إضافة الورد الناقص إلى خطة ${studentName}...`),
              { id: thisToastId },
            );
            try {
              const res = await recordOccurrence.mutateAsync({
                planId: linkedPlan._id, studentId, type: assignment.type, occurrenceIndex: assignment.occurrenceIndex, status,
                // Sent for an over-achievement too, so the server can take the
                // surplus off the student's remaining days.
                completedThroughSurah: status === 'absent' ? undefined : completedPoint.surahNumber,
                completedThroughAyah: status === 'absent' ? undefined : completedPoint.ayah,
              });
              toast.success(
                typeLabel + (status === 'absent'
                  ? `تم الحفظ، وتم توزيع الورد الغائب على باقي أيام خطة ${studentName}`
                  : delta > 0
                    ? `تم الحفظ، وتم خصم الورد الإضافي من باقي أيام خطة ${studentName}`
                    : `تم الحفظ، وتم توزيع الورد الناقص على باقي أيام خطة ${studentName}`),
                { id: thisToastId },
              );
              if (res.data.overflowPages > 0) {
                warning();
                toast.warning(`${typeLabel}لا يوجد مكان كافٍ لتوزيع كل الورد الناقص — أضف يومًا جديدًا لخطة ${studentName}`);
              }
            } catch (err) {
              error();
              toast.error((err as Error).message, { id: thisToastId });
            }
          }
        })();
      },
      onError: (err) => { error(); toast.error((err as Error).message, { id: toastId }); },
    },
  );
}
}
