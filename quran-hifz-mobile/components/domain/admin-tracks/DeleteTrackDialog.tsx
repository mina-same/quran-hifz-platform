import { useState } from 'react';
import { View, KeyboardAvoidingView, Platform, Modal } from 'react-native';
import { IconArchive, IconTrash } from '@tabler/icons-react-native';
import Text from '@/components/ui/Text';
import Pressable from '@/components/ui/Pressable';
import Button from '@/components/ui/Button';
import { toast } from '@/components/ui/Toast';
import FormInput from '@/components/forms/FormInput';
import { useDeleteOrArchiveTrack, type Track } from '@/lib/queries/tracks';
import { useAppTheme } from '@/lib/hooks/useAppTheme';
import { ARCHIVE_NEEDED_MSG } from './helpers';
import { useTracksStyles } from './styles';

/** Delete a track; when it has history the server refuses, and the dialog
 * switches to «أرشفة» behind a type-the-name confirmation (web parity). */
export default function DeleteTrackDialog({ tracks, deleteId, onClose }: { tracks: Track[]; deleteId: string | null; onClose: () => void }) {
  const theme = useAppTheme();
  const s = useTracksStyles();
  const deleteTrack = useDeleteOrArchiveTrack();
  const [needsArchive, setNeedsArchive] = useState(false);
  const [archiveConfirmText, setArchiveConfirmText] = useState('');

  function closeDeleteDialog() {
    onClose();
    setNeedsArchive(false);
    setArchiveConfirmText('');
  }

  const target = tracks.find((t) => t._id === deleteId);
  const confirmMatches = !!target?.title && archiveConfirmText.trim() === target.title.trim();

  async function runDelete(archive: boolean) {
    if (!deleteId) return;
    try {
      await deleteTrack.mutateAsync({ id: deleteId, archive });
      closeDeleteDialog();
    } catch (e) {
      const message = (e as Error).message;
      if (!archive && message === ARCHIVE_NEEDED_MSG) setNeedsArchive(true);
      else toast.error(message);
    }
  }

  return (
    <>
      {/* Plain RN Modal is fine here: no FormSelect inside, only a TextInput. */}
      <Modal visible={!!deleteId} transparent animationType="fade" onRequestClose={closeDeleteDialog}>
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <Pressable haptic="none" style={s.overlay} onPress={closeDeleteDialog}>
          <Pressable haptic="none" style={s.dialog} onPress={() => {}}>
            {!needsArchive ? (
              <>
                <View style={s.dialogIcon}>
                  <IconTrash size={26} color={theme.red} />
                </View>
                <Text style={s.dialogTitle}>حذف المسار</Text>
                <Text style={s.dialogBody}>سيُحذف المسار وينتقل إلى المسودات، ولا يمكن استرجاعه من التطبيق.</Text>
              </>
            ) : (
              <>
                <View style={[s.dialogIcon, { backgroundColor: theme.tone.gold.bg }]}>
                  <IconArchive size={26} color={theme.tone.gold.text} />
                </View>
                <Text style={s.dialogTitle}>لا يمكن حذف هذا المسار نهائياً</Text>
                <Text style={s.dialogBody}>
                  يوجد سجلات تاريخية مرتبطة به (حضور، تقييمات، واجبات...). يمكنك بدلاً من ذلك <Text style={s.bold}>أرشفته</Text>: يختفي من كل مكان في التطبيق نهائياً، لكن سجلاته التاريخية تبقى محفوظة. لا يمكن التراجع عن هذا الإجراء.
                </Text>
                <Text style={[s.dialogBody, { marginTop: 10 }]}>
                  للتأكيد، اكتب اسم المسار: <Text style={s.bold}>{target?.title}</Text>
                </Text>
                <View style={s.confirmInput}>
                  <FormInput
                    value={archiveConfirmText}
                    onChangeText={setArchiveConfirmText}
                    placeholder={target?.title}
                    style={{ textAlign: 'center' }}
                  />
                </View>
              </>
            )}
            <View style={s.dialogActions}>
              <View style={s.flex1}>
                {!needsArchive ? (
                  <Button
                    label={deleteTrack.isPending ? 'جارٍ الحذف...' : 'حذف'}
                    variant="danger"
                    fullWidth
                    onPress={() => runDelete(false)}
                    disabled={deleteTrack.isPending}
                  />
                ) : (
                  <Button
                    label={deleteTrack.isPending ? 'جارٍ الأرشفة...' : 'أرشفة نهائياً'}
                    variant="danger"
                    fullWidth
                    onPress={() => runDelete(true)}
                    disabled={!confirmMatches || deleteTrack.isPending}
                  />
                )}
              </View>
              <View style={s.flex1}>
                <Button label="إلغاء" variant="ghost" fullWidth onPress={closeDeleteDialog} />
              </View>
            </View>
          </Pressable>
        </Pressable>
        </KeyboardAvoidingView>
      </Modal>
    </>
  );
}
