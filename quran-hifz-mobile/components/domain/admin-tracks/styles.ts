import { useMemo } from 'react';
import { StyleSheet } from 'react-native';
import { useAppTheme } from '@/lib/hooks/useAppTheme';

type AppTheme = ReturnType<typeof useAppTheme>;
export type Styles = ReturnType<typeof createS>;

export function useTracksStyles() {
  const theme = useAppTheme();
  return useMemo(() => createS(theme), [theme]);
}

function createS(theme: AppTheme) {
  return StyleSheet.create({
    safe: { flex: 1, backgroundColor: theme.bg },
    page: { padding: 16, gap: 14 },
    addBtn: { backgroundColor: theme.greenAccent, borderRadius: 8, padding: 12, alignItems: 'center' },
    addBtnText: { color: theme.white, fontFamily: theme.fontCairoBold, fontSize: 14 },
    mutedInline: { fontSize: 12, color: theme.textMuted, fontFamily: theme.fontCairo },
    flex1: { flex: 1 },
    bold: { fontFamily: theme.fontCairoBold, color: theme.text },

    // ── search / filters ──
    searchRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    filterToggle: { width: 44, height: 44, borderRadius: 10, borderWidth: 1, borderColor: theme.border, alignItems: 'center', justifyContent: 'center' },
    filters: { gap: 10, marginTop: 10 },
    chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
    filterChip: { borderWidth: 1, borderColor: theme.border, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 6 },
    filterChipActive: { backgroundColor: theme.tone.green.bg, borderColor: theme.tone.green.border },
    filterChipText: { fontSize: 12, fontFamily: theme.fontCairo, color: theme.textMuted },
    filterChipTextActive: { color: theme.tone.green.text, fontFamily: theme.fontCairoBold },
    clearBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'flex-start', marginTop: 10, borderWidth: 1, borderColor: theme.border, borderRadius: 8, paddingHorizontal: 10, paddingVertical: 6 },
    clearText: { fontSize: 12, fontFamily: theme.fontCairoBold, color: theme.textMuted },
    noMatch: { alignItems: 'center', paddingVertical: 30, gap: 8 },

    // ── pagination ──
    pager: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 16 },
    pagerBtn: { width: 40, height: 40, borderRadius: 10, borderWidth: 1, borderColor: theme.border, alignItems: 'center', justifyContent: 'center' },
    pagerInfo: { fontSize: 12, fontFamily: theme.fontCairoBold, color: theme.textMuted },

    // ── sections ──
    section: { gap: 12 },
    sectionHead: { flexDirection: 'row', alignItems: 'center', gap: 10 },
    sectionBar: { width: 4, height: 18, borderRadius: 2 },
    sectionLabel: { fontSize: 13, fontFamily: theme.fontCairoBold, color: theme.text },
    sectionCount: { borderRadius: 999, paddingHorizontal: 8, paddingVertical: 2 },
    sectionCountText: { fontSize: 11, fontFamily: theme.fontCairoBold },
    sectionList: { gap: 14 },
    dimmed: { opacity: 0.75 },

    // ── empty state ──
    emptyState: { alignItems: 'center', paddingVertical: 40, gap: 6 },
    emptyIcon: { width: 72, height: 72, borderRadius: 18, backgroundColor: theme.greenPale, alignItems: 'center', justifyContent: 'center', marginBottom: 10 },
    emptyTitle: { fontSize: 15, fontFamily: theme.fontCairoBold, color: theme.text },
    emptySub: { fontSize: 13, fontFamily: theme.fontCairo, color: theme.textMuted, marginBottom: 10 },

    // ── track card ──
    strip: { height: 4, borderTopLeftRadius: theme.radius, borderTopRightRadius: theme.radius },
    cardBody: { padding: 16, gap: 10 },
    cardMain: { gap: 10 },
    chipsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, alignItems: 'center' },
    chip: { borderRadius: 6, paddingHorizontal: 9, paddingVertical: 3, flexShrink: 1, maxWidth: '100%' },
    chipIcon: { flexDirection: 'row', alignItems: 'center', gap: 4 },
    chipText: { fontSize: 11, fontFamily: theme.fontCairoBold },
    trackTitle: { fontSize: 15, fontFamily: theme.fontCairoBold, color: theme.text },
    summaryRow: { flexDirection: 'row', flexWrap: 'wrap', rowGap: 4, columnGap: 12 },
    summaryText: { fontSize: 12, fontFamily: theme.fontCairo, color: theme.textMuted, flexShrink: 1 },
    capacityRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    expandBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 4, borderWidth: 1, borderColor: theme.border, borderRadius: 8, paddingVertical: 6 },
    expandText: { fontSize: 12, fontFamily: theme.fontCairoBold, color: theme.textMuted },

    infoGrid: { flexDirection: 'row', flexWrap: 'wrap', rowGap: 10, columnGap: 12 },
    infoItem: { flexDirection: 'row', alignItems: 'flex-start', gap: 6, flexBasis: '46%', flexGrow: 1 },
    infoItemSpan: { flexBasis: '100%' },
    infoLabel: { fontSize: 10, fontFamily: theme.fontCairo, color: theme.textMuted },
    infoValue: { fontSize: 12, fontFamily: theme.fontCairoBold, color: theme.text, marginTop: 1 },

    blockLabel: { fontSize: 11, fontFamily: theme.fontCairoBold, color: theme.textMuted },
    teacherAvatars: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
    teacherAvatarChip: { flexDirection: 'row', alignItems: 'center', gap: 6, borderRadius: 999, paddingVertical: 4, paddingHorizontal: 10, maxWidth: '100%', flexShrink: 1 },
    avatarSm: { width: 22, height: 22, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
    avatarSmText: { fontSize: 9, fontFamily: theme.fontCairoBold },
    teacherAvatarText: { fontSize: 12, fontFamily: theme.fontCairoBold, flexShrink: 1 },

    iconLabel: { flexDirection: 'row', alignItems: 'center', gap: 5 },
    capacityValue: { fontSize: 11, fontFamily: theme.fontCairoBold },
    capacityTrack: { height: 6, backgroundColor: theme.border, borderRadius: 999, overflow: 'hidden' },
    capacityFill: { height: '100%', borderRadius: 999 },

    planBox: { backgroundColor: theme.cardAlt, borderRadius: 10, padding: 12 },
    planHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
    planTitle: { fontSize: 11, fontFamily: theme.fontCairoBold, color: theme.textMuted },
    planPct: { backgroundColor: theme.greenAccent, borderRadius: 999, paddingHorizontal: 8, paddingVertical: 1 },
    planPctText: { fontSize: 10, fontFamily: theme.fontCairoBold, color: theme.white },
    planEmpty: { fontSize: 11, fontFamily: theme.fontCairo, color: theme.textMuted, marginTop: 6 },
    planDetail: { marginTop: 8, gap: 4 },
    planName: { fontSize: 12, fontFamily: theme.fontCairoBold, color: theme.text },
    planFill: { height: '100%', borderRadius: 999, backgroundColor: theme.mode === 'dark' ? theme.greenLight : theme.green },
    planMeta: { fontSize: 10, fontFamily: theme.fontCairo, color: theme.textMuted },
    planToday: { fontSize: 11, fontFamily: theme.fontCairo, color: theme.text },

    joinBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'flex-start', backgroundColor: theme.tone.blue.bg, borderRadius: 8, paddingHorizontal: 12, paddingVertical: 7 },
    joinText: { fontSize: 12, fontFamily: theme.fontCairoBold, color: theme.tone.blue.text },

    actionsRow: { flexDirection: 'row', gap: 8, marginTop: 2 },
    actionBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 5, flex: 1, borderWidth: 1, borderColor: theme.border, borderRadius: 8, paddingVertical: 9 },
    actionBtnDanger: { borderColor: theme.tone.red.border },
    actionText: { fontSize: 12, fontFamily: theme.fontCairoBold, color: theme.green },
    countPill: { backgroundColor: theme.greenAccent, borderRadius: 999, paddingHorizontal: 6, paddingVertical: 1 },
    countPillText: { fontSize: 10, fontFamily: theme.fontCairoBold, color: theme.white },

    // ── students panel ──
    studentsPanel: { marginTop: 4, paddingTop: 12, borderTopWidth: 1, borderTopColor: theme.border, gap: 10 },
    panelHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
    panelTitle: { fontSize: 13, fontFamily: theme.fontCairoBold, color: theme.text },

    // ── delete dialog ──
    overlay: { flex: 1, backgroundColor: theme.overlay, alignItems: 'center', justifyContent: 'center', padding: 24 },
    dialog: { width: '100%', maxWidth: 360, backgroundColor: theme.card, borderRadius: 16, padding: 24, alignItems: 'center' },
    dialogIcon: { width: 56, height: 56, borderRadius: 14, backgroundColor: theme.tone.red.bg, alignItems: 'center', justifyContent: 'center', marginBottom: 14 },
    dialogTitle: { fontSize: 16, fontFamily: theme.fontCairoBold, color: theme.text, marginBottom: 8, textAlign: 'center' },
    dialogBody: { fontSize: 13, fontFamily: theme.fontCairo, color: theme.textMuted, textAlign: 'center' },
    confirmInput: { alignSelf: 'stretch', marginTop: 12 },
    dialogActions: { flexDirection: 'row', gap: 10, marginTop: 20, alignSelf: 'stretch' },
  });
}
