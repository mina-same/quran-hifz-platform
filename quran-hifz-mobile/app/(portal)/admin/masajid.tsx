import { useState } from 'react';
import { useRouter } from 'expo-router';
import { IconBuildingArch } from '@tabler/icons-react-native';
import ConfirmDialog from '@/components/ui/ConfirmDialog';
import { toast } from '@/components/ui/Toast';
import AdminList from '@/components/ui/list/AdminList';
import ListRow from '@/components/ui/list/ListRow';
import FilterChips from '@/components/ui/list/FilterChips';
import { showRowMenu } from '@/components/ui/list/rowMenu';
import { useMasajid, useDeleteMasjid } from '@/lib/queries/masajid';
import { usePortalStore } from '@/lib/store/portalStore';
import { countedAr, HALQAS } from '@/lib/format';

type Gender = 'all' | 'male' | 'female';

/** Admin › المساجد والدور النسائية: compact rows (location · halqas), بنين/بنات chips. */
export default function AdminMasajid() {
  const router = useRouter();
  const genderScope = usePortalStore((st) => st.genderScope);
  const readOnly = usePortalStore((st) => st.readOnly);
  const { data: all = [], isLoading, isError, isRefetching, refetch } = useMasajid();
  const scoped = genderScope === 'all' ? all : all.filter((m) => m.gender === genderScope);
  const [gender, setGender] = useState<Gender>('all');
  const masajid = gender === 'all' ? scoped : scoped.filter((m) => m.gender === gender);
  const deleteMasjid = useDeleteMasjid();
  const [deleteId, setDeleteId] = useState<string | null>(null);

  const edit = (id?: string) =>
    router.push((id ? { pathname: '/(portal)/admin/masjid-form', params: { id } } : '/(portal)/admin/masjid-form') as never);

  async function handleDelete() {
    if (!deleteId) return;
    try {
      await deleteMasjid.mutateAsync(deleteId);
      setDeleteId(null);
    } catch (e) {
      toast.error((e as Error).message);
    }
  }

  return (
    <AdminList
      items={masajid}
      keyOf={(m) => m._id}
      isLoading={isLoading}
      isError={isError}
      errorText="تعذّر تحميل المساجد"
      isRefetching={isRefetching}
      onRefresh={refetch}
      search={{ placeholder: 'ابحث باسم المسجد أو الحي', matches: (m, q) => m.name.includes(q) || m.location.includes(q) }}
      filters={genderScope === 'all' ? (
        <FilterChips<Gender>
          value={gender}
          onChange={setGender}
          options={[
            { id: 'all', label: 'الكل', count: scoped.length },
            { id: 'male', label: 'بنين', count: scoped.filter((m) => m.gender === 'male').length },
            { id: 'female', label: 'بنات', count: scoped.filter((m) => m.gender === 'female').length },
          ]}
        />
      ) : undefined}
      emptyTitle="لا توجد مساجد مسجلة بعد"
      emptyIcon={(c) => <IconBuildingArch size={26} color={c} />}
      noMatchTitle="لا يوجد مسجد بهذا الاسم"
      fab={readOnly ? undefined : { label: 'مسجد جديد', onPress: () => edit() }}
      renderRow={(m, i) => (
        <ListRow
          divider={i > 0}
          title={m.name}
          subtitle={[m.location, countedAr(m.tracks?.length ?? 0, HALQAS)].filter(Boolean).join(' · ')}
          onPress={readOnly ? undefined : () => edit(m._id)}
          onLongPress={readOnly ? undefined : () => showRowMenu(m.name, [
            { label: 'تعديل', onPress: () => edit(m._id) },
            { label: 'حذف', destructive: true, onPress: () => setDeleteId(m._id) },
          ])}
        />
      )}
    >
      <ConfirmDialog
        visible={!!deleteId}
        title="حذف المسجد"
        message="سيتم حذف المسجد نهائياً. هذا الإجراء لا يمكن التراجع عنه."
        pending={deleteMasjid.isPending}
        onConfirm={handleDelete}
        onCancel={() => setDeleteId(null)}
      />
    </AdminList>
  );
}
