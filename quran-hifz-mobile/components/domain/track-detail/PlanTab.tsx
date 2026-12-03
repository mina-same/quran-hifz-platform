import { View } from 'react-native';
import Text from '@/components/ui/Text';
import Card from '@/components/ui/Card';
import CardHeader from '@/components/ui/CardHeader';
import Badge from '@/components/ui/Badge';
import Button from '@/components/ui/Button';
import ProgressBar from '@/components/ui/ProgressBar';
import SheetTriggerRow from '@/components/ui/SheetTriggerRow';
import { type Track } from '@/lib/queries/tracks';
import { segmentReversed, isOpenPlan, isSlice } from '@/lib/queries/quranPlan';
import OpenWardLogSheet from '@/components/domain/OpenWardLogSheet';
import { orientSlice, surahName } from '@/lib/quranRange';
import { useAppTheme } from '@/lib/hooks/useAppTheme';

import { IconCalendarEvent, IconCalendarStar, IconLink, IconPlus } from '@tabler/icons-react-native';
import { useTrackDetailStyles } from './styles';
import type { TrackDetailState } from './useTrackDetailState';

/** «الخطة» tab: linked plan progress, today's ward, edit/link actions, schedule entry, link-another-plan panel. */
export default function PlanTab({ d, track }: { d: TrackDetailState; track: Track }) {
  const theme = useAppTheme();
  const s = useTrackDetailStyles();
  const { linkedPlan, canChangePlan, router, planFormPath, openPlanSection, togglePlanSection, openSchedule, canManagePlan, loadingMyPlans, unlinkedPlans, updatePlan, trackId, setOpenPlanSection, createNewPlan } = d;
  const openPlan = isOpenPlan(linkedPlan);
  return (
        <Card>
          <CardHeader
            title="الخطة القرآنية"
            right={linkedPlan?.progress ? <Badge label={`${linkedPlan.progress.percent}%`} variant="green" /> : undefined}
          />
          {linkedPlan ? (
            <>
              <Text style={s.title}>{linkedPlan.name}</Text>
              {!!linkedPlan.progress && (
                <View style={{ marginTop: 6 }}>
                  <ProgressBar value={linkedPlan.progress.percent} showPercent={false} />
                  <Text style={s.subInfo}>
                    {linkedPlan.juzProgress ? `${linkedPlan.juzProgress.completed} / ${linkedPlan.juzProgress.total} جزء` : ''}
                    {' · '}
                    {linkedPlan.progress.completed} / {linkedPlan.progress.total} يوم
                  </Text>
                </View>
              )}
              <View style={[s.assignmentBox, { backgroundColor: linkedPlan.todayAssignments.length > 0 ? theme.greenPale : theme.cream }]}>
                <View style={[s.iconLabel, { marginBottom: linkedPlan.todayAssignments.length > 0 ? 4 : 0 }]}>
                  <IconCalendarStar size={14} color={linkedPlan.todayAssignments.length > 0 ? theme.green : theme.textMuted} />
                  <Text style={[s.todayLabel, { color: linkedPlan.todayAssignments.length > 0 ? theme.green : theme.textMuted }]}>
                    الجزء المطلوب اليوم
                  </Text>
                </View>
                {linkedPlan.todayAssignments.length > 0 ? linkedPlan.todayAssignments.map((entry, idx) => {
                  const prefix = linkedPlan.todayAssignments.length > 1 ? `${entry.type} · ` : '';
                  if (!isSlice(entry)) {
                    return (
                      <Text key={idx} style={[s.assignmentText, idx > 0 && { marginTop: 4 }]}>
                        {prefix}ورد حر — يُسجَّل في الحلقة
                      </Text>
                    );
                  }
                  const a = orientSlice(entry, segmentReversed(linkedPlan, entry.type));
                  return (
                    <Text key={idx} style={[s.assignmentText, idx > 0 && { marginTop: 4 }]}>
                      {prefix}
                      {surahName(a.surahStart)} : {a.ayahStart} — {surahName(a.surahEnd)} : {a.ayahEnd} (صفحة {a.pageStart}{a.pageEnd !== a.pageStart ? ` - ${a.pageEnd}` : ''})
                    </Text>
                  );
                }) : (
                  <Text style={s.subInfo}>لا يوجد جزء مخصص لليوم</Text>
                )}
              </View>

              {canChangePlan && (
                <View style={s.actionsRow}>
                  <Button
                    label="تعديل الخطة"
                    style={{ flex: 1 }}
                    onPress={() => router.push({ pathname: planFormPath, params: { mode: 'edit', id: linkedPlan._id } } as any)}
                  />
                  <Button
                    label={openPlanSection === 'link' ? 'إلغاء' : 'ربط خطة أخرى'}
                    variant="ghost"
                    style={{ flex: 1 }}
                    onPress={() => togglePlanSection('link')}
                  />
                </View>
              )}
              {!openPlan && linkedPlan.schedule.length > 0 && (
                <SheetTriggerRow
                  label="عرض توزيع الأيام والصفحات"
                  icon={<IconCalendarEvent size={17} color={theme.green} />}
                  onPress={openSchedule}
                  style={{ marginTop: 12 }}
                />
              )}
              {openPlan && (
                <View style={{ marginTop: 12 }}>
                  <OpenWardLogSheet planId={linkedPlan._id} />
                </View>
              )}
            </>
          ) : (
            <View style={{ alignItems: 'center', paddingVertical: 16 }}>
              <Text style={s.emptyTitle}>لا توجد خطة حفظ مرتبطة بهذا المسار بعد</Text>
              <Text style={s.subInfo}>اربط خطة موجودة أو أنشئ خطة جديدة لتفعيل التقويم والتقييم</Text>
              {canManagePlan && (
                <Button
                  label={openPlanSection === 'link' ? 'إلغاء' : 'ربط خطة'}
                  onPress={() => togglePlanSection('link')}
                  style={{ marginTop: 10 }}
                />
              )}
            </View>
          )}

          {canManagePlan && openPlanSection === 'link' && (
            <View style={s.linkPanel}>
              <View style={s.iconLabel}>
                <IconLink size={14} color={theme.text} />
                <Text style={s.linkPanelTitle}>ربط خطة موجودة بـ"{track.title}"</Text>
              </View>
              {loadingMyPlans ? (
                <Text style={s.subInfo}>جارٍ التحميل...</Text>
              ) : unlinkedPlans.length === 0 ? (
                <Text style={s.subInfo}>لا توجد خطط أخرى يمكن ربطها بهذا المسار.</Text>
              ) : (
                unlinkedPlans.map((p) => (
                  <View key={p._id} style={s.linkRow}>
                    <View style={s.flex1}>
                      <Text style={s.linkRowName}>{p.name}</Text>
                      <Text style={s.subInfo}>{p.type}</Text>
                    </View>
                    <Button
                      size="sm"
                      label={updatePlan.isPending ? 'جارٍ الربط...' : 'ربط'}
                      onPress={() => updatePlan.mutate(
                        { id: p._id, targetType: 'track', track: trackId },
                        { onSuccess: () => setOpenPlanSection(null) },
                      )}
                      disabled={updatePlan.isPending}
                    />
                  </View>
                ))
              )}
              <Button
                label="إنشاء خطة جديدة بدلاً من ذلك"
                variant="ghost"
                icon={<IconPlus size={15} color={theme.text} />}
                onPress={() => { setOpenPlanSection(null); createNewPlan(); }}
                style={{ marginTop: 8 }}
                fullWidth
              />
            </View>
          )}
        </Card>
  );
}
