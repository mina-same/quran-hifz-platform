import { useEffect, useMemo, useState } from 'react';
import { useLocalSearchParams } from 'expo-router';
import { useTracks } from '@/lib/queries/tracks';
import { useQuranPlan, useCreateQuranPlan, type QuranPlan, useUpdateQuranPlan, useStudentPlanProgressList } from '@/lib/queries/quranPlan';
import { useTeachersWhen } from '@/lib/queries/teachers';
import { useStudents } from '@/lib/queries/students';
import { toast } from '@/components/ui/Toast';
import { DEFAULT_GRADE_RUBRIC, RUBRIC_TOTAL_DEGREES, totalMaxOf } from '@/lib/evaluationRubric';
import { computeMultiScheduleBreakdown, computeOpenScheduleDates, validateSegmentDays, type PlanType } from '@/lib/quranRange';
import { usePortalStore } from '@/lib/store/portalStore';
import { success, error } from '@/lib/haptics';
import { expandDateRange } from '@/lib/date';
import { EMPTY, emptySegment, todayISO, type FormFields, type FormSegment } from './helpers';

/** All state and actions of the teacher/admin plan form (web usePlanForm). */
export function usePlanForm() {
  const params = useLocalSearchParams<{ mode?: string; id?: string; trackId?: string }>();
  const isEdit = params.mode === 'edit' && !!params.id;
  // Duplicate prefills from an existing plan but saves as a new one, matching
  // the web's "نسخ الخطة" handoff.
  const isDuplicate = params.mode === 'duplicate' && !!params.id;
  const prefillFrom = isEdit || isDuplicate ? params.id : undefined;
  const profileId = usePortalStore((s) => s.authUser?.profileId);

  const { data: existingPlan } = useQuranPlan(prefillFrom);
  const { data: tracks = [] } = useTracks(undefined, profileId);

  const createPlan = useCreateQuranPlan();
  const updatePlan = useUpdateQuranPlan();
  // Admin only (no profileId of their own): web's «المعلم» picker.
  const { data: allTeachers = [] } = useTeachersWhen(!profileId);
  const [teacherSel, setTeacherSel] = useState('');
  const [panelStudentId, setPanelStudentId] = useState<string | null>(null);

  const [form, setForm] = useState<FormFields>(() => ({
    ...EMPTY,
    track: params.trackId ?? '',
  }));
  const [formError, setFormError] = useState('');
  const [prefilled, setPrefilled] = useState(false);
  const [showSchedule, setShowSchedule] = useState(false);
  // Web parity: after a save the form stays open in edit mode on the saved
  // plan (so the «طلاب الخطة» roster becomes usable) instead of navigating back.
  const [savedPlan, setSavedPlan] = useState<QuranPlan | null>(null);

  useEffect(() => {
    if (prefillFrom && existingPlan && !prefilled) {
      setForm({
        name: isDuplicate ? `${existingPlan.name} (نسخة)` : existingPlan.name,
        description: existingPlan.description ?? '',
        targetType: existingPlan.targetType === 'students' ? 'students' : 'track',
        track: existingPlan.track
          ? (typeof existingPlan.track === 'object' ? existingPlan.track?._id ?? '' : existingPlan.track)
          : '',
        students: (existingPlan.students ?? []).map((st) => (typeof st === 'object' ? st._id : st)),
        // The server always returns segments, migrating a legacy single-type
        // plan into a one-element array, so there is no old shape to handle.
        // An open-ward plan's segments carry no range — the defaults are never
        // sent (see handleSubmit), they only keep FormSegment's shape total.
        segments: existingPlan.segments.map((seg) => ({
          type: seg.type, days: seg.days,
          rangeStart: seg.rangeStart ?? { surahNumber: 1, ayah: 1 },
          rangeEnd: seg.rangeEnd ?? { surahNumber: 1, ayah: 1 },
        })),
        openWard: Boolean(existingPlan.openWard),
        holidays: existingPlan.holidays ?? [],
        startDate: existingPlan.startDate ? existingPlan.startDate.split('T')[0] : todayISO(),
        endType: existingPlan.endType,
        activeDaysCount: existingPlan.activeDaysCount ? String(existingPlan.activeDaysCount) : '',
        endDate: existingPlan.endDate ? existingPlan.endDate.split('T')[0] : '',
        gradeRubric: existingPlan.gradeRubric?.length
          ? existingPlan.gradeRubric.map((c) => ({ ...c }))
          : DEFAULT_GRADE_RUBRIC.map((c) => ({ ...c })),
      });
      if (!profileId && existingPlan.teacher) {
        setTeacherSel(typeof existingPlan.teacher === 'object' ? existingPlan.teacher._id : existingPlan.teacher);
      }
      setPrefilled(true);
    }
  }, [prefillFrom, isDuplicate, existingPlan, prefilled, profileId]);

  // «طلاب الخطة» — the saved plan's roster, each with its individual plan.
  const planRecord = savedPlan ?? (isEdit ? existingPlan : undefined);
  const { data: allStudents = [] } = useStudents();
  const { data: trackStudents = [] } = useStudents({ track: form.track }, { enabled: form.targetType === 'track' && !!form.track });
  const rosterStudents = form.targetType === 'track'
    ? trackStudents
    : allStudents.filter((st) => form.students.includes(st._id));
  const progressByStudentId = useStudentPlanProgressList(planRecord?._id, rosterStudents.map((st) => st._id));

  const teacherOptions = useMemo(() => {
    const picked = tracks.find((t) => t._id === form.track);
    const trackTeachers = (picked?.teachers ?? [])
      .map((tc) => (typeof tc === 'object' ? tc : allTeachers.find((at) => at._id === tc)))
      .filter((tc): tc is { _id: string; name: string } => !!tc);
    return (trackTeachers.length > 0 ? trackTeachers : allTeachers).map((t) => ({ value: t._id, label: t.name }));
  }, [tracks, form.track, allTeachers]);

  function sf<K extends keyof FormFields>(k: K, v: FormFields[K]) {
    setForm((f) => ({ ...f, [k]: v }));
  }

  /** Adds a holiday date — or a whole span of them — keeping the list deduped
   * and chronological. `holidays` stays one entry per day, so a range is only
   * an input convenience: leaving "إلى" empty adds the single "من" day. */
  function addHolidays(from: string, to?: string) {
    const added = expandDateRange(from, to);
    if (added.length === 0) return;
    setForm((f) => {
      const merged = Array.from(new Set([...f.holidays, ...added])).sort();
      return merged.length === f.holidays.length ? f : { ...f, holidays: merged };
    });
  }


  /** Adds or removes a whole type. Removing one frees its days for the others. */
  /** "ختمة" can't be combined with any other type — selecting it drops
   * whatever else was selected, and selecting حفظ/مراجعة while ختمة is
   * active drops ختمة. validateSegmentDays enforces this server-side too. */
  function toggleType(type: PlanType) {
    setForm((f) => {
      if (f.segments.some((sg) => sg.type === type)) {
        return { ...f, segments: f.segments.filter((sg) => sg.type !== type) };
      }
      const segments = type === 'ختمة'
        ? [emptySegment(type)]
        : [...f.segments.filter((sg) => sg.type !== 'ختمة'), emptySegment(type)];
      return { ...f, segments };
    });
  }

  /** ختمة is a fixed range by definition, so turning the plan open drops it
   * (falling back to حفظ if it was the only type). */
  function setOpenWard(openWard: boolean) {
    setForm((f) => {
      if (!openWard) return { ...f, openWard };
      const kept = f.segments.filter((sg) => sg.type !== 'ختمة');
      return { ...f, openWard, segments: kept.length > 0 ? kept : [emptySegment('حفظ')] };
    });
  }

  function updateSegment(type: PlanType, patch: Partial<FormSegment>) {
    setForm((f) => ({
      ...f,
      segments: f.segments.map((sg) => (sg.type === type ? { ...sg, ...patch } : sg)),
    }));
  }

  /** Toggling a day for one type. حفظ and مراجعة may now share the same
   * weekday, so each segment's days are toggled independently. */
  function toggleSegmentDay(type: PlanType, day: string) {
    setForm((f) => ({
      ...f,
      segments: f.segments.map((sg) => sg.type !== type ? sg : {
        ...sg,
        days: sg.days.includes(day) ? sg.days.filter((d) => d !== day) : [...sg.days, day],
      }),
    }));
  }

  /** Weekdays used by at least one segment, regardless of type. Both types
   * may now run on the same day, so this no longer tracks ownership — it
   * only powers the holiday tooltip below (is this weekday active at all). */
  const activeWeekdays = useMemo(() => {
    const days = new Set<string>();
    for (const sg of form.segments) for (const d of sg.days) days.add(d);
    return days;
  }, [form.segments]);

  /** Live breakdown across every segment — the same computation the server
   * runs, so the preview matches what will be saved. */
  const schedulePreview = useMemo(() => {
    if (form.segments.every((sg) => sg.days.length === 0)) return [];
    if (form.endType === 'activeDays' && !form.activeDaysCount) return [];
    if (form.endType === 'date' && !form.endDate) return [];
    if (!form.startDate) return [];
    try {
      return computeMultiScheduleBreakdown({
        holidays: form.holidays,
        startDate: new Date(`${form.startDate}T00:00:00`),
        endType: form.endType,
        activeDaysCount: form.endType === 'activeDays' ? Number(form.activeDaysCount) : undefined,
        endDate: form.endType === 'date' ? new Date(`${form.endDate}T00:00:00`) : undefined,
        segments: form.segments.filter((sg) => sg.days.length > 0),
      });
    } catch {
      return [];
    }
  }, [form.segments, form.holidays, form.startDate, form.endType, form.activeDaysCount, form.endDate]);

  // Open-ward preview: just which types fall on which days — no slice.
  const openPreview = useMemo(() => {
    if (!form.openWard) return [];
    if (form.segments.every((sg) => sg.days.length === 0)) return [];
    if (form.endType === 'activeDays' && !form.activeDaysCount) return [];
    if (form.endType === 'date' && !form.endDate) return [];
    if (!form.startDate) return [];
    return computeOpenScheduleDates({
      holidays: form.holidays,
      startDate: new Date(`${form.startDate}T00:00:00`),
      endType: form.endType,
      activeDaysCount: form.endType === 'activeDays' ? Number(form.activeDaysCount) : undefined,
      endDate: form.endType === 'date' && form.endDate ? new Date(`${form.endDate}T00:00:00`) : undefined,
      segments: form.segments.filter((sg) => sg.days.length > 0).map((sg) => ({ type: sg.type, days: sg.days })),
    });
  }, [form.openWard, form.segments, form.holidays, form.startDate, form.endType, form.activeDaysCount, form.endDate]);

  const requestedOccurrences = form.endType === 'activeDays' ? Number(form.activeDaysCount || 0) : schedulePreview.length;
  // An open plan has no pages to run out of.
  const previewShortfall = !form.openWard && requestedOccurrences > 0 && schedulePreview.length < requestedOccurrences;
  // `schedulePreview` now holds one row per segment per day (both types'
  // entries merged), so counting rows double-counts any day حفظ and مراجعة
  // share — count distinct calendar days instead.
  const previewDayCount = new Set((form.openWard ? openPreview : schedulePreview).map((s) => s.date)).size;
  const previewCount = form.openWard ? openPreview.length : schedulePreview.length;

  async function handleSubmit() {
    if (!form.name.trim()) return setFormError('اسم الخطة مطلوب');
    // Same rule the server enforces: at least one type, every type with days,
    // and no weekday claimed twice.
    const segmentError = validateSegmentDays(form.segments);
    if (segmentError) return setFormError(segmentError);
    if (form.targetType === 'track' && !form.track) return setFormError('يرجى اختيار مسار');
    if (form.targetType === 'students' && form.students.length === 0) return setFormError('يرجى اختيار طالب واحد على الأقل');
    if (!profileId && !teacherSel) return setFormError('يرجى اختيار معلم');
    if (!form.startDate) return setFormError('يرجى تحديد تاريخ البداية');
    if (form.endType === 'activeDays' && !form.activeDaysCount) return setFormError('يرجى تحديد عدد الأيام النشطة');
    if (form.endType === 'date' && !form.endDate) return setFormError('يرجى تحديد تاريخ الانتهاء');
    if (form.endType === 'date' && form.endDate && form.endDate < form.startDate) return setFormError('تاريخ الانتهاء يجب أن يكون بعد تاريخ البداية');
    if (form.gradeRubric.length === 0) return setFormError('يرجى إضافة بند واحد على الأقل لتقسيمة الدرجات');
    if (form.gradeRubric.some((c) => !c.label.trim())) return setFormError('يرجى تسمية كل بنود تقسيمة الدرجات');
    if (form.gradeRubric.some((c) => !Number.isFinite(Number(c.max)) || Number(c.max) <= 0)) return setFormError('درجة كل بند يجب أن تكون رقماً أكبر من صفر');
    if (totalMaxOf(form.gradeRubric) !== RUBRIC_TOTAL_DEGREES) return setFormError(`مجموع درجات البنود يجب أن يساوي ${RUBRIC_TOTAL_DEGREES} بالضبط (الحالي ${totalMaxOf(form.gradeRubric)})`);

    setFormError('');
    const body: Record<string, unknown> = {
      name: form.name.trim(),
      description: form.description.trim() || undefined,
      segments: form.openWard
        ? form.segments.map((sg) => ({ type: sg.type, days: sg.days }))
        : form.segments,
      // Immutable server-side — only sent on create (and duplicate).
      openWard: planRecord ? undefined : form.openWard,
      // `teacher` is required by the server on create; an admin picks it.
      teacher: profileId ?? teacherSel,
      targetType: form.targetType,
      track: form.targetType === 'track' ? form.track : undefined,
      students: form.targetType === 'students' ? form.students : undefined,
      holidays: form.holidays,
      startDate: form.startDate || undefined,
      endType: form.endType,
      activeDaysCount: form.endType === 'activeDays' ? Number(form.activeDaysCount) : undefined,
      endDate: form.endType === 'date' ? form.endDate : undefined,
      gradeRubric: form.gradeRubric.map((c) => ({ ...c, label: c.label.trim(), max: Number(c.max) })),
    };
    try {
      const result = planRecord
        ? await updatePlan.mutateAsync({ id: planRecord._id, ...body })
        : await createPlan.mutateAsync(body);
      setSavedPlan(result.data);
      success();
      toast.success('تم حفظ الخطة');
    } catch (e) {
      error();
      setFormError((e as Error).message);
    }
  }

  const isPending = createPlan.isPending || updatePlan.isPending;

  return {
    isEdit, isDuplicate, profileId, tracks, teacherSel, setTeacherSel, panelStudentId, setPanelStudentId,
    form, formError, showSchedule, setShowSchedule, planRecord, allStudents, rosterStudents, progressByStudentId,
    teacherOptions, sf, addHolidays, toggleType, setOpenWard, updateSegment, toggleSegmentDay, activeWeekdays,
    schedulePreview, openPreview, previewShortfall, previewDayCount, previewCount, handleSubmit, isPending,
  };
}

export type PlanFormState = ReturnType<typeof usePlanForm>;
