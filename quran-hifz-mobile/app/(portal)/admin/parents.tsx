import { useMemo, useState } from 'react';
import { View, StyleSheet } from 'react-native';
import Text from '@/components/ui/Text';
import AdminList from '@/components/ui/list/AdminList';
import ListRow from '@/components/ui/list/ListRow';
import { showRowMenu } from '@/components/ui/list/rowMenu';
import { IconCircleCheck, IconUserHeart } from '@tabler/icons-react-native';
import Badge from '@/components/ui/Badge';
import Alert from '@/components/ui/Alert';
import { toast } from '@/components/ui/Toast';
import Button from '@/components/ui/Button';
import BottomSheet from '@/components/ui/BottomSheet';
import FormGroup from '@/components/forms/FormGroup';
import FormInput from '@/components/forms/FormInput';
import FormSelect from '@/components/forms/FormSelect';
import {
  useAdminParents, useCreateParent, useUpdateParent, useLinkChild, useUnlinkChild,
  type ParentUser,
} from '@/lib/queries/adminParents';
import { useStudents } from '@/lib/queries/students';
import { useAppTheme } from '@/lib/hooks/useAppTheme';
import { usePortalStore } from '@/lib/store/portalStore';
import type { ApiError } from '@/lib/api';

import { ChildChip, EMPTY_ADD, type AddForm, type EditForm, type Credentials } from '@/components/domain/admin-parents/parts';

export default function AdminParents() {
  const theme = useAppTheme();
  const readOnly = usePortalStore((st) => st.readOnly);
  const { data: parents = [], isLoading, isError, isRefetching, refetch } = useAdminParents();
  const { data: students = [], isRefetching: studentsRefetching, refetch: refetchStudents } = useStudents();

  const refreshing = isRefetching || studentsRefetching;
  const onRefresh = () => {
    refetch();
    refetchStudents();
  };
  const createParent = useCreateParent();
  const updateParent = useUpdateParent();
  const linkChild = useLinkChild();
  const unlinkChild = useUnlinkChild();


  const [addOpen, setAddOpen] = useState(false);
  const [addForm, setAddForm] = useState<AddForm>(EMPTY_ADD);
  const [addError, setAddError] = useState('');
  const [credentials, setCredentials] = useState<Credentials | null>(null);

  const [editItem, setEditItem] = useState<ParentUser | null>(null);
  const [editForm, setEditForm] = useState<EditForm>({ name: '', email: '', newPassword: '' });
  const [editError, setEditError] = useState('');

  const [linkParent, setLinkParent] = useState<ParentUser | null>(null);
  const [selectedStudentId, setSelectedStudentId] = useState('');

  const styles = useMemo(() => StyleSheet.create({
    childLabel: { fontSize: 11, fontFamily: theme.fontCairo, color: theme.textMuted },
    childrenWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
    sheetBody: { paddingHorizontal: 18, paddingTop: 8, gap: 12 },
    sheetTitle: { fontSize: 15, fontFamily: theme.fontCairoBold, color: theme.text, paddingHorizontal: 18, marginBottom: 4 },
    credCenter: { alignItems: 'center', paddingBottom: 4 },
    credBox: {
      backgroundColor: theme.greenPale, borderRadius: theme.radius, padding: 14, gap: 10,
    },
    credLabel: { fontSize: 11, fontFamily: theme.fontCairoBold, color: theme.textMuted },
    credValue: { fontSize: 14, fontFamily: theme.fontCairoBold, color: theme.text, writingDirection: 'ltr', textAlign: 'left' },
  }), [theme]);

  function setAddField<K extends keyof AddForm>(key: K, value: string) {
    setAddForm((p) => ({ ...p, [key]: value }));
  }
  function setEditField<K extends keyof EditForm>(key: K, value: string) {
    setEditForm((p) => ({ ...p, [key]: value }));
  }

  function openAdd() {
    setAddForm(EMPTY_ADD);
    setAddError('');
    setAddOpen(true);
  }

  function openEdit(p: ParentUser) {
    setEditForm({ name: p.name, email: p.email, newPassword: '' });
    setEditError('');
    setEditItem(p);
  }

  function openLink(p: ParentUser) {
    setSelectedStudentId('');
    setLinkParent(p);
  }

  async function handleCreate() {
    if (!addForm.name.trim()) { setAddError('الاسم مطلوب'); return; }
    if (!addForm.email.trim()) { setAddError('البريد الإلكتروني مطلوب'); return; }
    if (!addForm.password) { setAddError('كلمة المرور مطلوبة'); return; }
    setAddError('');
    try {
      const res = await createParent.mutateAsync({
        name: addForm.name.trim(),
        email: addForm.email.trim(),
        password: addForm.password,
      });
      setAddOpen(false);
      setCredentials(res.credentials);
    } catch (e) {
      setAddError((e as ApiError).message);
    }
  }

  async function handleUpdate() {
    if (!editItem) return;
    if (!editForm.name.trim()) { setEditError('الاسم مطلوب'); return; }
    setEditError('');
    try {
      await updateParent.mutateAsync({
        parentId: editItem._id,
        name: editForm.name.trim(),
        email: editForm.email.trim() || undefined,
        newPassword: editForm.newPassword.trim() || undefined,
      });
      setEditItem(null);
    } catch (e) {
      setEditError((e as ApiError).message);
    }
  }

  async function handleLink() {
    if (!linkParent || !selectedStudentId) return;
    try {
      await linkChild.mutateAsync({ parentId: linkParent._id, studentId: selectedStudentId });
      setSelectedStudentId('');
      // Keep the sheet's local view of this parent's children in sync for the "already linked" list.
      setLinkParent((p) => (p && p._id === linkParent._id
        ? { ...p, children: [...p.children, { _id: selectedStudentId, name: students.find((s) => s._id === selectedStudentId)?.name ?? '', path: '' }] }
        : p));
    } catch {
      // already linked / server rejected — silently ignored, matching web behavior
    }
  }

  async function handleUnlink(parentId: string, studentId: string) {
    try {
      await unlinkChild.mutateAsync({ parentId, studentId });
    } catch (e) {
      toast.error((e as ApiError).message);
      return;
    }
    setLinkParent((p) => (p && p._id === parentId ? { ...p, children: p.children.filter((c) => c._id !== studentId) } : p));
  }


  const linkedIds = new Set(linkParent?.children.map((c) => c._id) ?? []);
  const availableStudents = students.filter((s) => !linkedIds.has(s._id));
  // Label carries the halqa so the picker's search matches name OR track, like web.
  const studentOptions = availableStudents.map((s) => {
    const track = typeof s.track === 'object' && s.track ? s.track.title : '';
    return { value: s._id, label: track ? `${s.name} — ${track}` : s.name };
  });

  return (
    <AdminList
      items={parents}
      keyOf={(p) => p._id}
      isLoading={isLoading}
      isError={isError}
      errorText="تعذّر تحميل بيانات أولياء الأمور"
      isRefetching={refreshing}
      onRefresh={onRefresh}
      search={{
        placeholder: 'ابحث بالاسم أو البريد',
        matches: (p, q) => p.name.toLowerCase().includes(q.toLowerCase()) || p.email.toLowerCase().includes(q.toLowerCase()),
      }}
      emptyTitle="لا يوجد أولياء أمور مسجلون بعد"
      emptyIcon={(c) => <IconUserHeart size={26} color={c} />}
      noMatchTitle="لا توجد نتائج مطابقة لبحثك"
      fab={readOnly ? undefined : { label: 'إضافة ولي أمر', onPress: openAdd }}
      renderRow={(p, i) => (
        <ListRow
          divider={i > 0}
          title={p.name}
          subtitle={p.children.length ? `الأبناء: ${p.children.map((c) => c.name.split(' ')[0]).join('، ')}` : 'لا يوجد أبناء مرتبطون'}
          trailing={!p.isActive ? <Badge label="غير نشط" variant="gray" /> : undefined}
          onPress={readOnly ? undefined : () => openLink(p)}
          onLongPress={readOnly ? undefined : () => showRowMenu(p.name, [
            { label: 'تعديل', onPress: () => openEdit(p) },
            { label: 'ربط الأبناء', onPress: () => openLink(p) },
          ])}
        />
      )}
    >

      {/* Add parent */}
      <BottomSheet visible={addOpen} onClose={() => setAddOpen(false)} snapPoints={['65%']}>
        <Text style={styles.sheetTitle}>إضافة ولي أمر جديد</Text>
        <View style={styles.sheetBody}>
          {!!addError && <Alert variant="error">{addError}</Alert>}
          <FormGroup label="الاسم الكامل" required>
            <FormInput value={addForm.name} onChangeText={(v) => setAddField('name', v)} placeholder="اسم ولي الأمر" />
          </FormGroup>
          <FormGroup label="البريد الإلكتروني" required>
            <FormInput value={addForm.email} onChangeText={(v) => setAddField('email', v)} placeholder="parent@example.com" autoCapitalize="none" keyboardType="email-address" />
          </FormGroup>
          <FormGroup label="كلمة المرور" required>
            <FormInput value={addForm.password} onChangeText={(v) => setAddField('password', v)} placeholder="6 أحرف على الأقل" secureTextEntry />
          </FormGroup>
          <Button
            label={createParent.isPending ? 'جارٍ الإنشاء...' : 'إنشاء الحساب'}
            onPress={handleCreate}
            loading={createParent.isPending}
            fullWidth
          />
        </View>
      </BottomSheet>

      {/* Created credentials */}
      <BottomSheet visible={!!credentials} onClose={() => setCredentials(null)} snapPoints={['50%']}>
        <View style={styles.sheetBody}>
          <View style={styles.credCenter}>
            <IconCircleCheck size={40} color={theme.green} />
            <Text style={[styles.sheetTitle, { paddingHorizontal: 0, marginTop: 10 }]}>تم إنشاء حساب ولي الأمر</Text>
            <Text style={{ fontSize: 12, fontFamily: theme.fontCairo, color: theme.textMuted, textAlign: 'center', marginTop: 4 }}>
              احتفظ ببيانات الدخول وأرسلها لولي الأمر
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

      {/* Edit parent */}
      <BottomSheet visible={!!editItem} onClose={() => setEditItem(null)} snapPoints={['65%']}>
        <Text style={styles.sheetTitle}>تعديل بيانات ولي الأمر</Text>
        <View style={styles.sheetBody}>
          {!!editError && <Alert variant="error">{editError}</Alert>}
          <FormGroup label="الاسم الكامل" required>
            <FormInput value={editForm.name} onChangeText={(v) => setEditField('name', v)} />
          </FormGroup>
          <FormGroup label="البريد الإلكتروني">
            <FormInput value={editForm.email} onChangeText={(v) => setEditField('email', v)} autoCapitalize="none" keyboardType="email-address" />
          </FormGroup>
          <FormGroup label="كلمة مرور جديدة">
            <FormInput value={editForm.newPassword} onChangeText={(v) => setEditField('newPassword', v)} placeholder="اتركه فارغاً إن لم تُرد تغييرها" secureTextEntry />
          </FormGroup>
          <Button
            label={updateParent.isPending ? 'جارٍ الحفظ...' : 'حفظ التعديلات'}
            onPress={handleUpdate}
            loading={updateParent.isPending}
            fullWidth
          />
        </View>
      </BottomSheet>

      {/* Link child */}
      <BottomSheet visible={!!linkParent} onClose={() => setLinkParent(null)} snapPoints={['65%']}>
        <Text style={styles.sheetTitle}>{linkParent ? `ربط طالب بـ ${linkParent.name}` : ''}</Text>
        <View style={styles.sheetBody}>
          {linkParent && linkParent.children.length > 0 && (
            <View style={{ gap: 6 }}>
              <Text style={styles.childLabel}>الأبناء الحاليون:</Text>
              <View style={styles.childrenWrap}>
                {linkParent.children.map((c) => (
                  <ChildChip key={c._id} name={c.name} theme={theme} onRemove={readOnly ? undefined : () => handleUnlink(linkParent._id, c._id)} />
                ))}
              </View>
            </View>
          )}
          <FormGroup label="اختر الطالب">
            <FormSelect
              options={studentOptions}
              value={selectedStudentId}
              onChange={setSelectedStudentId}
              placeholder="ابحث باسم الطالب أو الحلقة…"
              searchable
            />
          </FormGroup>
          <Button
            label={linkChild.isPending ? 'جارٍ الربط...' : 'ربط'}
            onPress={handleLink}
            disabled={!selectedStudentId}
            loading={linkChild.isPending}
            fullWidth
          />
        </View>
      </BottomSheet>
    </AdminList>
  );
}
