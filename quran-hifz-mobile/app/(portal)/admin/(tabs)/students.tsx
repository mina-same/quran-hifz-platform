import { useMemo, useState } from 'react';
import { View, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import { IconUsers } from '@tabler/icons-react-native';
import Text from '@/components/ui/Text';
import AdminList from '@/components/ui/list/AdminList';
import FilterChips from '@/components/ui/list/FilterChips';
import ListRow from '@/components/ui/list/ListRow';
import { showRowMenu } from '@/components/ui/list/rowMenu';
import AdminDeleteStudentDialog from '@/components/domain/AdminDeleteStudentDialog';
import { useStudents, useDeleteStudentWithParent, type Student } from '@/lib/queries/students';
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

  const [status, setStatus] = useState<StatusFilter>('all');
  const [deleteId, setDeleteId] = useState<string | null>(null);

  const students = useMemo(
    () => all.filter((st) => matchesGenderScope(typeof st.track === 'string' ? undefined : st.track.masjid, genderScope)),
    [all, genderScope],
  );
  const count = (s: StatusFilter) => (s === 'all' ? students.length : students.filter((st) => st.status === s).length);
  const rows = status === 'all' ? students : students.filter((st) => st.status === status);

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
    <AdminList
      title="الطلاب"
      items={rows}
      keyOf={(st) => st._id}
      isLoading={isLoading}
      isError={isError}
      errorText="تعذّر تحميل بيانات الطلاب"
      isRefetching={isRefetching}
      onRefresh={refetch}
      search={{ placeholder: 'ابحث باسم الطالب', matches: (st, q) => st.name.includes(q) }}
      filters={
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
      }
      emptyTitle={students.length === 0 ? 'لا يوجد طلاب مسجلون بعد' : 'لا يوجد طلاب بهذه الحالة'}
      emptyIcon={(c) => <IconUsers size={26} color={c} />}
      noMatchTitle="لا يوجد طالب بهذا الاسم"
      fab={readOnly ? undefined : { label: 'تسجيل طالب', onPress: () => router.push('/(portal)/admin/register' as never) }}
      renderRow={(st, index) => {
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
    >
      <AdminDeleteStudentDialog
        visible={!!deleteId}
        linkedParent={students.find((st) => st._id === deleteId)?.parentName}
        pending={deleteStudent.isPending}
        onConfirm={handleDelete}
        onCancel={() => setDeleteId(null)}
      />
    </AdminList>
  );
}

const styles = StyleSheet.create({
  pill: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 999 },
});
