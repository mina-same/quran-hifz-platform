import { useMemo } from 'react';
import { StyleSheet } from 'react-native';
import { useAppTheme } from '@/lib/hooks/useAppTheme';
import { textStart } from '@/lib/theme';

export function useHomeStyles() {
  const theme = useAppTheme();
  return useMemo(() => {
    const g = theme.goldScale;
    return StyleSheet.create({
      safe: { flex: 1, backgroundColor: theme.bg },
      page: { padding: theme.pagePadding, gap: 16, paddingBottom: 32 },
      // header
      hello: { fontSize: 13, fontFamily: theme.fontRegular, color: theme.textMuted },
      name: { fontSize: 24, lineHeight: 34, fontFamily: theme.fontExtraBold, color: theme.text },
      date: { fontSize: 12, fontFamily: theme.fontRegular, color: theme.textMuted, marginTop: 2 },
      // section titles
      section: { fontSize: 15, fontFamily: theme.fontExtraBold, color: theme.text, marginBottom: 8 },
      // inbox card
      card: { backgroundColor: theme.card, borderRadius: theme.radiusLg, borderWidth: 1, borderColor: theme.border, overflow: 'hidden', ...theme.shadow.sm },
      row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 14, paddingVertical: 12, minHeight: 64 },
      rowBorder: { borderTopWidth: 1, borderTopColor: theme.border },
      rowIcon: { width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
      rowBody: { flex: 1, minWidth: 0 },
      rowTitle: { fontSize: 14, fontFamily: theme.fontBold, color: theme.text, textAlign: textStart },
      rowSub: { fontSize: 12, fontFamily: theme.fontRegular, color: theme.textMuted, marginTop: 2, textAlign: textStart },
      allClear: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 16 },
      allClearText: { flex: 1, fontSize: 14, fontFamily: theme.fontBold, color: theme.tone.green.text, textAlign: textStart },
      // stat strip
      strip: { flexDirection: 'row', backgroundColor: theme.deep, borderRadius: theme.radiusLg, paddingVertical: 14 },
      stat: { flex: 1, alignItems: 'center', gap: 2 },
      statSep: { borderStartWidth: 1, borderStartColor: 'rgba(201,177,131,0.2)' },
      statValue: { fontSize: 20, fontFamily: theme.fontExtraBold, color: g[50], fontVariant: ['tabular-nums'] },
      statLabel: { fontSize: 11, fontFamily: theme.fontRegular, color: 'rgba(251,248,242,0.7)' },
      // quick actions
      grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
      action: {
        width: '47%', flexGrow: 1, minHeight: 72, gap: 8, padding: 12,
        backgroundColor: theme.card, borderRadius: theme.radius, borderWidth: 1, borderColor: theme.border,
      },
      actionIcon: { width: 32, height: 32, borderRadius: 10, backgroundColor: theme.brandSoft, alignItems: 'center', justifyContent: 'center' },
      actionLabel: { fontSize: 13, fontFamily: theme.fontBold, color: theme.text, textAlign: textStart },
      // wins
      win: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, borderRadius: theme.radiusLg, backgroundColor: theme.tone.green.bg },
      winText: { flex: 1, fontSize: 13, lineHeight: 22, fontFamily: theme.fontBold, color: theme.tone.green.text, textAlign: textStart },
    });
  }, [theme]);
}
