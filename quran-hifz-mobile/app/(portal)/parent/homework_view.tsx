import { useMemo } from 'react';
import { ScrollView, View, StyleSheet, RefreshControl } from 'react-native';
import Text from '@/components/ui/Text';
import { SafeAreaView } from 'react-native-safe-area-context';
import Alert from '@/components/ui/Alert';
import Card from '@/components/ui/Card';
import CardHeader from '@/components/ui/CardHeader';
import Badge from '@/components/ui/Badge';
import { SkeletonRows } from '@/components/ui/Skeleton';
import ChildSelector from '@/components/domain/ChildSelector';
import { useParentChildren, useChildHomework } from '@/lib/queries/parent';
import { usePortalStore } from '@/lib/store/portalStore';
import { useAppTheme } from '@/lib/hooks/useAppTheme';
import { AR_LOCALE } from '@/lib/date';
import Empty from '@/components/ui/Empty';

export default function ParentHomeworkView() {
  const theme = useAppTheme();
  const selectedChildId = usePortalStore((s) => s.selectedChildId);
  const { data: children = [] } = useParentChildren();
  const childId = selectedChildId ?? children[0]?._id;

  const childName = children.find((c) => c._id === childId)?.name;

  const { data, isLoading, isRefetching, refetch } = useChildHomework(childId);
  const group = data?.group ?? [];
  const individual = data?.individual ?? [];

  const s = useMemo(() => StyleSheet.create({
    safe: { flex: 1, backgroundColor: theme.bg },
    page: { padding: 16, gap: 14 },
    muted: { fontSize: 13, color: theme.textMuted, fontFamily: theme.fontCairo, textAlign: 'center', paddingVertical: 16 },
    item: { paddingVertical: 12, gap: 6 },
    border: { borderTopWidth: 1, borderTopColor: theme.border },
    title: { fontSize: 13, fontFamily: theme.fontCairoBold, color: theme.text },
    desc: { fontSize: 12, color: theme.textMuted, fontFamily: theme.fontCairo },
    badgeRow: { flexDirection: 'row', gap: 8 },
  }), [theme]);

  return (
    <SafeAreaView style={s.safe} edges={['bottom']}>
      <ScrollView
        contentContainerStyle={s.page}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={isRefetching} onRefresh={refetch} tintColor={theme.spinner} colors={[theme.spinner]} />
        }
      >
        <ChildSelector />
        <Alert variant="info">واجبات ابنك الجماعية والفردية المُكلَّف بها من المعلم.</Alert>

        <Card>
          <CardHeader title="الواجبات الجماعية" />
          {isLoading && <SkeletonRows count={2} rowHeight={44} />}
          {!isLoading && group.length === 0 && <Empty title="لا توجد واجبات جماعية" doodle="clipboard" />}
          {group.map((hw, i) => (
            <View key={hw._id} style={[s.item, i > 0 && s.border]}>
              <Text style={s.title}>{hw.title}</Text>
              {!!hw.description && <Text style={s.desc}>{hw.description}</Text>}
              {/* dueDay is the label the teacher actually set ("الثلاثاء"); the
                  date is the fallback for older records that lack it. */}
              <Badge
                label={`الموعد: ${hw.dueDay || new Date(hw.dueDate).toLocaleDateString(AR_LOCALE)}`}
                variant="gold"
              />
            </View>
          ))}
        </Card>
        <Card>
          <CardHeader title={childName ? `واجبات خاصة بـ ${childName}` : 'الواجبات الفردية'} />
          {isLoading && <SkeletonRows count={2} rowHeight={44} />}
          {!isLoading && individual.length === 0 && <Empty title="لا توجد واجبات فردية حالياً — ممتاز!" doodle="award" />}
          {individual.map((hw, i) => (
            <View key={hw._id} style={[s.item, i > 0 && s.border]}>
              <Text style={s.title}>{hw.type} — {hw.segment}</Text>
              {!!hw.notes && <Text style={s.desc}>{hw.notes}</Text>}
              <View style={s.badgeRow}>
                <Badge label={`الموعد: ${new Date(hw.dueDate).toLocaleDateString(AR_LOCALE)}`} variant="gold" />
                <Badge
                  label={hw.status}
                  variant={hw.status === 'مراجع' ? 'green' : hw.status === 'متأخر' ? 'red' : 'gray'}
                />
              </View>
            </View>
          ))}
        </Card>
      </ScrollView>
    </SafeAreaView>
  );
}
