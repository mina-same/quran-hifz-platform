import { useMemo, useState } from 'react';
import { ScrollView, View, StyleSheet, RefreshControl } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { IconTrash, IconInfoCircle } from '@tabler/icons-react-native';
import Text from '@/components/ui/Text';
import Card from '@/components/ui/Card';
import Alert from '@/components/ui/Alert';
import { SkeletonRows } from '@/components/ui/Skeleton';
import FormSelect from '@/components/forms/FormSelect';
import { useDrafts, type Drafts } from '@/lib/queries/drafts';
import { useAppTheme } from '@/lib/hooks/useAppTheme';
import { useScreenEdges } from '@/components/layout/useScreenEdges';

type Kind = keyof Drafts;
type Row = { id: string; kind: Kind; name: string; detail: string; deletedAt: string };

const KINDS: [Kind, string][] = [
  ['tracks', 'المسارات'],
  ['masajid', 'المساجد'],
  ['students', 'الطلاب'],
  ['teachers', 'المعلمون'],
  ['parents', 'أولياء الأمور'],
  ['supervisors', 'المشرفون'],
];
const KIND_ONE: Record<Kind, string> = {
  tracks: 'مسار', masajid: 'مسجد', students: 'طالب', teachers: 'معلم', parents: 'ولي أمر', supervisors: 'مشرف',
};

function rowsOf(d: Drafts): Row[] {
  const rows: Row[] = [
    ...d.tracks.map((x) => ({ id: x._id, kind: 'tracks' as const, name: x.title, detail: x.masjid?.name ?? '', deletedAt: x.deletedAt })),
    ...d.masajid.map((x) => ({ id: x._id, kind: 'masajid' as const, name: x.name, detail: x.location ?? '', deletedAt: x.deletedAt })),
    ...d.students.map((x) => ({ id: x._id, kind: 'students' as const, name: x.name, detail: x.track?.title ?? '', deletedAt: x.deletedAt })),
    ...d.teachers.map((x) => ({ id: x._id, kind: 'teachers' as const, name: x.name, detail: '', deletedAt: x.deletedAt })),
    ...d.parents.map((x) => ({ id: x._id, kind: 'parents' as const, name: x.name, detail: x.email ?? '', deletedAt: x.deletedAt })),
    ...d.supervisors.map((x) => ({ id: x._id, kind: 'supervisors' as const, name: x.name, detail: x.email ?? '', deletedAt: x.deletedAt })),
  ];
  return rows.sort((a, b) => b.deletedAt.localeCompare(a.deletedAt));
}

const dateOf = (iso: string) =>
  new Date(iso).toLocaleString('ar', { day: 'numeric', month: 'long', year: 'numeric', hour: 'numeric', minute: '2-digit', numberingSystem: 'latn' });

/**
 * «المسودات» (web parity): everything deleted from the app. View only —
 * restoring is done by a developer. Admin only (not in the supervisor menu).
 */
export default function AdminDraftsScreen() {
  const theme = useAppTheme();
  const edges = useScreenEdges();
  const s = useMemo(() => createStyles(theme), [theme]);
  const { data, isLoading, isError, error, refetch, isRefetching } = useDrafts();
  const [kind, setKind] = useState<Kind | ''>('');

  const all = useMemo(() => (data ? rowsOf(data) : []), [data]);
  const rows = kind ? all.filter((r) => r.kind === kind) : all;
  const kindOptions = [
    { value: '', label: `الكل (${all.length})` },
    ...KINDS.map(([k, label]) => ({ value: k, label: `${label} (${data?.[k].length ?? 0})` })),
  ];

  return (
    <SafeAreaView style={s.safe} edges={edges}>
      <ScrollView
        contentContainerStyle={s.page}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={isRefetching} onRefresh={refetch} />}
      >
        <Text style={s.title}>المسودات</Text>
        <View style={s.noteRow}>
          <IconInfoCircle size={15} color={theme.textMuted} />
          <Text style={s.note}>كل ما حُذف من النظام يُحفظ هنا للاطلاع فقط. لاسترجاع أي عنصر تواصل مع المطوّر.</Text>
        </View>

        <Card style={s.filters}>
          <FormSelect value={kind} onChange={(v) => setKind(v as Kind | '')} options={kindOptions} placeholder="الكل" title="النوع" />
          <Text style={s.count}>{rows.length} عنصر</Text>
        </Card>

        {isError && <Alert variant="error">{(error as Error).message}</Alert>}

        {isLoading ? (
          <SkeletonRows count={4} />
        ) : rows.length === 0 ? (
          <Card style={s.empty}>
            <IconTrash size={22} color={theme.textMuted} />
            <Text style={s.emptyText}>لا توجد عناصر محذوفة</Text>
          </Card>
        ) : (
          rows.map((r) => (
            <Card key={`${r.kind}-${r.id}`} style={s.item}>
              <Text style={s.name}>{r.name}</Text>
              <Text style={s.meta}>{KIND_ONE[r.kind]}{r.detail ? ` · ${r.detail}` : ''}</Text>
              <Text style={s.meta}>حُذف {dateOf(r.deletedAt)}</Text>
            </Card>
          ))
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

function createStyles(theme: ReturnType<typeof useAppTheme>) {
  return StyleSheet.create({
    safe: { flex: 1, backgroundColor: theme.bg },
    page: { padding: theme.pagePadding, gap: 12 },
    title: { fontFamily: theme.fontCairoBold, fontSize: 18, color: theme.text },
    noteRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
    note: { flex: 1, fontFamily: theme.fontCairo, fontSize: 13, color: theme.textMuted },
    filters: { gap: 10 },
    count: { fontFamily: theme.fontCairoBold, fontSize: 13, color: theme.textMuted },
    empty: { alignItems: 'center', gap: 8, paddingVertical: 28 },
    emptyText: { fontFamily: theme.fontCairo, fontSize: 13, color: theme.textMuted, textAlign: 'center' },
    item: { gap: 6 },
    name: { fontFamily: theme.fontCairoBold, fontSize: 15, color: theme.text },
    meta: { fontFamily: theme.fontCairo, fontSize: 12, color: theme.textMuted },
  });
}
