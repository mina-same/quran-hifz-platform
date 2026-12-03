import { View } from 'react-native';
import Text from '@/components/ui/Text';
import Pressable from '@/components/ui/Pressable';
import Alert from '@/components/ui/Alert';
import Badge from '@/components/ui/Badge';
import Button from '@/components/ui/Button';
import {
  IconBook2, IconCheck, IconChevronDown, IconChevronUp,
  IconDeviceFloppy, IconEdit, IconLock, IconUserExclamation, IconX,
} from '@tabler/icons-react-native';
import SurahAyahPicker from '@/components/domain/SurahAyahPicker';
import OpenWardPicker from '@/components/domain/OpenWardPicker';
import DecimalInput from '@/components/forms/DecimalInput';
import { dayFinishPoint, dayDeltaAyahs, surahName } from '@/lib/quranRange';
import { useAppTheme } from '@/lib/hooks/useAppTheme';
import { avatarInitials, totalOf } from './helpers';
import { useRosterStyles } from './styles';
import type { RosterState } from './useRosterState';

/** One student of the roster: collapsed summary, or the expanded ward /
 * attendance / reached point / rubric scores / save controls. */
export default function StudentRow({ st, last, r, teacherId, readOnly, noActivePlan, renderExtra, saveStudent }: {
  st: { _id: string; name: string };
  last: boolean;
  r: RosterState;
  teacherId?: string;
  readOnly?: boolean;
  noActivePlan?: boolean;
  renderExtra?: (student: { _id: string; name: string }) => React.ReactNode;
  saveStudent: (studentId: string, studentName: string) => void;
}) {
  const theme = useAppTheme();
  const styles = useRosterStyles();
  const {
    evalFor, rubric, expandedStudentId, savedById, unlockedIds, isFutureDay, planCoversStudent, assignmentsForStudent,
    bulkEvaluate, lastSavedId, setExpandedStudentId, rubricTotalMax, openPlan, openTypes, reversedForStudent,
    setAttendance, openWardFor, suggestedFromFor, setOpenWardEdits, wardDirectionFor, setWardDirEdits,
    completedPointFor, setCompletedPoint, clampReached, reachedBounds, setScore, setUnlockedIds,
  } = r;
        const e = evalFor(st._id);
        // Absent and excused both mean "not present" — no grades, no ward.
        const isAbsent = e.attendanceStatus !== 'حاضر';
        const isExcused = e.attendanceStatus === 'مستأذن';
        const total = totalOf(e, rubric);
        const isExpanded = expandedStudentId === st._id;
        const hasSaved = !!savedById[st._id];
        const isUnlocked = unlockedIds.has(st._id);
        const locked = isFutureDay || !teacherId || readOnly || (hasSaved && !isUnlocked);
        const assignments = planCoversStudent(st._id) ? assignmentsForStudent(st._id) : [];
        const savingThis = bulkEvaluate.isPending && lastSavedId === st._id;


        return (
          <View style={[styles.row, !last && styles.rowBorder]}>
            <Pressable
              style={styles.rowTop}
              onPress={() => setExpandedStudentId((prev) => (prev === st._id ? null : st._id))}
            >
              <View style={styles.avatar}>
                <Text style={styles.avatarText}>{avatarInitials(st.name)}</Text>
              </View>
              <View style={styles.rowInfo}>
                <Text style={styles.name}>{st.name}</Text>
                <Text style={styles.sub}>
                  {hasSaved
                    ? `${e.attendanceStatus} — ${total}/${rubricTotalMax}${isUnlocked ? ' (وضع التعديل)' : ''}`
                    : 'لم يُسجَّل لهذا اليوم بعد'}
                </Text>
              </View>
              {isExpanded
                ? <IconChevronUp size={18} color={theme.textMuted} />
                : <IconChevronDown size={18} color={theme.textMuted} />}
            </Pressable>

            {isExpanded && (
              <View style={styles.body}>
                {openPlan ? (
                  <Text style={styles.sub}>
                    {openTypes.length > 0 && planCoversStudent(st._id)
                      ? `خطة بدون مقطع محدد — سجّل ما حفظه الطالب اليوم (${openTypes.join('، ')})`
                      : 'لا يوجد ورد لهذا اليوم'}
                  </Text>
                ) : assignments.length > 0 ? assignments.map((assignment) => {
                  // Swap the displayed endpoints for a reverse plan so the
                  // banner reads in the plan's own direction (back→front).
                  const reversed = reversedForStudent(st._id, assignment.type);
                  const from = reversed
                    ? { surah: assignment.surahEnd, ayah: assignment.ayahEnd, page: assignment.pageEnd }
                    : { surah: assignment.surahStart, ayah: assignment.ayahStart, page: assignment.pageStart };
                  const to = reversed
                    ? { surah: assignment.surahStart, ayah: assignment.ayahStart, page: assignment.pageStart }
                    : { surah: assignment.surahEnd, ayah: assignment.ayahEnd, page: assignment.pageEnd };
                  return (
                    <View key={assignment.type} style={styles.banner}>
                      <IconBook2 size={20} color={theme.green} />
                      <View style={{ flex: 1 }}>
                        <Text style={styles.bannerLabel}>
                          الورد المقرر{reversed ? ' · بالعكس' : ''}
                        </Text>
                        {assignments.length > 1 && (
                          <Badge
                            label={assignment.type}
                            variant={assignment.type === 'حفظ' ? 'green' : 'gold'}
                            style={{ marginTop: 4, alignSelf: 'flex-start' }}
                          />
                        )}
                        <Text style={styles.bannerRange}>
                          {surahName(from.surah)} : {from.ayah} ← {surahName(to.surah)} : {to.ayah}
                        </Text>
                        <View style={styles.pillRow}>
                          <Text style={styles.pill}>
                            {from.page !== to.page
                              ? `من صفحة ${from.page} إلى صفحة ${to.page}`
                              : `صفحة ${from.page}`}
                          </Text>
                          <Text style={styles.pill}>الجزء {assignment.juz}</Text>
                        </View>
                      </View>
                    </View>
                  );
                }) : (
                  <Text style={styles.sub}>لا يوجد جزء مخصص لهذا اليوم</Text>
                )}

                {hasSaved && !isUnlocked && !isFutureDay && (
                  <Alert variant="success" icon={<IconLock size={16} color={theme.tone.green.text} />}>
                    تم تسجيل حضور وتقييم {st.name} لهذا اليوم. اضغط "تعديل" لتصحيح البيانات.
                  </Alert>
                )}

                <View style={styles.toggleRow}>
                  <Pressable
                    haptic="select"
                    disabled={locked}
                    onPress={() => setAttendance(st._id, 'حاضر')}
                    style={[
                      styles.toggle,
                      !isAbsent && { backgroundColor: theme.greenPale, borderColor: theme.greenAccent },
                      locked && styles.disabled,
                    ]}
                  >
                    <IconCheck size={14} color={!isAbsent ? theme.green : theme.textMuted} />
                    <Text style={[styles.toggleText, !isAbsent && { color: theme.green, fontFamily: theme.fontCairoBold }]}>حاضر</Text>
                  </Pressable>
                  <Pressable
                    haptic="select"
                    disabled={locked}
                    onPress={() => setAttendance(st._id, 'غائب')}
                    style={[
                      styles.toggle,
                      isAbsent && !isExcused && { backgroundColor: theme.red + '20', borderColor: theme.red },
                      locked && styles.disabled,
                    ]}
                  >
                    <IconX size={14} color={isAbsent && !isExcused ? theme.red : theme.textMuted} />
                    <Text style={[styles.toggleText, isAbsent && !isExcused && { color: theme.red, fontFamily: theme.fontCairoBold }]}>غائب</Text>
                  </Pressable>
                  <Pressable
                    haptic="select"
                    disabled={locked}
                    onPress={() => setAttendance(st._id, 'مستأذن')}
                    style={[
                      styles.toggle,
                      isExcused && { backgroundColor: theme.bluePale, borderColor: theme.blue },
                      locked && styles.disabled,
                    ]}
                  >
                    <IconUserExclamation size={14} color={isExcused ? theme.blue : theme.textMuted} />
                    <Text style={[styles.toggleText, isExcused && { color: theme.blue, fontFamily: theme.fontCairoBold }]}>مستأذن</Text>
                  </Pressable>
                </View>

                {openPlan && !isAbsent && planCoversStudent(st._id) && openTypes.map((t) => (
                  <OpenWardPicker
                    key={t}
                    type={t}
                    showType={openTypes.length > 1}
                    value={openWardFor(st._id, t)}
                    suggestedFrom={suggestedFromFor(st._id, t)}
                    disabled={locked}
                    onChange={(v) => setOpenWardEdits((prev) => ({ ...prev, [`${st._id}::${t}`]: v }))}
                    direction={wardDirectionFor(st._id, t, true) ?? 'forward'}
                    onDirectionChange={(d) => setWardDirEdits((prev) => ({ ...prev, [`${st._id}::${t}`]: d }))}
                  />
                ))}

                {!openPlan && !isAbsent && assignments.map((assignment) => {
                  // "وصل إلى" and the leftover are both measured in the plan's
                  // own direction: a reverse day is worked from its high end
                  // down, so it's complete once the student reaches its low end.
                  const reversedHere = reversedForStudent(st._id, assignment.type);
                  const actualPoint = completedPointFor(st._id, assignment);
                  const delta = dayDeltaAyahs(assignment, reversedHere, actualPoint);
                  const isFull = delta === 0;
                  return (
                    <View key={assignment.type} style={styles.completionBox}>
                      <Text style={styles.completionLabel}>
                        الورد الفعلي — السورة والآية التي وصل إليها الطالب
                      </Text>
                      {assignments.length > 1 && (
                        <Badge
                          label={assignment.type}
                          variant={assignment.type === 'حفظ' ? 'green' : 'gold'}
                          style={{ alignSelf: 'flex-start' }}
                        />
                      )}
                      <SurahAyahPicker
                        value={actualPoint}
                        onChange={(v) => setCompletedPoint(st._id, assignment.type, clampReached(v, assignment, st._id))}
                        bounds={reachedBounds(assignment, st._id)}
                        disabled={locked}
                      />
                      <Text style={styles.wardRange}>
                        {reversedHere
                          ? `من ${surahName(assignment.surahEnd)} : ${assignment.ayahEnd} إلى ${surahName(assignment.surahStart)} : ${assignment.ayahStart}`
                          : `من ${surahName(assignment.surahStart)} : ${assignment.ayahStart} إلى ${surahName(assignment.surahEnd)} : ${assignment.ayahEnd}`}
                      </Text>
                      {!isFull && !locked && (
                        <Button
                          label="الورد كامل"
                          variant="ghost"
                          size="sm"
                          onPress={() => setCompletedPoint(st._id, assignment.type, dayFinishPoint(assignment, reversedHere))}
                        />
                      )}
                      <Text style={[styles.completionHint, { color: delta >= 0 ? theme.green : theme.gold }]}>
                        {isFull
                          ? 'سيُسجَّل كمكتمل'
                          : delta > 0
                            ? `سمّع ${delta} آية إضافية — سيتم خصمها من باقي أيام خطته`
                            : `سيتم تعويض ${-delta} آية في باقي أيام خطته`}
                      </Text>
                    </View>
                  );
                })}

                {rubric.map((cat) => (
                  <View key={cat.key}>
                    <Text style={styles.catLabel}>{cat.label} (0-{cat.max})</Text>
                    <DecimalInput
                      value={isAbsent ? 0 : (e.scores[cat.key] ?? 0)}
                      editable={!(isAbsent || locked)}
                      accessibilityLabel={`درجة ${cat.label} من ${cat.max}`}
                      style={[styles.scoreInput, (isAbsent || locked) && styles.disabled]}
                      max={cat.max}
                      onChange={(n) => setScore(st._id, cat.key, n)}
                    />
                  </View>
                ))}
                <Text style={styles.totalLine}>المجموع {total}/{rubricTotalMax}</Text>

                {renderExtra?.(st)}

                {isFutureDay ? (
                  <Button label="اليوم لم يحن بعد" variant="ghost" disabled fullWidth />
                ) : readOnly ? (
                  <Button label="عرض فقط" variant="ghost" disabled fullWidth />
                ) : hasSaved && !isUnlocked ? (
                  <Button
                    label="تعديل"
                    variant="ghost"
                    fullWidth
                    icon={<IconEdit size={16} color={theme.green} />}
                    onPress={() => setUnlockedIds((prev) => new Set(prev).add(st._id))}
                  />
                ) : (
                  <Button
                    label={savingThis ? 'جارٍ الحفظ...' : isUnlocked ? 'حفظ التعديلات' : 'حفظ لهذا الطالب'}
                    fullWidth
                    loading={savingThis}
                    disabled={bulkEvaluate.isPending || !teacherId || noActivePlan}
                    icon={<IconDeviceFloppy size={16} color={theme.white} />}
                    onPress={() => saveStudent(st._id, st.name)}
                  />
                )}
              </View>
            )}
          </View>
        );
}
