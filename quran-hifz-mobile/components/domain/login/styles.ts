import { StyleSheet } from 'react-native';
import type {  } from '@/lib/queries/parent';
import { useAppTheme } from '@/lib/hooks/useAppTheme';


export type AppTheme = ReturnType<typeof useAppTheme>;

export function createStyles(theme: AppTheme) {
  const g = theme.goldScale;
  return StyleSheet.create({
    flex: { flex: 1 },
    scroll: { flexGrow: 1, justifyContent: 'center', paddingTop: 8, paddingBottom: 24, paddingHorizontal: 16 },
    // `flex-end` renders at the visual left under forced RTL — matches the web header.
    topbar: { flexDirection: 'row', justifyContent: 'flex-end', alignItems: 'center', gap: 6, marginBottom: 16 },
    iconBtn: { width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
    archWrap: { padding: 10, width: '100%', maxWidth: 460, alignSelf: 'center' },
    archOutline: {
      position: 'absolute', top: 0, left: 0, right: 0, bottom: 0,
      borderWidth: 1,
      borderColor: 'rgba(201,177,131,0.35)',
      borderBottomLeftRadius: 28,
      borderBottomRightRadius: 28,
    },
    card: {
      backgroundColor: theme.card,
      borderBottomLeftRadius: 22,
      borderBottomRightRadius: 22,
      shadowColor: '#000',
      shadowOpacity: 0.45,
      shadowRadius: 40,
      shadowOffset: { width: 0, height: 30 },
      elevation: 12,
    },
    cardInner: { gap: 28, paddingHorizontal: 22, paddingTop: 56, paddingBottom: 32 },
    peak: { alignItems: 'center', gap: 12 },
    basmala: { fontSize: 18, lineHeight: 32, fontFamily: theme.fontQuran, color: theme.goldInk, textAlign: 'center' },
    stageHead: { alignItems: 'center' },
    title: { fontSize: 24, lineHeight: 34, fontFamily: theme.fontExtraBold, color: theme.text, textAlign: 'center' },
    sub: { fontSize: 14, lineHeight: 28, fontFamily: theme.fontRegular, color: theme.textMuted, textAlign: 'center', marginTop: 8 },
    form: { gap: 20 },
    field: { gap: 6 },
    label: { fontSize: 13, fontFamily: theme.fontBold, color: theme.text },
    note: { fontSize: 12, lineHeight: 24, fontFamily: theme.fontRegular, color: theme.textMuted, textAlign: 'center', marginTop: -8 },
    trust: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', columnGap: 20, rowGap: 8, marginTop: 28 },
    trustItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
    trustText: { fontSize: 12, fontFamily: theme.fontRegular, color: 'rgba(251,248,242,0.7)' },
    footer: { alignItems: 'center', gap: 4, marginTop: 32 },
    ayah: { fontSize: 18, lineHeight: 34, fontFamily: theme.fontQuran, color: g[300], opacity: 0.9, textAlign: 'center' },
    legal: { fontSize: 11, lineHeight: 18, fontFamily: theme.fontRegular, color: 'rgba(243,236,223,0.5)', textAlign: 'center' },
  });
}
