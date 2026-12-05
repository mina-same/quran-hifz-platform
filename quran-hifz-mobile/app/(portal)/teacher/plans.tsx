import { useMemo, useState } from 'react';
import { useRouter } from 'expo-router';
import { ScrollView, View, StyleSheet, RefreshControl } from 'react-native';
import Text from '@/components/ui/Text';
import Pressable from '@/components/ui/Pressable';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  IconPlus, IconPencil, IconCopy, IconTrash, IconCalendarEvent,
  IconUsers, IconCalendarWeek, IconBook, IconBook2, IconFiles, IconCalendarDue,
  IconProgress, IconCalendarStar,
} from '@tabler/icons-react-native';
import Card from '@/components/ui/Card';
import Badge from '@/components/ui/Badge';
import ProgressBar from '@/components/ui/ProgressBar';
import { SkeletonRows } from '@/components/ui/Skeleton';
import IconButton from '@/components/ui/IconButton';
import ConfirmDialog from '@/components/ui/ConfirmDialog';
import Button from '@/components/ui/Button';
import { toast } from '@/components/ui/Toast';
import { useQuranPlans, useDeleteQuranPlan, segmentReversed, isOpenPlan, isSlice, type QuranPlan } from '@/lib/queries/quranPlan';
import { isReversedRange, orientSlice, surahName } from '@/lib/quranRange';
import { fmtDateShort } from '@/lib/date';
import { usePortalStore } from '@/lib/store/portalStore';
import { useAppTheme } from '@/lib/hooks/useAppTheme';
import { useScreenEdges } from '@/components/layout/useScreenEdges';

type AppTheme = ReturnType<typeof useAppTheme>;

const STATUS_VARIANT: Record<QuranPlan['status'], 'green' | 'gold' | 'gray'> = {
  'نشطة': 'green',
  'متوقفة': 'gold',
  'منتهية': 'gray',
};

function targetLabel(plan: QuranPlan): string {
  if (plan.targetType === 'track') {
    return plan.track ? (typeof plan.track === 'object' ? plan.track.title : plan.track) : '—';
  }
  return `${plan.students?.length ?? 0} طالب`;
}

function pointLabel(p: { surahNumber: number; ayah: number }) {
  return `${surahName(p.surahNumber)} : ${p.ayah}`;
}

/** One label/value line in the plan card's detail grid. */
function InfoRow({ icon, label, value, full, onPress }: {
  icon: React.ReactNode; label: string; value: string; full?: boolean; onPress?: () => void;
}) {
  const theme = useAppTheme();
  const s = useMemo(() => createS(theme), [theme]);
  return (
    <View style={[s.infoRow, full ? s.infoRowFull : s.infoRowHalf]}>
      {icon}
      <View style={{ flex: 1 }}>
        <Text style={s.infoLabel}>{label}</Text>
        {onPress ? (
          <Pressable onPress={onPress} hitSlop={6} accessibilityRole="link">
            <Text style={[s.infoValue, s.infoLink]} numberOfLines={2}>{value} ←</Text>
          </Pressable>
        ) : (
          <Text style={s.infoValue} numberOfLines={2}>{value}</Text>
        )}
      </View>
    </View>
  );
}

function PlanCard({ plan, onPress, onEdit, onDuplicate, onDelete, onViewTrack }: {
  plan: QuranPlan;
  onViewTrack: () => void;
  onPress: () => void;
  onEdit: () => void;
  onDuplicate: () => void;
  onDelete: () => void;
}) {
  const theme = useAppTheme();
  const s = useMemo(() => createS(theme), [theme]);
  const hasToday = plan.todayAssignments.length > 0;
  const progressLabel = plan.juzProgress
    ? `${plan.juzProgress.completed} / ${plan.juzProgress.total} جزء`
    : `${plan.progress?.percent ?? 0}%`;

  const targetIcon = plan.targetType === 'track'
    ? <IconCalendarEvent size={15} color={theme.textMuted} />
    : <IconUsers size={15} color={theme.textMuted} />;


  return (
    <Pressable onPress={onPress}>
      <Card>
        <View style={s.headRow}>
          <View style={s.headBadges}>
            <Badge label={plan.status} variant={STATUS_VARIANT[plan.status]} />
            <Text style={s.typeTag}>{plan.type}</Text>
            {isOpenPlan(plan) && <Badge label="ورد حر" variant="gold" />}
          </View>
          <View style={s.rowActions}>
            <IconButton onPress={onEdit} accessibilityLabel="تعديل الخطة">
              <IconPencil size={15} color={theme.text} />
            </IconButton>
            <IconButton onPress={onDuplicate} accessibilityLabel="نسخ الخطة">
              <IconCopy size={15} color={theme.text} />
            </IconButton>
            <IconButton tone="danger" onPress={onDelete} accessibilityLabel="حذف الخطة">
              <IconTrash size={15} color={theme.red} />
            </IconButton>
          </View>
        </View>

        <Text style={s.title}>{plan.name}</Text>
        {!!plan.description && <Text style={s.description}>{plan.description}</Text>}

        <View style={s.infoGrid}>
          <InfoRow
            icon={targetIcon}
            label="الهدف"
            value={targetLabel(plan)}
            onPress={plan.targetType === 'track' ? onViewTrack : undefined}
          />

          {plan.endType === 'date' && plan.endDate ? (
            <InfoRow icon={<IconCalendarDue size={15} color={theme.textMuted} />} label="ينتهي في" value={fmtDateShort(plan.endDate)} full />
          ) : (
            <InfoRow
              icon={<IconCalendarDue size={15} color={theme.textMuted} />}
              label="عدد الأيام النشطة"
              value={String(plan.activeDaysCount ?? '—')}
              full
            />
          )}
        </View>

        {/* Each type gets its own days, range and page count. */}
        {plan.segments.map((seg) => (
          <View key={seg.type} style={s.segBox}>
            <Text style={s.segTitle}>{seg.type}</Text>
            <View style={s.infoGrid}>
              <InfoRow icon={<IconCalendarWeek size={15} color={theme.textMuted} />} label="الأيام" value={seg.days.join('، ')} full />
              {seg.rangeStart && seg.rangeEnd && seg.pageRange ? (
                <>
                  <InfoRow icon={<IconBook size={15} color={theme.textMuted} />} label="من" value={pointLabel(seg.rangeStart)} />
                  <InfoRow icon={<IconBook2 size={15} color={theme.textMuted} />} label="إلى" value={pointLabel(seg.rangeEnd)} />
                  <InfoRow
                    icon={<IconFiles size={15} color={theme.textMuted} />}
                    label="عدد الصفحات"
                    value={seg.pageRange.pageCount === 1
                      ? `صفحة ${seg.pageRange.pageStart}`
                      : `${seg.pageRange.pageCount} (${seg.pageRange.pageStart}-${seg.pageRange.pageEnd})`}
                    full
                  />
                </>
              ) : (
                <InfoRow icon={<IconBook size={15} color={theme.textMuted} />} label="الورد" value="يُسجَّل ما حفظه الطالب في الحلقة" full />
              )}
            </View>
          </View>
        ))}

        {!!plan.progress && (
          <View style={{ marginTop: 4 }}>
            <View style={s.progressHead}>
              <View style={s.progressLabelRow}>
                <IconProgress size={14} color={theme.textMuted} />
                <Text style={s.progressLabel}>تقدّم الخطة</Text>
              </View>
              <Text style={s.progressValue}>{progressLabel}</Text>
            </View>
            <ProgressBar value={plan.progress.percent} showPercent={false} />
            <Text style={s.progressSub}>
              {plan.progress.completed} / {plan.progress.total} يوم ({plan.progress.percent}%)
            </Text>
          </View>
        )}

        <View style={[s.assignmentBox, !hasToday && { backgroundColor: theme.cream }]}>
          <View style={s.progressLabelRow}>
            <IconCalendarStar size={14} color={hasToday ? theme.green : theme.textMuted} />
            <Text style={[s.assignmentLabel, !hasToday && { color: theme.textMuted }]}>الجزء المطلوب اليوم</Text>
          </View>
          {hasToday ? plan.todayAssignments.map((entry, idx) => {
            if (!isSlice(entry)) {
              return (
                <Text key={idx} style={s.assignmentText}>
                  <Text style={s.assignmentType}>{entry.type} · </Text>
                  ورد حر — يُسجَّل في الحلقة
                </Text>
              );
            }
            // Direction is per segment — orient by the type actually due today.
            const a = orientSlice(entry, segmentReversed(plan, entry.type));
            return (
              <Text key={idx} style={s.assignmentText}>
                <Text style={s.assignmentType}>{entry.type} · </Text>
                {surahName(a.surahStart)} : {a.ayahStart} — {surahName(a.surahEnd)} : {a.ayahEnd}
                <Text style={s.assignmentType}> (صفحة {a.pageStart}{a.pageEnd !== a.pageStart ? ` - ${a.pageEnd}` : ''})</Text>
              </Text>
            );
          }) : (
            <Text style={s.mutedSm}>لا يوجد جزء مخصص لليوم</Text>
          )}
        </View>
      </Card>
    </Pressable>
  );
}

export default function TeacherPlans() {
  const edges = useScreenEdges();
  const theme = useAppTheme();
  const s = useMemo(() => createS(theme), [theme]);
  const router = useRouter();
  const profileId = usePortalStore((st) => st.authUser?.profileId);
  const { data: plans = [], isLoading, isRefetching, refetch } = useQuranPlans({ teacher: profileId });
  const deletePlan = useDeleteQuranPlan();
  const [pendingDelete, setPendingDelete] = useState<QuranPlan | null>(null);
  const openAdd = () => router.push({ pathname: '/(portal)/teacher/plan-form', params: { mode: 'create' } } as any);

  return (
    <SafeAreaView style={s.safe} edges={edges}>
      <ScrollView
        contentContainerStyle={s.page}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={isRefetching} onRefresh={refetch} colors={[theme.spinner]} tintColor={theme.spinner} />}
      >
        <View style={s.topRow}>
          <Text style={s.pageTitle}>الخطط القرآنية</Text>
          <Pressable
            style={s.addBtn}
            onPress={openAdd}
          >
            <IconPlus size={16} color={theme.white} />
            <Text style={s.addBtnText}>خطة جديدة</Text>
          </Pressable>
        </View>

        {isLoading && <SkeletonRows count={3} rowHeight={140} />}

        {!isLoading && plans.length === 0 && (
          <View style={s.emptyBox}>
            <Text style={s.muted}>لا توجد خطط قرآنية بعد</Text>
            <Text style={s.mutedSm}>أنشئ أول خطة حفظ أو مراجعة لحلقتك أو لطلابك</Text>
            <Button label="+ خطة جديدة" onPress={openAdd} style={{ marginTop: 12 }} />
          </View>
        )}

        {plans.map((p) => (
          <PlanCard
            key={p._id}
            plan={p}
            onPress={() => router.push({ pathname: '/(portal)/teacher/plan-detail', params: { id: p._id } } as any)}
            onEdit={() => router.push({ pathname: '/(portal)/teacher/plan-form', params: { mode: 'edit', id: p._id } } as any)}
            onDuplicate={() => router.push({ pathname: '/(portal)/teacher/plan-form', params: { mode: 'duplicate', id: p._id } } as any)}
            onDelete={() => setPendingDelete(p)}
            onViewTrack={() => router.push('/(portal)/teacher/tracks' as any)}
          />
        ))}
      </ScrollView>

      <ConfirmDialog
        visible={!!pendingDelete}
        title="حذف الخطة"
        message="ستُحذف الخطة نهائياً ولا يمكن التراجع."
        pending={deletePlan.isPending}
        pendingLabel="جارٍ الحذف..."
        confirmLabel="حذف"
        onCancel={() => setPendingDelete(null)}
        onConfirm={() => {
          if (!pendingDelete) return;
          deletePlan.mutate(pendingDelete._id, {
            onSuccess: () => setPendingDelete(null),
            onError: (e) => toast.error((e as Error).message),
          });
        }}
      />
    </SafeAreaView>
  );
}

function createS(theme: AppTheme) {
  return StyleSheet.create({
    safe: { flex: 1, backgroundColor: theme.bg },
    page: { padding: theme.pagePadding, gap: 14 },
    topRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
    pageTitle: { fontSize: 16, fontFamily: theme.fontCairoBold, color: theme.text },
    addBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: theme.greenAccent, borderRadius: theme.radiusSm, paddingHorizontal: 14, paddingVertical: 10 },
    addBtnText: { color: theme.white, fontFamily: theme.fontCairoBold, fontSize: 13 },
    muted: { fontSize: 15, color: theme.text, fontFamily: theme.fontCairoBold, textAlign: 'center' },
    headRow: { flexDirection: 'row', gap: 6, marginBottom: 8, justifyContent: 'space-between', alignItems: 'flex-start' },
    headBadges: { flexDirection: 'row', gap: 6, flexWrap: 'wrap', flex: 1 },
    rowActions: { flexDirection: 'row', gap: 6 },
    segBox: { marginTop: 4, paddingTop: 10, borderTopWidth: 1, borderTopColor: theme.border },
    description: { fontSize: 12, color: theme.textMuted, fontFamily: theme.fontCairo, marginTop: 6 },
    infoGrid: { flexDirection: 'row', flexWrap: 'wrap', rowGap: 8, columnGap: 12, marginVertical: 12 },
    infoRow: { flexDirection: 'row', gap: 7, alignItems: 'flex-start' },
    infoRowHalf: { width: '46%' },
    infoRowFull: { width: '100%' },
    infoLabel: { fontSize: 10, color: theme.textMuted, fontFamily: theme.fontCairo },
    infoLink: { color: theme.green, textDecorationLine: 'underline' },
    assignmentType: { fontFamily: theme.fontCairo, color: theme.textMuted },
    infoValue: { fontSize: 12, fontFamily: theme.fontCairoBold, color: theme.text, marginTop: 1 },
    progressHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 5 },
    progressLabelRow: { flexDirection: 'row', alignItems: 'center', gap: 5 },
    progressLabel: { fontSize: 11, fontFamily: theme.fontCairoBold, color: theme.textMuted },
    progressValue: { fontSize: 11, fontFamily: theme.fontCairoBold, color: theme.green },
    progressSub: { fontSize: 10, fontFamily: theme.fontCairo, color: theme.textMuted, marginTop: 3 },
    assignmentLabel: { fontSize: 11, fontFamily: theme.fontCairoBold, color: theme.green },
    emptyBox: { alignItems: 'center', gap: 4, paddingVertical: 24 },
    mutedSm: { fontSize: 12, color: theme.textMuted, fontFamily: theme.fontCairo, textAlign: 'center' },
    segBlock: { marginTop: 10, paddingTop: 10, borderTopWidth: 1, borderTopColor: theme.border },
    segTitle: { fontSize: 12, fontFamily: theme.fontCairoBold, color: theme.green, marginBottom: 6 },
    typeTag: { fontSize: 11, backgroundColor: theme.bg, color: theme.textMuted, borderRadius: 6, paddingHorizontal: 8, paddingVertical: 2, fontFamily: theme.fontCairo },
    title: { fontSize: 15, fontFamily: theme.fontCairoBold, color: theme.text },
    subInfo: { fontSize: 12, color: theme.textMuted, fontFamily: theme.fontCairo, marginTop: 2 },
    assignmentBox: { backgroundColor: theme.greenPale, borderRadius: 10, padding: 10, marginTop: 12, gap: 4 },
    assignmentText: { fontSize: 12, fontFamily: theme.fontCairoBold, color: theme.greenDark },
  });
}
