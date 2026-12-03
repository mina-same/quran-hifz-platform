import { useMemo } from 'react';
import { View } from 'react-native';
import * as Clipboard from 'expo-clipboard';
import { IconAlertTriangle } from '@tabler/icons-react-native';
import Text from '@/components/ui/Text';
import { AR_LOCALE } from '@/lib/date';
import { useAppTheme } from '@/lib/hooks/useAppTheme';
import type { ReportChanges } from '@/lib/queries/dailyReports';
import { toAr } from './text';
import { createS } from './styles';

/* ─── changes box ──────────────────────────────────────────────────────── */

/** "2.5" → «٢٫٥»; words (e.g. attendance) unchanged. */
const val = (v: string) => (v && /^\d+(\.\d+)?$/.test(v) ? toAr(Number(v)).replace('.', '٫') : v || '—');

const SECTION_LABEL: Record<ReportChanges['sections'][number]['key'], string> = {
  struggling: 'المتعثرون',
  absent: 'الغائبون',
  excused: 'المعتذرون',
};

/** «عُدّلت التقييمات بعد الإرسال» — what changed in the records since the report was sent. */
export function ReportChangesBox({ changes, children }: { changes: ReportChanges; children?: React.ReactNode }) {
  const theme = useAppTheme();
  const s = useMemo(() => createS(theme), [theme]);
  const c = theme.tone.gold;
  return (
    <View style={[s.changes, { backgroundColor: c.bg, borderColor: c.border }]}>
      <View style={s.changesHead}>
        <IconAlertTriangle size={16} color={c.text} />
        <Text style={[s.bold, { color: c.text, flex: 1 }]}>عُدّلت التقييمات أو الحضور بعد إرسال التقرير</Text>
      </View>
      {changes.sections.map((sec) => (
        <Text key={sec.key} style={[s.small, { color: c.text }]}>
          <Text style={s.bold}>{SECTION_LABEL[sec.key]}: </Text>
          {[
            ...sec.added.map((n) => `+ أُضيف ${n}`),
            ...sec.removed.map((n) => `− خرج ${n}`),
            ...sec.changed.map((x) => `${x.name}: ${x.from || '—'} ← ${x.to || '—'}`),
          ].join(' · ')}
        </Text>
      ))}
      {changes.present && (
        <Text style={[s.small, { color: c.text }]}>
          <Text style={s.bold}>الحضور: </Text>{toAr(changes.present.from)} ← {toAr(changes.present.to)}
        </Text>
      )}
      {changes.grades?.map((g, i) => (
        <Text key={i} style={[s.small, { color: c.text }]}>
          <Text style={s.bold}>{g.studentName}: </Text>
          {g.changes.map((x) => `${x.label} ${val(x.from)} ← ${val(x.to)}`).join(' · ')}
          {` (${g.editedByName} · ${new Date(g.at).toLocaleString(AR_LOCALE, { hour: 'numeric', minute: '2-digit', day: 'numeric', month: 'short' })})`}
        </Text>
      ))}
      {children}
    </View>
  );
}
