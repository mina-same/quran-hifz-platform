import { StyleSheet } from 'react-native';
import * as Clipboard from 'expo-clipboard';
import { useAppTheme } from '@/lib/hooks/useAppTheme';

type AppTheme = ReturnType<typeof useAppTheme>;

export const createS = (theme: AppTheme) => StyleSheet.create({
  dateBar: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
    backgroundColor: theme.card, borderRadius: theme.radius, borderWidth: 1, borderColor: theme.border, padding: 8,
  },
  dateBtn: {
    width: 40, height: 40, borderRadius: theme.radiusSm, alignItems: 'center', justifyContent: 'center',
    backgroundColor: theme.cardAlt,
  },
  disabled: { opacity: 0.4 },
  dateMid: { flex: 1, alignItems: 'center' },
  dateDay: { fontFamily: theme.fontCairoBold, fontSize: 14, color: theme.text, textAlign: 'center' },
  sheet: {
    backgroundColor: theme.card, borderRadius: theme.radius, borderWidth: 1, borderColor: theme.border,
    padding: 14, gap: 10,
  },
  head: { gap: 2, alignItems: 'center', paddingBottom: 8, borderBottomWidth: 1, borderBottomColor: theme.border },
  title: { fontFamily: theme.fontCairoBold, fontSize: 15, color: theme.text, textAlign: 'center' },
  center: { fontSize: 13, color: theme.text, textAlign: 'center' },
  label: { fontFamily: theme.fontCairoBold, fontSize: 14, color: theme.text },
  section: { gap: 6 },
  secHead: { borderRadius: theme.radiusSm, paddingHorizontal: 10, paddingVertical: 6 },
  secTitle: { fontFamily: theme.fontCairoBold, fontSize: 13 },
  row: { gap: 2, paddingHorizontal: 4 },
  rowName: { fontFamily: theme.fontCairoBold, fontSize: 13, color: theme.text },
  rowArea: { fontSize: 12, color: theme.tone.gold.text },
  group: { gap: 4 },
  groupTitle: { fontFamily: theme.fontCairoBold, fontSize: 12, color: theme.textMuted },
  muted: { fontSize: 12, color: theme.textMuted },
  notes: { fontSize: 13, color: theme.text },
  closing: { fontSize: 13, color: theme.textMuted, textAlign: 'center' },
  changes: { borderWidth: 1, borderRadius: theme.radius, padding: 12, gap: 6 },
  changesHead: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  bold: { fontFamily: theme.fontCairoBold },
  small: { fontSize: 12, lineHeight: 19 },
});
