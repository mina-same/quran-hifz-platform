import { View } from 'react-native';
import Text from '@/components/ui/Text';
import Pressable from '@/components/ui/Pressable';
import { IconFilter, IconX } from '@tabler/icons-react-native';
import Card from '@/components/ui/Card';
import { useAppTheme } from '@/lib/hooks/useAppTheme';
import type {  } from '@/lib/queries/tracks';
import type {  } from '@/lib/queries/teachers';
import { studentsCount } from './helpers';
import { useReportsStyles } from './styles';
import type { ReportsData } from './useReportsData';

/** «نطاق التقرير»: all, or one halqa grouped under its masjid. */
export default function ScopePicker({ r, scopeAllLabel }: { r: ReportsData; scopeAllLabel: string }) {
  const theme = useAppTheme();
  const styles = useReportsStyles();
  const { scope, setScope, scopeGroups, students } = r;
  return (
        <Card>
          <View style={styles.scopeHead}>
            <View style={styles.scopeLabel}>
              <IconFilter size={14} color={theme.textMuted} />
              <Text style={styles.bold}>نطاق التقرير</Text>
            </View>
            {!!scope && (
              <Pressable style={styles.clearBtn} onPress={() => setScope('')} haptic="select">
                <IconX size={12} color={theme.textMuted} />
                <Text style={styles.clearText}>عرض كل الطلاب</Text>
              </Pressable>
            )}
          </View>
          <View style={[styles.chipRow, { marginTop: 10 }]}>
            <Pressable style={[styles.chip, scope === '' && styles.chipOn]} onPress={() => setScope('')} haptic="select">
              <Text style={[styles.chipText, scope === '' && styles.chipTextOn]}>{scopeAllLabel}</Text>
            </Pressable>
          </View>
          {scopeGroups.map((g) => (
            <View key={g.label} style={styles.scopeGroup}>
              <Text style={styles.scopeGroupLabel}>{g.label}</Text>
              <View style={styles.chipRow}>
                {g.tracks.map((t) => (
                  <Pressable key={t.value} style={[styles.chip, scope === t.value && styles.chipOn]} onPress={() => setScope(t.value)} haptic="select">
                    <Text style={[styles.chipText, scope === t.value && styles.chipTextOn]}>{t.label}</Text>
                  </Pressable>
                ))}
              </View>
            </View>
          ))}
          <Text style={[styles.scopeCount, { marginTop: 10 }]}>{studentsCount(students.length)} في هذا النطاق</Text>
        </Card>
  );
}
