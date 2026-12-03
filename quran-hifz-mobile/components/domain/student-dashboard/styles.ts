import { StyleSheet } from 'react-native';
import { useAppTheme } from '@/lib/hooks/useAppTheme';


type AppTheme = ReturnType<typeof useAppTheme>;

export function createStyles(theme: AppTheme) {
  const g = theme.goldScale;
  return StyleSheet.create({
    safe: { flex: 1, backgroundColor: theme.bg },
    page: { padding: theme.pagePadding, gap: 14, paddingBottom: 32 },
    mt: { marginTop: 14 },
    heroRow: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', gap: 12 },
    heroCaption: { fontSize: 13, fontFamily: theme.fontRegular, color: 'rgba(251,248,242,0.7)' },
    heroNumRow: { flexDirection: 'row', alignItems: 'baseline', gap: 8, marginTop: 2 },
    heroNum: { fontSize: 44, lineHeight: 54, fontFamily: theme.fontExtraBold, color: g[50], fontVariant: ['tabular-nums'] },
    heroGoal: { fontSize: 18, fontFamily: theme.fontBold, color: g[300] },
    heroPct: { fontSize: 22, fontFamily: theme.fontExtraBold, color: g[300], fontVariant: ['tabular-nums'] },
    heroFacts: { flexDirection: 'row', gap: 8, borderRadius: 12, backgroundColor: 'rgba(255,255,255,0.06)', padding: 12, marginTop: 4 },
    heroFact: { flex: 1, minWidth: 0 },
    heroFactLabel: { fontSize: 11, fontFamily: theme.fontRegular, color: 'rgba(251,248,242,0.6)' },
    heroFactValue: { fontSize: 13, fontFamily: theme.fontBold, color: g[50], marginTop: 2 },
    brandValue: { fontSize: 13, fontFamily: theme.fontBold, color: theme.brand },
    gradeList: { marginTop: 14, borderTopWidth: 1, borderTopColor: theme.input },
    gradeRow: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 10 },
    dashed: { borderBottomWidth: 1, borderBottomColor: theme.input, borderStyle: 'dashed' },
    gradeDate: { minWidth: 56, fontSize: 12, fontFamily: theme.fontRegular, color: theme.textMuted },
    gradeNote: { flex: 1, minWidth: 0, fontSize: 12, fontFamily: theme.fontRegular, color: theme.textMuted },
    gradeScore: { fontSize: 14, fontFamily: theme.fontExtraBold, color: theme.brand, fontVariant: ['tabular-nums'] },
    showAll: { paddingTop: 10, alignItems: 'center' },
    showAllText: { fontSize: 13, fontFamily: theme.fontBold, color: theme.brand },
  });
}
