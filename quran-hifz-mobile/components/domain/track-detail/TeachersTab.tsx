import { View } from 'react-native';
import Text from '@/components/ui/Text';
import Card from '@/components/ui/Card';
import CardHeader from '@/components/ui/CardHeader';
import Button from '@/components/ui/Button';
import { toast } from '@/components/ui/Toast';
import FormSelect from '@/components/forms/FormSelect';
import { type Track } from '@/lib/queries/tracks';
import { useAppTheme } from '@/lib/hooks/useAppTheme';

import { IconPlus, IconUserPlus } from '@tabler/icons-react-native';
import { getTeacherName, getTeacherId, avatarInitials, avatarTone } from './helpers';
import { useTrackDetailStyles } from './styles';
import type { TrackDetailState } from './useTrackDetailState';

/** «المعلمون» tab: assigned teacher chips + add-a-teacher picker. */
export default function TeachersTab({ d, track }: { d: TrackDetailState; track: Track }) {
  const theme = useAppTheme();
  const s = useTrackDetailStyles();
  const { readOnly, allTeachers, addTeacherId, setAddTeacherId, addTeacherToTrack } = d;
  return (
        <Card>
          <CardHeader title="المعلمون" right={<Text style={s.chipCount}>{track.teachers.length} معلم</Text>} />
          {track.teachers.length === 0 ? (
            <Text style={s.muted}>لا يوجد معلمون مُسنَدون لهذا المسار</Text>
          ) : (
            <View style={s.chipWrap}>
              {track.teachers.map((tc, i) => {
                const name = getTeacherName(tc);
                const tone = avatarTone(theme, i);
                return (
                  <View key={name + i} style={[s.teacherChip, { backgroundColor: tone.bg }]}>
                    <View style={[s.chipAvatar, { backgroundColor: tone.text }]}>
                      <Text style={s.chipAvatarText}>{avatarInitials(name)}</Text>
                    </View>
                    <Text style={[s.chipName, { color: tone.text }]}>{name}</Text>
                  </View>
                );
              })}
            </View>
          )}
          {!readOnly && (() => {
            const availableTeachers = allTeachers.filter(
              (t) => !track.teachers.some((tc) => getTeacherId(tc) === t._id),
            );
            return (
              <View style={s.addTeacherBox}>
                <View style={s.iconLabel}>
                  <IconUserPlus size={14} color={theme.green} />
                  <Text style={s.addTeacherLabel}>إضافة معلم إلى هذا المسار</Text>
                </View>
                <View style={s.row}>
                  <View style={s.flex1}>
                    <FormSelect
                      value={addTeacherId}
                      onChange={setAddTeacherId}
                      options={availableTeachers.map((t) => ({ value: t._id, label: t.name }))}
                      placeholder="— اختر معلماً —"
                    />
                  </View>
                  <Button
                    label="إضافة"
                    icon={<IconPlus size={15} color={theme.white} />}
                    loading={addTeacherToTrack.isPending}
                    onPress={async () => {
                      if (!addTeacherId) return;
                      try {
                        await addTeacherToTrack.mutateAsync({ id: track._id, teacherId: addTeacherId });
                        setAddTeacherId('');
                        toast.success('تمت إضافة المعلم');
                      } catch (e) {
                        toast.error((e as Error).message);
                      }
                    }}
                    disabled={!addTeacherId || addTeacherToTrack.isPending}
                  />
                </View>
                {availableTeachers.length === 0 && (
                  <Text style={s.muted}>كل المعلمين المسجّلين مُسنَدون بالفعل لهذا المسار.</Text>
                )}
              </View>
            );
          })()}
        </Card>
  );
}
