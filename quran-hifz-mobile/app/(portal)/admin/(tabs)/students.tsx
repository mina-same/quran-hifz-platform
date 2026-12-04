import { useMemo, useState } from 'react';
import { FlatList, View, StyleSheet, RefreshControl } from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { IconUsers, IconSearch } from '@tabler/icons-react-native';
import Text from '@/components/ui/Text';
import Alert from '@/components/ui/Alert';
import Empty from '@/components/ui/Empty';
import { SkeletonRows } from '@/components/ui/Skeleton';
import SearchBar from '@/components/ui/list/SearchBar';
import FilterChips from '@/components/ui/list/FilterChips';
import ListRow from '@/components/ui/list/ListRow';
import Fab from '@/components/ui/list/Fab';
import { showRowMenu } from '@/components/ui/list/rowMenu';
import AdminDeleteStudentDialog from '@/components/domain/AdminDeleteStudentDialog';
import { useStudents, useDeleteStudentWithParent, type Student } from '@/lib/queries/students';
import { useDebouncedValue } from '@/lib/hooks/useDebouncedValue';
import { useAppTheme } from '@/lib/hooks/useAppTheme';
import { usePortalStore } from '@/lib/store/portalStore';
import { matchesGenderScope } from '@/lib/constants/genderScope';
import { toAr, splitHalqaTitle } from '@/lib/format';

type StatusFilter = 'all' | Student['status'];

/** «الإتقان أ · جامع النور» — the student's halqa and its masjid, one line. */
function context(st: Student): string {
  const track = typeof st.track === 'object' ? st.track : null;
  const masjid = track && typeof track.masjid === 'object' ? track.masjid?.name : undefined;
  if (!track?.title) return [st.path, masjid].filter(Boolean).join(' · ');
  const { name, place } = splitHalqaTitle(track.title, masjid);
  return [name, place].filter(Boolean).join(' · ');
}

const attTone = (pct: number): 'green' | 'gold' | 'red' => (pct >= 90 ? 'green' : pct >= 75 ? 'gold' : 'red');

/** Admin › الطلاب: pinned search + status chips over a virtualised list of compact rows. */
export default function AdminStudents() {
  const theme = useAppTheme();
  const router = useRouter();
  const genderScope = usePortalStore((st) => st.genderScope);
  const readOnly = usePortalStore((st) => st.readOnly);
  const { data: all = [], isLoading, isError, isRefetching, refetch } = useStudents();
  const deleteStudent = useDeleteStudentWithParent();

  const [search, setSearch] = useState('');
  const [status, setStatus] = useState<StatusFilter>('all');
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const q = useDebouncedValue(search.trim(), 300);

  const students = useMemo(
    () => all.filter((st) => matchesGenderScope(typeof st.track === 'string' ? undefined : st.track.masjid, genderScope)),
    [all, genderScope],
  );
  const count = (s: StatusFilter) => (s === 'all' ? students.length : students.filter((st) => st.status === s).length);
  const rows = students.filter((st) => (status === 'all' || st.status === status) && (!q || st.name.includes(q)));

  const open = (id: string) => router.push({ pathname: '/(portal)/admin/student-form', params: { id } } as never);

  async function handleDelete(withParent: boolean) {
    if (!deleteId) return;
    try {
      await deleteStudent.mutateAsync({ id: deleteId, withParent });
    } finally {
      setDeleteId(null);
    }
  }

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: theme.bg }]} edges={['top']}>
      <View style={styles.top}>
        <Text style={[styles.title, { color: theme.text, fontFamily: theme.fontExtraBold }]} accessibilityRole="header">الطلاب</Text>
        <SearchBar value={search} onChangeText={setSearch} placeholder="ابحث باسم الطالب" />
        <FilterChips<StatusFilter>
          value={status}
          onChange={setStatus}
          options={[
            { id: 'all', label: 'الكل', count: count('all') },
            { id: 'active', label: 'نشط', count: count('active') },
            { id: 'new', label: 'جديد', count: count('new') },
            { id: 'inactive', label: 'غير نشط', count: count('inactive') },
          ]}
        />
      </View>

      {isError && <View style={styles.pad}><Alert variant="error">تعذّر تحميل بيانات الطلاب</Alert></View>}

      {isLoading ? (
        <View style={styles.pad}><SkeletonRows count={8} /></View>
      ) : (
        <FlatList
          data={rows}
          keyExtractor={(st) => st._id}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{ paddingBottom: 96 }}
          refreshControl={<RefreshControl refreshing={isRefetching} onRefresh={refetch} colors={[theme.spinner]} tintColor={theme.spinner} />}
          ListEmptyComponent={
            students.length === 0
              ? <Empty title="لا يوجد طلاب مسجلون بعد" icon={(c) => <IconUsers size={26} color={c} />} />
              : <Empty title={q ? 'لا يوجد طالب بهذا الاسم' : 'لا يوجد طلاب بهذه الحالة'} hint="جرّب اسماً آخر أو حالة أخرى" icon={(c) => <IconSearch size={26} color={c} />} />
          }
          renderItem={({ item: st, index }) => {
            const tone = theme.tone[attTone(st.attendancePct)];
            return (
              <ListRow
                divider={index > 0}
                title={st.name}
                subtitle={context(st)}
                trailing={
                  <View style={[styles.pill, { backgroundColor: tone.bg }]} accessibilityLabel={`الحضور ${toAr(st.attendancePct)}٪`}>
                    <Text style={{ fontSize: 12, fontFamily: theme.fontBold, color: tone.text }}>{`${toAr(st.attendancePct)}٪`}</Text>
                  </View>
                }
                onPress={readOnly ? undefined : () => open(st._id)}
                onLongPress={readOnly ? undefined : () => showRowMenu(st.name, [
                  { label: 'تعديل', onPress: () => open(st._id) },
                  { label: 'حذف', destructive: true, onPress: () => setDeleteId(st._id) },
                ])}
              />
            );
          }}
        />
      )}

      {!readOnly && <Fab label="تسجيل طالب" onPress={() => router.push('/(portal)/admin/register' as never)} />}

      <AdminDeleteStudentDialog
        visible={!!deleteId}
        linkedParent={students.find((st) => st._id === deleteId)?.parentName}
        pending={deleteStudent.isPending}
        onConfirm={handleDelete}
        onCancel={() => setDeleteId(null)}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  top: { paddingHorizontal: 16, paddingTop: 8, paddingBottom: 10, gap: 10 },
  title: { fontSize: 24, lineHeight: 34 },
  pad: { paddingHorizontal: 16 },
  pill: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 999 },
});
