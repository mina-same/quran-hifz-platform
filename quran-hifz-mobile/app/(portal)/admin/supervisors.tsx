import { useMemo, useState } from 'react';
import { View, StyleSheet } from 'react-native';
import { toast } from '@/components/ui/Toast';
import Text from '@/components/ui/Text';
import { IconCircleCheck, IconShieldCheck } from '@tabler/icons-react-native';
import AdminList from '@/components/ui/list/AdminList';
import ListRow from '@/components/ui/list/ListRow';
import { showRowMenu } from '@/components/ui/list/rowMenu';
import Badge from '@/components/ui/Badge';
import Alert from '@/components/ui/Alert';
import Button from '@/components/ui/Button';
import BottomSheet from '@/components/ui/BottomSheet';
import ConfirmDialog from '@/components/ui/ConfirmDialog';
import FormGroup from '@/components/forms/FormGroup';
import FormInput from '@/components/forms/FormInput';
import FormSelect from '@/components/forms/FormSelect';
import {
  useAdminSupervisors, useCreateSupervisor, useDeleteSupervisor,
} from '@/lib/queries/adminSupervisors';
import { useAppTheme } from '@/lib/hooks/useAppTheme';
import type { ApiError } from '@/lib/api';

// Same بنين/بنات labels as the admin gender-scope switcher (MoreSheet.tsx).
const GENDER_OPTIONS = [
  { value: 'male', label: 'بنين' },
  { value: 'female', label: 'بنات' },
];

type AddForm = { name: string; email: string; password: string; gender: 'male' | 'female' };
const EMPTY_ADD: AddForm = { name: '', email: '', password: '', gender: 'male' };

type Credentials = { email: string; password: string };

export default function AdminSupervisors() {
  const theme = useAppTheme();
  const { data: supervisors = [], isLoading, isError, isRefetching, refetch } = useAdminSupervisors();
  const createSupervisor = useCreateSupervisor();
  const deleteSupervisor = useDeleteSupervisor();

  const [addOpen, setAddOpen] = useState(false);
  const [addForm, setAddForm] = useState<AddForm>(EMPTY_ADD);
  const [addError, setAddError] = useState('');
  const [credentials, setCredentials] = useState<Credentials | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const deleteName = supervisors.find((s) => s._id === deleteId)?.name ?? '';

  const styles = useMemo(() => StyleSheet.create({
    sheetBody: { paddingHorizontal: 18, paddingTop: 8, gap: 12 },
    sheetTitle: { fontSize: 15, fontFamily: theme.fontCairoBold, color: theme.text, paddingHorizontal: 18, marginBottom: 4 },
    credCenter: { alignItems: 'center', paddingBottom: 4 },
    credBox: { backgroundColor: theme.greenPale, borderRadius: theme.radius, padding: 14, gap: 10 },
    credLabel: { fontSize: 11, fontFamily: theme.fontCairoBold, color: theme.textMuted },
    credValue: { fontSize: 14, fontFamily: theme.fontCairoBold, color: theme.text, writingDirection: 'ltr', textAlign: 'left' },
  }), [theme]);

  function setAddField<K extends keyof AddForm>(key: K, value: AddForm[K]) {
    setAddForm((p) => ({ ...p, [key]: value }));
  }

  function openAdd() {
    setAddForm(EMPTY_ADD);
    setAddError('');
    setAddOpen(true);
  }

  async function handleCreate() {
    if (!addForm.name.trim()) { setAddError('الاسم مطلوب'); return; }
    if (!addForm.email.trim()) { setAddError('البريد الإلكتروني مطلوب'); return; }
    if (!addForm.password) { setAddError('كلمة المرور مطلوبة'); return; }
    setAddError('');
    try {
      const res = await createSupervisor.mutateAsync({
        name: addForm.name.trim(),
        email: addForm.email.trim(),
        password: addForm.password,
        gender: addForm.gender,
      });
      setAddOpen(false);
      setCredentials(res.credentials);
    } catch (e) {
      setAddError((e as ApiError).message);
    }
  }

  async function handleDelete() {
    if (!deleteId) return;
    try {
      await deleteSupervisor.mutateAsync(deleteId);
      setDeleteId(null);
    } catch (e) {
      toast.error((e as Error).message);
    }
  }

  return (
    <AdminList
      items={supervisors}
      keyOf={(sup) => sup._id}
      isLoading={isLoading}
      isError={isError}
      errorText="تعذّر تحميل بيانات المشرفين"
      isRefetching={isRefetching}
      onRefresh={refetch}
      emptyTitle="لا يوجد مشرفون مسجلون بعد"
      emptyIcon={(c) => <IconShieldCheck size={26} color={c} />}
      fab={{ label: 'إضافة مشرف', onPress: openAdd }}
      renderRow={(sup, i) => (
        <ListRow
          divider={i > 0}
          title={sup.name}
          subtitle={sup.email}
          trailing={
            <View style={{ flexDirection: 'row', gap: 6 }}>
              <Badge label={sup.gender === 'male' ? 'بنين' : 'بنات'} variant={sup.gender === 'male' ? 'blue' : 'gold'} />
              {!sup.isActive && <Badge label="غير نشط" variant="gray" />}
            </View>
          }
          onLongPress={() => showRowMenu(sup.name, [{ label: 'حذف', destructive: true, onPress: () => setDeleteId(sup._id) }])}
        />
      )}
    >

      {/* Add supervisor */}
      <BottomSheet visible={addOpen} onClose={() => setAddOpen(false)} snapPoints={['70%']}>
        <Text style={styles.sheetTitle}>إضافة مشرف جديد</Text>
        <View style={styles.sheetBody}>
          {!!addError && <Alert variant="error">{addError}</Alert>}
          <FormGroup label="الاسم الكامل" required>
            <FormInput value={addForm.name} onChangeText={(v) => setAddField('name', v)} placeholder="اسم المشرف" />
          </FormGroup>
          <FormGroup label="البريد الإلكتروني" required>
            <FormInput value={addForm.email} onChangeText={(v) => setAddField('email', v)} placeholder="supervisor@example.com" autoCapitalize="none" keyboardType="email-address" />
          </FormGroup>
          <FormGroup label="كلمة المرور" required>
            <FormInput value={addForm.password} onChangeText={(v) => setAddField('password', v)} placeholder="6 أحرف على الأقل" secureTextEntry />
          </FormGroup>
          <FormGroup label="النطاق" required>
            <FormSelect
              options={GENDER_OPTIONS}
              value={addForm.gender}
              onChange={(v) => setAddField('gender', v as 'male' | 'female')}
              placeholder="اختر النطاق"
            />
            <Text style={{ fontSize: 11, fontFamily: theme.fontCairo, color: theme.textMuted, marginTop: 4 }}>
              هذا النطاق ثابت ولا يمكن تغييره بعد إنشاء الحساب
            </Text>
          </FormGroup>
          <Button
            label={createSupervisor.isPending ? 'جارٍ الإنشاء...' : 'إنشاء الحساب'}
            onPress={handleCreate}
            loading={createSupervisor.isPending}
            fullWidth
          />
        </View>
      </BottomSheet>

      {/* Created credentials */}
      <BottomSheet visible={!!credentials} onClose={() => setCredentials(null)} snapPoints={['50%']}>
        <View style={styles.sheetBody}>
          <View style={styles.credCenter}>
            <IconCircleCheck size={40} color={theme.green} />
            <Text style={[styles.sheetTitle, { paddingHorizontal: 0, marginTop: 10 }]}>تم إنشاء حساب المشرف</Text>
            <Text style={{ fontSize: 12, fontFamily: theme.fontCairo, color: theme.textMuted, textAlign: 'center', marginTop: 4 }}>
              احتفظ ببيانات الدخول وأرسلها للمشرف
            </Text>
          </View>
          {credentials && (
            <View style={styles.credBox}>
              <View>
                <Text style={styles.credLabel}>البريد الإلكتروني</Text>
                <Text style={styles.credValue}>{credentials.email}</Text>
              </View>
              <View>
                <Text style={styles.credLabel}>كلمة المرور</Text>
                <Text style={styles.credValue}>{credentials.password}</Text>
              </View>
            </View>
          )}
          <Button label="حسناً" onPress={() => setCredentials(null)} fullWidth />
        </View>
      </BottomSheet>

      <ConfirmDialog
        visible={!!deleteId}
        title="حذف المشرف"
        message={`سيتم حذف حساب المشرف "${deleteName}" نهائياً. هذا الإجراء لا يمكن التراجع عنه.`}
        pending={deleteSupervisor.isPending}
        onConfirm={handleDelete}
        onCancel={() => setDeleteId(null)}
      />
    </AdminList>
  );
}
