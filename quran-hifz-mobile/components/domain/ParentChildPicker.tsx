import { useMemo } from 'react';
import { View, ScrollView, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { IconBuildingMosque, IconArrowLeft } from '@tabler/icons-react-native';
import Text from '@/components/ui/Text';
import Pressable from '@/components/ui/Pressable';
import Logo from '@/components/brand/Logo';
import Loader from '@/components/brand/Loader';
import DeepSurface from '@/components/brand/DeepSurface';
import { useParentChildren, type ParentChild } from '@/lib/queries/parent';
import { useAppTheme } from '@/lib/hooks/useAppTheme';
import { pct, splitHalqaTitle } from '@/lib/format';

type AppTheme = ReturnType<typeof useAppTheme>;

/** Halqa name (without the repeated place) and masjid, as the web shows them. */
function halqaOf(child: ParentChild): { halqa?: string; masjid?: string } {
  const track = typeof child.track === 'object' ? child.track : undefined;
  const masjid = track?.masjid && typeof track.masjid === 'object' ? track.masjid.name : undefined;
  const halqa = track?.title ? splitHalqaTitle(track.title, masjid).name : undefined;
  return { halqa, masjid };
}

/**
 * Full-screen child picker shown right after a parent logs in — the web's
 * ChildSelector (quran/components/ChildSelector.tsx): deep brand surface, gold
 * logo, one card per child with initials, path, halqa · masjid, attendance.
 */
export default function ParentChildPicker({ onSelect }: { onSelect: (child: ParentChild) => void }) {
  const theme = useAppTheme();
  const s = useMemo(() => createStyles(theme), [theme]);
  const { data: children, isLoading, isError } = useParentChildren();

  return (
    <DeepSurface>
      <SafeAreaView style={{ flex: 1 }} edges={['top', 'bottom']}>
        <ScrollView contentContainerStyle={s.scroll}>
          <View style={s.head}>
            <Logo tone="gold" height={56} />
            <Text style={s.title}>الجمعية الخيرية لتحفيظ القرآن</Text>
            <Text style={s.sub}>اختر ابنك لمتابعة أدائه</Text>
          </View>

          {isLoading && <Loader tone="gold" />}
          {isError && <Text style={s.note}>فشل تحميل قائمة الأبناء. تحقق من الاتصال وأعد المحاولة.</Text>}
          {children && children.length === 0 && <Text style={s.note}>لا يوجد طلاب مرتبطون بحسابك.</Text>}

          {(children ?? []).map((child) => {
            const { halqa, masjid } = halqaOf(child);
            return (
              <Pressable haptic="select" key={child._id} onPress={() => onSelect(child)} style={s.card} accessibilityRole="button">
                <View testID="avatar" style={s.avatar}>
                  <Text style={s.avatarText}>{child.name.trim().charAt(0)}</Text>
                </View>
                <Text style={s.name}>{child.name}</Text>
                {!!child.path && (
                  <View style={s.pathPill}>
                    <Text style={s.pathText}>{child.path}</Text>
                  </View>
                )}
                {!!halqa && (
                  <View style={s.halqaRow}>
                    <IconBuildingMosque size={14} color="rgba(251,248,242,0.75)" />
                    <Text style={s.halqaText}>{masjid ? `${halqa} · ${masjid}` : halqa}</Text>
                  </View>
                )}
                <Text style={s.attLabel}>
                  الحضور <Text style={s.attValue}>{pct(child.attendancePct ?? 0)}</Text>
                </Text>
                <View style={s.follow}>
                  <Text style={s.followText}>متابعة</Text>
                  <IconArrowLeft size={14} color={theme.goldScale[300]} />
                </View>
              </Pressable>
            );
          })}
        </ScrollView>
      </SafeAreaView>
    </DeepSurface>
  );
}

function createStyles(theme: AppTheme) {
  const g = theme.goldScale;
  return StyleSheet.create({
    scroll: { flexGrow: 1, justifyContent: 'center', paddingHorizontal: 16, paddingVertical: 40, gap: 16 },
    head: { alignItems: 'center', gap: 10, marginBottom: 16 },
    title: { fontSize: 22, fontFamily: theme.fontExtraBold, color: g[50], textAlign: 'center', marginTop: 8 },
    sub: { fontSize: 14, fontFamily: theme.fontRegular, color: 'rgba(251,248,242,0.7)', textAlign: 'center' },
    note: { fontSize: 14, fontFamily: theme.fontRegular, color: 'rgba(251,248,242,0.85)', textAlign: 'center' },
    card: {
      alignItems: 'center',
      gap: 8,
      borderRadius: 24,
      borderWidth: 1,
      borderColor: 'rgba(201,177,131,0.25)',
      backgroundColor: 'rgba(255,255,255,0.05)',
      paddingHorizontal: 20,
      paddingVertical: 26,
    },
    avatar: {
      width: 64, height: 64, borderRadius: 32,
      alignItems: 'center', justifyContent: 'center',
      backgroundColor: 'rgba(201,177,131,0.15)',
    },
    avatarText: { fontSize: 24, fontFamily: theme.fontExtraBold, color: g[200] },
    name: { fontSize: 16, fontFamily: theme.fontExtraBold, color: g[50], marginTop: 4, textAlign: 'center' },
    pathPill: { borderRadius: theme.radiusFull, backgroundColor: 'rgba(255,255,255,0.1)', paddingHorizontal: 12, paddingVertical: 4 },
    pathText: { fontSize: 12, fontFamily: theme.fontRegular, color: g[200] },
    halqaRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
    halqaText: { fontSize: 12, fontFamily: theme.fontRegular, color: 'rgba(251,248,242,0.75)', textAlign: 'center' },
    attLabel: { fontSize: 12, fontFamily: theme.fontRegular, color: 'rgba(251,248,242,0.6)', marginTop: 4 },
    attValue: { fontFamily: theme.fontExtraBold, color: g[200] },
    // Web reveals «متابعة ←» on hover; touch has no hover, so it is always shown.
    follow: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 6 },
    followText: { fontSize: 12, fontFamily: theme.fontBold, color: g[300] },
  });
}
