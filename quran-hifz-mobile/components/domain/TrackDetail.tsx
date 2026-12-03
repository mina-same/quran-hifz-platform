import { View } from 'react-native';
import Alert from '@/components/ui/Alert';
import ScopeTabs from '@/components/ui/ScopeTabs';
import { SkeletonRows } from '@/components/ui/Skeleton';
import TrackDetailScheduleSheet from '@/components/domain/TrackDetailScheduleSheet';
import MessageParentsSheet from '@/components/domain/MessageParentsSheet';
import { segmentReversed, isOpenPlan } from '@/lib/queries/quranPlan';

import { TABS, type TabKey } from './track-detail/helpers';
import { useTrackDetailState } from './track-detail/useTrackDetailState';
import OverviewCard from './track-detail/OverviewCard';
import TeachersTab from './track-detail/TeachersTab';
import StudentsTab from './track-detail/StudentsTab';
import PlanTab from './track-detail/PlanTab';

interface Props {
  trackId: string;
  /** Admin reuses this same drill-down (role parity, per backend routes that
   * authorize both roles for the per-student progress endpoints) but plan-level
   * CRUD (create/edit/link) stays teacher-only — those routes are
   * `authorize('teacher')` only on the server, no backend change was made for
   * this port, so the UI must not offer actions the API will 403 on. */
  role: 'teacher' | 'admin';
}
export default function TrackDetail({ trackId, role }: Props) {
  const d = useTrackDetailState({ trackId, role });
  const {
    readOnly, loadingTrack, track, linkedPlan, tab, setTab, guardDiscardDayEdit, showMessageParents, setShowMessageParents,
    roster, openPlanSection, closeSchedule, generateSchedule, handleRegenerateSchedule, editingDay, dayEdit, setDayEdit,
    startEditDay, saveEditDay, setEditingDay, updateScheduleEntry, dayError,
  } = d;

  if (loadingTrack) {
    return <SkeletonRows count={3} rowHeight={90} />;
  }

  if (!track) {
    return <Alert variant="error">هذا المسار غير موجود أو لم تعد مُسنَداً إليه.</Alert>;
  }

  const openPlan = isOpenPlan(linkedPlan);

  return (
    <View style={{ gap: 14 }}>
      <OverviewCard d={d} track={track} />

      <ScopeTabs options={TABS} value={tab} onChange={(v) => guardDiscardDayEdit(() => setTab(v as TabKey))} />
      {tab === 'teachers' && <TeachersTab d={d} track={track} />}
      {tab === 'students' && <StudentsTab d={d} track={track} />}
      {tab === 'plan' && <PlanTab d={d} track={track} />}

      {!readOnly && (
        <MessageParentsSheet
          visible={showMessageParents}
          onClose={() => setShowMessageParents(false)}
          trackId={trackId}
          students={roster}
        />
      )}

      {linkedPlan && !openPlan && (
        <TrackDetailScheduleSheet
          visible={openPlanSection === 'schedule'}
          onClose={closeSchedule}
          plan={linkedPlan}
          reversed={(e) => segmentReversed(linkedPlan, e.type)}
          canEdit={!readOnly}
          generating={generateSchedule.isPending}
          onRegenerate={handleRegenerateSchedule}
          editingDay={editingDay}
          edit={dayEdit}
          onEditChange={(patch) => setDayEdit((prev) => ({ ...prev, ...patch }))}
          onStartEdit={startEditDay}
          onSave={saveEditDay}
          onCancel={() => guardDiscardDayEdit(() => setEditingDay(null))}
          saving={updateScheduleEntry.isPending}
          dayError={dayError}
        />
      )}
    </View>
  );
}
