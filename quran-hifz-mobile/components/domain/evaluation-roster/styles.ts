import { useMemo } from 'react';
import { StyleSheet } from 'react-native';
import { useAppTheme } from '@/lib/hooks/useAppTheme';

type AppTheme = ReturnType<typeof useAppTheme>;

export function useRosterStyles() {
  const theme = useAppTheme();
  return useMemo(() => createS(theme), [theme]);
}

function createS(theme: AppTheme) {
  return StyleSheet.create({
    muted: { fontSize: 13, color: theme.textMuted, fontFamily: theme.fontCairo, textAlign: 'center', paddingVertical: 24 },

    row: { paddingVertical: 12 },
    rowBorder: { borderBottomWidth: 1, borderBottomColor: theme.border },
    rowTop: { flexDirection: 'row', alignItems: 'center', gap: 10 },
    avatar: {
      width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center',
      backgroundColor: theme.greenPale,
    },
    avatarText: { fontSize: 12, fontFamily: theme.fontCairoBold, color: theme.green },
    rowInfo: { flex: 1 },
    name: { fontSize: 14, fontFamily: theme.fontCairoBold, color: theme.text },
    sub: { fontSize: 11, fontFamily: theme.fontCairo, color: theme.textMuted, marginTop: 2 },
    body: { paddingTop: 10, gap: 10 },

    banner: {
      flexDirection: 'row', gap: 10, padding: 10,
      backgroundColor: theme.greenPale, borderRadius: theme.radiusSm,
    },
    bannerLabel: { fontSize: 10, fontFamily: theme.fontCairoBold, color: theme.green },
    bannerRange: { fontSize: 13, fontFamily: theme.fontCairoBold, color: theme.text, marginTop: 3 },
    pillRow: { flexDirection: 'row', gap: 6, flexWrap: 'wrap', marginTop: 6 },
    pill: {
      fontSize: 10, fontFamily: theme.fontCairo, color: theme.brown,
      backgroundColor: theme.goldPale, borderRadius: theme.radiusFull,
      paddingHorizontal: 8, paddingVertical: 3, overflow: 'hidden',
    },

    toggleRow: { flexDirection: 'row', gap: 8 },
    toggle: {
      flexDirection: 'row', alignItems: 'center', gap: 5,
      paddingHorizontal: 14, paddingVertical: 8, borderRadius: theme.radiusSm,
      borderWidth: 1, borderColor: theme.border, backgroundColor: theme.card,
    },
    toggleText: { fontSize: 12, fontFamily: theme.fontCairo, color: theme.text },

    completionBox: {
      padding: 10, borderRadius: theme.radiusSm, borderWidth: 1,
      borderStyle: 'dashed', borderColor: theme.border, gap: 6,
    },
    completionLabel: { fontSize: 11, fontFamily: theme.fontCairoBold, color: theme.textMuted },
    completionHint: { fontSize: 11, fontFamily: theme.fontCairo },
    wardRange: { fontSize: 10, fontFamily: theme.fontCairo, color: theme.textMuted },

    catLabel: { fontSize: 11, fontFamily: theme.fontCairoBold, color: theme.textMuted, marginBottom: 4 },
    scoreInput: { width: 88, minHeight: 40, paddingVertical: 8, textAlign: 'center' },
    totalLine: { fontSize: 12, fontFamily: theme.fontCairoBold, color: theme.green, textAlign: 'left' },
    disabled: { opacity: 0.5 },
  });
}
