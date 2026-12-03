import { useMemo } from 'react';
import { StyleSheet } from 'react-native';
import { useAppTheme } from '@/lib/hooks/useAppTheme';

type AppTheme = ReturnType<typeof useAppTheme>;

/** Shared styles of the plan form's section cards. */
export function usePlanFormStyles() {
  const theme = useAppTheme();
  return useMemo(() => createS(theme), [theme]);
}

function createS(theme: AppTheme) {
  return StyleSheet.create({
    rosterNote: { marginBottom: 10, padding: 10, borderRadius: 10, backgroundColor: theme.cream, fontSize: 12, color: theme.textMuted },
    rosterRow: { borderWidth: 1, borderColor: theme.border, borderRadius: 10, padding: 10, gap: 8 },
    rosterHead: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 8 },
    rosterName: { fontSize: 13, fontFamily: theme.fontCairoBold, color: theme.text },
    rosterLevel: { fontSize: 10, fontFamily: theme.fontCairoBold, color: theme.green, backgroundColor: theme.greenPale, borderRadius: 99, paddingHorizontal: 8, paddingVertical: 2 },
    safe: { flex: 1, backgroundColor: theme.bg },
    // No background and no divider: the header sits directly on the page surface
    // rather than reading as a separate white bar over it.
    header: {
      flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
      paddingHorizontal: 16, paddingVertical: 12,
    },
    headerTitle: { fontSize: 15, fontFamily: theme.fontCairoBold, color: theme.text },
    page: { padding: theme.pagePadding, gap: 14 },
    chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
    holidayRangeRow: { flexDirection: 'row', gap: 10 },
    flex1: { flex: 1 },
    chip: { borderWidth: 1, borderColor: theme.border, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 6 },
    openToggle: {
      flexDirection: 'row', alignItems: 'flex-start', gap: 10,
      padding: 12, borderRadius: 12, borderWidth: 1.5, borderColor: theme.border,
    },
    openToggleOn: { borderColor: theme.green, backgroundColor: theme.greenPale },
    openBox: {
      width: 20, height: 20, borderRadius: 6, borderWidth: 1.5, borderColor: theme.border,
      alignItems: 'center', justifyContent: 'center', marginTop: 2,
    },
    openBoxOn: { borderColor: theme.green, backgroundColor: theme.green },
    openTick: { color: '#fff', fontSize: 13, lineHeight: 16, fontFamily: theme.fontCairoBold },
    openTitle: { fontSize: 14, color: theme.text, fontFamily: theme.fontCairoBold },
    typeHint: { fontSize: 11, color: theme.textMuted, fontFamily: theme.fontCairo, marginTop: 8, lineHeight: 18 },
    chipActive: { backgroundColor: theme.greenPale, borderColor: theme.green },
    chipText: { fontSize: 12, fontFamily: theme.fontCairo, color: theme.textMuted },
    chipTextActive: { color: theme.green, fontFamily: theme.fontCairoBold },
    segRangeLabel: { fontSize: 11, color: theme.textMuted, fontFamily: theme.fontCairoBold, marginBottom: 8 },
    segInfo: { marginTop: 12, borderRadius: 10, padding: 10, backgroundColor: theme.cream },
    segInfoText: { fontSize: 13, color: theme.textMuted, fontFamily: theme.fontCairo },
    previewEmpty: { marginVertical: 16, fontSize: 13, color: theme.textMuted, fontFamily: theme.fontCairo, textAlign: 'center' },
    previewInfo: { marginBottom: 12, padding: 10, borderRadius: 10, backgroundColor: theme.cream },
    previewInfoText: { fontSize: 12, color: theme.textMuted, fontFamily: theme.fontCairo },
    holidayHead: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 10 },
    holidayTitle: { fontSize: 13, fontFamily: theme.fontCairoBold, color: theme.text },
    holidayCount: { borderRadius: 999, paddingHorizontal: 8, paddingVertical: 1, backgroundColor: theme.goldPale },
    holidayCountText: { fontSize: 11, fontFamily: theme.fontCairoBold, color: theme.brown },
    holidayChip: {
      flexDirection: 'row', alignItems: 'center', gap: 8,
      borderRadius: 999, paddingStart: 12, paddingEnd: 5, paddingVertical: 5,
      borderWidth: 1, borderColor: theme.border, backgroundColor: theme.cream,
    },
    holidayChipActive: { backgroundColor: theme.goldPale, borderColor: 'rgba(201, 149, 42, 0.35)' },
    holidayChipText: { fontSize: 12, fontFamily: theme.fontCairoBold, color: theme.textMuted },
    holidayChipTextActive: { color: theme.brown },
    holidayChipX: {
      width: 20, height: 20, borderRadius: 999, alignItems: 'center', justifyContent: 'center',
      backgroundColor: 'rgba(0, 0, 0, 0.06)',
    },
    holidayHint: { fontSize: 11, color: theme.textMuted, fontFamily: theme.fontCairo, marginTop: 10, lineHeight: 18 },
    reverseHint: { fontSize: 12, color: theme.brown, fontFamily: theme.fontCairoBold, marginTop: 6 },
    rowGroup: { flexDirection: 'row', gap: 8 },
    toggleBtn: { flex: 1, borderWidth: 1, borderColor: theme.border, borderRadius: 8, paddingVertical: 10, alignItems: 'center' },
    toggleBtnActive: { backgroundColor: theme.greenPale, borderColor: theme.green },
    toggleBtnText: { fontSize: 13, fontFamily: theme.fontCairo, color: theme.textMuted },
    toggleBtnTextActive: { color: theme.green, fontFamily: theme.fontCairoBold },
  });
}
