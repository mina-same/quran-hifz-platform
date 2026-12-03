import { useMemo } from 'react';
import { StyleSheet } from 'react-native';
import { useAppTheme } from '@/lib/hooks/useAppTheme';

type AppTheme = ReturnType<typeof useAppTheme>;

export function useTrackDetailStyles() {
  const theme = useAppTheme();
  return useMemo(() => createS(theme), [theme]);
}

function createS(theme: AppTheme) {
  return StyleSheet.create({
    muted: { fontSize: 13, color: theme.textMuted, fontFamily: theme.fontCairo, textAlign: 'center', paddingVertical: 12 },
    headRow: { flexDirection: 'row', gap: 6, flexWrap: 'wrap', marginBottom: 8 },
    typeTag: { fontSize: 11, backgroundColor: theme.bg, color: theme.textMuted, borderRadius: 6, paddingHorizontal: 8, paddingVertical: 2, fontFamily: theme.fontCairo },
    onlineTag: { fontSize: 11, backgroundColor: theme.bluePale, color: theme.blue, borderRadius: 6, paddingHorizontal: 8, paddingVertical: 2, fontFamily: theme.fontCairo },
    title: { fontSize: 15, fontFamily: theme.fontCairoBold, color: theme.text, marginBottom: 4 },
    subInfo: { fontSize: 12, color: theme.textMuted, fontFamily: theme.fontCairo, marginBottom: 8 },
    infoGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 6, marginTop: 8 },
    infoItem: { width: '46%' },
    infoLabel: { fontSize: 10, color: theme.textMuted, fontFamily: theme.fontCairo },
    infoValue: { fontSize: 12, fontFamily: theme.fontCairoBold, color: theme.text, marginTop: 1 },
    capacityValue: { fontSize: 11, fontFamily: theme.fontCairoBold, color: theme.text },
    assignmentBox: { borderRadius: 10, padding: 10, marginTop: 10 },
    assignmentText: { fontSize: 12, fontFamily: theme.fontCairoBold, color: theme.greenDark },
    actionsRow: { flexDirection: 'row', gap: 10, marginTop: 12 },
    linkPanel: { marginTop: 12, paddingTop: 12, borderTopWidth: 1, borderTopColor: theme.border, gap: 8 },
    linkPanelTitle: { fontSize: 13, fontFamily: theme.fontCairoBold, color: theme.text },
    linkRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: theme.border },
    linkRowName: { fontSize: 13, fontFamily: theme.fontCairoBold, color: theme.text },
    todayLabel: { fontSize: 11, fontFamily: theme.fontCairoBold },
    emptyTitle: { fontSize: 13, fontFamily: theme.fontCairoBold, color: theme.text, textAlign: 'center', marginBottom: 4 },
    joinBtn: {
      flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6,
      backgroundColor: theme.bluePale, borderWidth: 1, borderColor: theme.blue,
      borderRadius: 8, paddingVertical: 8, marginBottom: 10,
    },
    joinBtnText: { fontSize: 12, fontFamily: theme.fontCairoBold, color: theme.blue },
    chipWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
    teacherChip: {
      flexDirection: 'row', alignItems: 'center', gap: 8,
      borderRadius: 99, paddingVertical: 5, paddingHorizontal: 12,
    },
    chipAvatar: { width: 26, height: 26, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
    chipAvatarText: { fontSize: 10, fontFamily: theme.fontCairoBold, color: theme.white },
    chipName: { fontSize: 12, fontFamily: theme.fontCairoBold },
    chipCount: { fontSize: 11, color: theme.textMuted, fontFamily: theme.fontCairo },
    row: { flexDirection: 'row', gap: 12, marginTop: 10, alignItems: 'center' },
    flex1: { flex: 1 },
    iconLabel: { flexDirection: 'row', alignItems: 'center', gap: 5 },
    addTeacherBox: {
      marginTop: 14, paddingTop: 14, borderTopWidth: 1, borderTopColor: theme.border,
    },
    addTeacherLabel: { fontSize: 12, fontFamily: theme.fontCairoBold, color: theme.textMuted },
  });
}
