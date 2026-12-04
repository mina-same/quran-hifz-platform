import { useMemo, useRef, useState } from 'react';
import { useRouter } from 'expo-router';
import { Alert as RNAlert } from 'react-native';
import { type DayEditState } from '@/components/domain/TrackDetailScheduleSheet';
import { toast } from '@/components/ui/Toast';
import { useDaySchedule } from '@/components/domain/DaySlider';
import { useTracks, useAddTeacherToTrack } from '@/lib/queries/tracks';
import { useTeachers } from '@/lib/queries/teachers';
import { useStudents } from '@/lib/queries/students';
import {
  useQuranPlans,
  useUpdateQuranPlan,
  useGenerateSchedule,
  useUpdateScheduleEntry,
} from '@/lib/queries/quranPlan';
import { resolveLinkedPlan } from '@/lib/trackSchedule';
import { usePortalStore } from '@/lib/store/portalStore';

import { planTargetsTrack, DIRTY_DAY_EDIT_MSG, type TabKey, type ScheduleEntry } from './helpers';

/** Every piece of TrackDetail state: track/roster/plan queries, tab + plan
 * sections, the day-split editor with its discard guard, and the day slider. */
export function useTrackDetailState({ trackId, role }: { trackId: string; role: 'teacher' | 'admin' }) {
  const router = useRouter();
  const profileId = usePortalStore((s) => s.authUser?.profileId);
  const readOnly = usePortalStore((s) => s.readOnly);
  // Admin manages plans too: they own halqat/tracks/teachers and the web's
  // admin #trackdetail has always rendered these controls. The matching
  // server routes must accept 'admin' — see the note in the handoff.
  // A supervisor (reusing this same screen) never manages plans — every
  // mutating route already 403s them server-side; this just hides the UI.
  const canManagePlan = !readOnly;
  // Editing / swapping the linked plan and moving students into the halqa are
  // the admin's call (web parity); teachers only see the plan and roster.
  const canChangePlan = role === 'admin' && !readOnly;

  // Scope the list exactly the way the calling list screen does, so this
  // resolves out of the same react-query cache instead of refetching: a
  // teacher only ever sees their own tracks, an admin sees all of them.
  const teacherScope = role === 'teacher' ? profileId : undefined;
  const { data: tracks = [], isLoading: loadingTrack } = useTracks(undefined, teacherScope);
  const track = tracks.find((t) => t._id === trackId);

  const { data: allTeachers = [] } = useTeachers();
  const addTeacherToTrack = useAddTeacherToTrack();
  const [addTeacherId, setAddTeacherId] = useState('');

  // `Student.track` is now the sole membership mechanism — the roster is a
  // direct query, no more halqa-mediated derivation.
  const { data: trackStudents = [], isLoading: studentsLoading } = useStudents(
    { track: trackId },
    { enabled: !!track },
  );

  const { data: linkedPlans = [] } = useQuranPlans({ track: trackId });
  // A plan can carry a stale `track` field left over from before its
  // targetType was switched to "students" (see planCoversStudent above), so
  // useQuranPlans({track}) can return several plans for this track — prefer
  // the one actually targeting the whole track over a narrower students-only
  // plan that merely still points at it.
  const linkedPlan = resolveLinkedPlan(linkedPlans);

  // Only the teacher-only "link another plan" panel reads this. An admin has no
  // profileId, so an ungated call would drop the `teacher` filter and pull every
  // plan in the system on each open, for a panel they never see.
  const { data: myPlans = [], isLoading: loadingMyPlans } = useQuranPlans(
    canManagePlan ? { teacher: profileId } : undefined,
    { enabled: canManagePlan },
  );
  const updatePlan = useUpdateQuranPlan();
  const generateSchedule = useGenerateSchedule();

  // `POST /evaluations/bulk` requires a teacher id, and admin users carry no
  // profileId — so an admin records against the track's own first teacher
  // rather than themselves. A track with no teacher can't be recorded at all,
  // which EvaluationRoster surfaces as an alert instead of a failing save.
  const trackTeacherId = track?.teachers.length
    ? (typeof track.teachers[0] === 'object' ? track.teachers[0]._id : track.teachers[0])
    : undefined;
  const evaluatingTeacherId = role === 'teacher' ? profileId : trackTeacherId;

  // The plan form must be pushed from *this portal's* navigator. Sending an
  // admin to the teacher route asks the admin Tabs navigator for a screen it
  // does not own, which loops the root guard instead of failing cleanly.
  const planFormPath = role === 'admin'
    ? '/(portal)/admin/plan-form'
    : '/(portal)/teacher/plan-form';

  const [tab, setTab] = useState<TabKey>('students');
  // Only one of the plan tab's sections (link-another-plan / schedule) is open
  // at once — opening one closes the other (web parity).
  const [openPlanSection, setOpenPlanSectionState] = useState<'link' | 'schedule' | null>(null);
  // Mirrors `openPlanSection` synchronously: the sheet's onClose fires both on a
  // swipe and again after a programmatic dismiss, so it must be idempotent.
  const sectionRef = useRef<'link' | 'schedule' | null>(null);
  function setOpenPlanSection(v: 'link' | 'schedule' | null) {
    sectionRef.current = v;
    setOpenPlanSectionState(v);
  }
  const [showMessageParents, setShowMessageParents] = useState(false);

  // ── Day-split row editing (web: editingDay / dayRange* / dayPage* / dayJuz) ──
  const updateScheduleEntry = useUpdateScheduleEntry();
  const [editingDay, setEditingDay] = useState<ScheduleEntry | null>(null);
  const [dayEdit, setDayEdit] = useState<DayEditState>({
    rangeStart: { surahNumber: 1, ayah: 1 }, rangeEnd: { surahNumber: 1, ayah: 1 },
    pageStart: 1, pageEnd: 1, juz: 1,
  });
  const [dayError, setDayError] = useState('');

  function isDayEditDirty(): boolean {
    if (!editingDay) return false;
    return (
      dayEdit.rangeStart.surahNumber !== editingDay.surahStart ||
      dayEdit.rangeStart.ayah !== editingDay.ayahStart ||
      dayEdit.rangeEnd.surahNumber !== editingDay.surahEnd ||
      dayEdit.rangeEnd.ayah !== editingDay.ayahEnd ||
      dayEdit.pageStart !== editingDay.pageStart ||
      dayEdit.pageEnd !== editingDay.pageEnd ||
      dayEdit.juz !== editingDay.juz
    );
  }
  /** Web's `guardDiscardDayEdit` (window.confirm) as a native confirm: runs
   * `proceed` straight away when nothing would be lost, else only once the
   * teacher confirms discarding the unsaved day edit. */
  function guardDiscardDayEdit(proceed: () => void, onKeep?: () => void) {
    if (!isDayEditDirty()) { proceed(); return; }
    RNAlert.alert(DIRTY_DAY_EDIT_MSG, undefined, [
      { text: 'إلغاء', style: 'cancel', onPress: onKeep },
      { text: 'متابعة', style: 'destructive', onPress: proceed },
    ], { cancelable: false });
  }
  function togglePlanSection(section: 'link' | 'schedule') {
    guardDiscardDayEdit(() => {
      setOpenPlanSection(sectionRef.current === section ? null : section);
      setEditingDay(null);
    });
  }
  // First time anyone opens the schedule, freeze it into the DB automatically
  // so it's a real record from then on (web's handleScheduleToggle).
  function openSchedule() {
    guardDiscardDayEdit(() => {
      setOpenPlanSection('schedule');
      setEditingDay(null);
      if (linkedPlan && !linkedPlan.scheduleIsPersisted) {
        generateSchedule.mutate(linkedPlan._id, { onError: (e) => toast.error((e as Error).message) });
      }
    });
  }
  function closeSchedule() {
    if (sectionRef.current !== 'schedule') return;
    setOpenPlanSection(null);
    guardDiscardDayEdit(
      () => setEditingDay(null),
      // Kept editing → bring the sheet straight back with the edit intact.
      () => setOpenPlanSection('schedule'),
    );
  }
  function startEditDay(entry: ScheduleEntry) {
    if (editingDay && editingDay.occurrenceIndex === entry.occurrenceIndex && editingDay.type === entry.type) return;
    guardDiscardDayEdit(() => {
      setEditingDay(entry);
      setDayEdit({
        rangeStart: { surahNumber: entry.surahStart, ayah: entry.ayahStart },
        rangeEnd: { surahNumber: entry.surahEnd, ayah: entry.ayahEnd },
        pageStart: entry.pageStart,
        pageEnd: entry.pageEnd,
        juz: entry.juz,
      });
      setDayError('');
    });
  }
  function handleRegenerateSchedule() {
    if (!linkedPlan) return;
    guardDiscardDayEdit(() => {
      setEditingDay(null);
      generateSchedule.mutate(linkedPlan._id, { onError: (e) => toast.error((e as Error).message) });
    });
  }
  async function saveEditDay() {
    if (!linkedPlan || !editingDay) return;
    const { rangeStart, rangeEnd, pageStart, pageEnd, juz } = dayEdit;
    const startsBeforeEnd =
      rangeStart.surahNumber < rangeEnd.surahNumber ||
      (rangeStart.surahNumber === rangeEnd.surahNumber && rangeStart.ayah <= rangeEnd.ayah);
    if (!startsBeforeEnd) {
      setDayError('نقطة البداية يجب أن تسبق نقطة النهاية');
      return;
    }
    if (pageStart > pageEnd) {
      setDayError('صفحة البداية يجب أن تسبق صفحة النهاية');
      return;
    }
    setDayError('');
    try {
      await updateScheduleEntry.mutateAsync({
        id: linkedPlan._id,
        occurrenceIndex: editingDay.occurrenceIndex,
        surahStart: rangeStart.surahNumber,
        ayahStart: rangeStart.ayah,
        surahEnd: rangeEnd.surahNumber,
        ayahEnd: rangeEnd.ayah,
        pageStart,
        pageEnd,
        juz,
      });
      setEditingDay(null);
    } catch (e) {
      setDayError((e as Error).message);
    }
  }

  // ── Day slider ───────────────────────────────────────────────────────────
  const [selectedDate, setSelectedDate] = useState('');
  const [dayNotice, setDayNotice] = useState<string | null>(null);
  const scheduleEntries = useMemo(() => linkedPlan?.schedule ?? [], [linkedPlan]);
  const daySchedule = useDaySchedule(scheduleEntries, selectedDate);
  const { scheduledSorted, effectiveDate, isFutureDay } = daySchedule;

  const roster = useMemo(
    () => trackStudents.map((st) => ({ _id: st._id, name: st.name })),
    [trackStudents],
  );

  const unlinkedPlans = myPlans.filter((p) => !planTargetsTrack(p, trackId));

  function createNewPlan() {
    router.push({ pathname: planFormPath, params: { mode: 'create', trackId } } as any);
  }
  // Web's topbar «تسجيل الحضور» (takeAttendance): hands this track off to the
  // attendance page. Mobile has no admin attendance route, so an admin gets
  // the same roster in place — the الطلاب tab below embeds it.
  function takeAttendance() {
    guardDiscardDayEdit(() => {
      if (role === 'teacher') {
        router.push({ pathname: '/(portal)/teacher/attendance', params: { trackId, ts: String(Date.now()) } } as any);
      } else {
        setTab('students');
      }
    });
  }

  return {
    studentsLoading,
    trackId, role, router, profileId, readOnly, canManagePlan, canChangePlan, loadingTrack, track,
    allTeachers, addTeacherToTrack, addTeacherId, setAddTeacherId, linkedPlan, loadingMyPlans, updatePlan,
    generateSchedule, evaluatingTeacherId, planFormPath, tab, setTab, openPlanSection, setOpenPlanSection,
    showMessageParents, setShowMessageParents, updateScheduleEntry, editingDay, setEditingDay, dayEdit, setDayEdit,
    dayError, guardDiscardDayEdit, togglePlanSection, openSchedule, closeSchedule, startEditDay,
    handleRegenerateSchedule, saveEditDay, setSelectedDate, dayNotice, setDayNotice, daySchedule, scheduledSorted,
    effectiveDate, isFutureDay, roster, unlinkedPlans, createNewPlan, takeAttendance,
  };
}

export type TrackDetailState = ReturnType<typeof useTrackDetailState>;
