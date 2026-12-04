import { useState } from 'react';
import { View } from 'react-native';
import { useRouter } from 'expo-router';
import { IconChalkboard } from '@tabler/icons-react-native';
import Badge from '@/components/ui/Badge';
import ConfirmDialog from '@/components/ui/ConfirmDialog';
import { toast } from '@/components/ui/Toast';
import AdminList from '@/components/ui/list/AdminList';
import ListRow from '@/components/ui/list/ListRow';
import { showRowMenu } from '@/components/ui/list/rowMenu';
import { useTeachers, useDeleteTeacher } from '@/lib/queries/teachers';
import { useTracks } from '@/lib/queries/tracks';
import { usePortalStore } from '@/lib/store/portalStore';
import { teacherIdsInScope } from '@/lib/constants/genderScope';
import { countedAr, HALQAS, STUDENTS } from '@/lib/format';

const ratingVariant = (r: string) =>
  (r === 'ممتاز' ? 'green' : r === 'جيد جداً' ? 'gold' : r === 'جيد' ? 'blue' : 'gray') as 'green' | 'gold' | 'blue' | 'gray';

/** Admin › المعلمون: one compact row per teacher (halqas · students, rating); tap to edit, long-press for more. */
export default function AdminTeachers() {
  const router = useRouter();
  const genderScope = usePortalStore((st) => st.genderScope);
  const readOnly = usePortalStore((st) => st.readOnly);
  const { data: all = [], isLoading, isError, isRefetching, refetch } = useTeachers();
  const { data: tracks = [] } = useTracks();
  const inScope = teacherIdsInScope(tracks, genderScope);
  const teachers = genderScope === 'all' ? all : all.filter((t) => inScope.has(t._id));
  const deleteTeacher = useDeleteTeacher();
  const [deleteId, setDeleteId] = useState<string | null>(null);

  const edit = (id?: string) =>
    router.push((id ? { pathname: '/(portal)/admin/teacher-form', params: { id } } : '/(portal)/admin/teacher-form') as never);

  async function handleDelete() {
    if (!deleteId) return;
    try {
      await deleteTeacher.mutateAsync(deleteId);
      setDeleteId(null);
    } catch (e) {
      toast.error((e as Error).message);
    }
  }

  return (
    <AdminList
      items={teachers}
      keyOf={(t) => t._id}
      isLoading={isLoading}
      isError={isError}
      errorText="تعذّر تحميل بيانات المعلمين"
      isRefetching={isRefetching}
      onRefresh={refetch}
      search={{ placeholder: 'ابحث باسم المعلم', matches: (t, q) => t.name.includes(q) || !!t.phone?.includes(q) }}
      emptyTitle="لا يوجد معلمون مسجلون"
      emptyIcon={(c) => <IconChalkboard size={26} color={c} />}
      noMatchTitle="لا يوجد معلم بهذا الاسم"
      fab={readOnly ? undefined : { label: 'إضافة معلم', onPress: () => edit() }}
      renderRow={(t, i) => (
        <ListRow
          divider={i > 0}
          title={t.name}
          subtitle={`${countedAr(t.tracksCount ?? 0, HALQAS)} · ${countedAr(t.studentCount ?? 0, STUDENTS)}`}
          trailing={
            <View style={{ flexDirection: 'row', gap: 6 }}>
              {t.status !== 'active' && <Badge label="غير نشط" variant="gray" />}
              {!!t.rating && <Badge label={t.rating} variant={ratingVariant(t.rating)} />}
            </View>
          }
          onPress={readOnly ? undefined : () => edit(t._id)}
          onLongPress={readOnly ? undefined : () => showRowMenu(t.name, [
            { label: 'تعديل', onPress: () => edit(t._id) },
            { label: 'حذف', destructive: true, onPress: () => setDeleteId(t._id) },
          ])}
        />
      )}
    >
      <ConfirmDialog
        visible={!!deleteId}
        title="حذف المعلم"
        message="سيتم حذف المعلم نهائياً. هذا الإجراء لا يمكن التراجع عنه."
        pending={deleteTeacher.isPending}
        onConfirm={handleDelete}
        onCancel={() => setDeleteId(null)}
      />
    </AdminList>
  );
}
