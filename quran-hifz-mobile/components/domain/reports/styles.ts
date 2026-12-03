import { useMemo } from 'react';
import { StyleSheet } from 'react-native';
import { useAppTheme } from '@/lib/hooks/useAppTheme';
import { textStart } from '@/lib/theme';

/** Shared styles of the reports sections. */
export function useReportsStyles() {
  const theme = useAppTheme();
  return useMemo(
    () =>
      StyleSheet.create({
        section: { gap: 14 },
        rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
        bold: { fontSize: 13, fontFamily: theme.fontCairoBold, color: theme.text },
        muted: { fontSize: 12, fontFamily: theme.fontCairo, color: theme.textMuted, textAlign: 'center', paddingVertical: 16 },
        mutedSmall: { fontSize: 11, fontFamily: theme.fontCairo, color: theme.textMuted },
        heroEyebrow: { fontSize: 11, fontFamily: theme.fontCairoBold, color: theme.textMuted, textTransform: 'uppercase', letterSpacing: 0.5 },
        heroNumberRow: { flexDirection: 'row', alignItems: 'baseline', gap: 6, marginTop: 6 },
        heroNumber: { fontSize: 36, fontFamily: theme.fontCairoBold, color: theme.text },
        heroMax: { fontSize: 15, fontFamily: theme.fontCairo, color: theme.textMuted },
        deltaChip: { flexDirection: 'row', alignSelf: 'flex-start', borderRadius: theme.radiusFull, paddingHorizontal: 10, paddingVertical: 4, marginTop: 8, gap: 4 },
        deltaUp: { backgroundColor: theme.greenPale },
        deltaDown: { backgroundColor: theme.redPale },
        deltaText: { fontSize: 11, fontFamily: theme.fontCairoBold },
        heroMeta: { fontSize: 11, fontFamily: theme.fontCairo, color: theme.textMuted, marginTop: 8 },
        trendLabelsRow: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 6 },
        halqaRow: { gap: 4 },
        exportList: { gap: 8 },
        exportBtn: {
          flexDirection: 'row', alignItems: 'center', gap: 8,
          borderWidth: 1, borderColor: theme.border, borderRadius: 8,
          paddingVertical: 10, paddingHorizontal: 12,
        },
        exportBtnDisabled: { opacity: 0.5 },
        exportText: { fontSize: 12, fontFamily: theme.fontCairoBold, color: theme.green },
        scopeCount: { fontSize: 12, fontFamily: theme.fontCairo, color: theme.textMuted, textAlign: textStart },
        scopeHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
        scopeLabel: { flexDirection: 'row', alignItems: 'center', gap: 6 },
        scopeGroup: { gap: 6, marginTop: 10 },
        scopeGroupLabel: { fontSize: 11, fontFamily: theme.fontCairoBold, color: theme.textMuted, textAlign: textStart },
        chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
        chip: { borderWidth: 1, borderColor: theme.border, borderRadius: theme.radiusFull, paddingHorizontal: 12, paddingVertical: 6, backgroundColor: theme.card },
        chipOn: { backgroundColor: theme.greenAccent, borderColor: theme.greenAccent },
        chipText: { fontSize: 12, fontFamily: theme.fontCairoBold, color: theme.text },
        chipTextOn: { color: theme.white },
        clearBtn: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 10, paddingVertical: 6, borderRadius: theme.radiusFull, borderWidth: 1, borderColor: theme.border },
        clearText: { fontSize: 12, fontFamily: theme.fontCairoBold, color: theme.textMuted },
        insight: { borderRadius: 10, paddingVertical: 10, paddingHorizontal: 12, borderWidth: 1 },
        insightText: { fontSize: 12, lineHeight: 20, fontFamily: theme.fontCairo, color: theme.text, textAlign: textStart },
        insightBold: { fontFamily: theme.fontCairoBold },
        kpiItem: { gap: 6 },
        kpiMeta: { flexDirection: 'row', alignItems: 'center', gap: 8 },
      }),
    [theme],
  );
}
