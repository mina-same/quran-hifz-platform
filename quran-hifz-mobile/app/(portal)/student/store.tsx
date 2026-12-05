import { useMemo, useState } from 'react';
import { ScrollView, View, StyleSheet } from 'react-native';
import Text from '@/components/ui/Text';
import Pressable from '@/components/ui/Pressable';
import { SafeAreaView } from 'react-native-safe-area-context';
import { IconBook, IconStar, IconAward, IconCircle, IconPencil, IconMapPin, IconCertificate } from '@tabler/icons-react-native';
import Card from '@/components/ui/Card';
import CardHeader from '@/components/ui/CardHeader';
import { useAppTheme } from '@/lib/hooks/useAppTheme';

import { success, error } from '@/lib/haptics';
import { useMyRanking } from '@/lib/queries/rankings';
import { toAr } from '@/lib/format';

type AppTheme = ReturnType<typeof useAppTheme>;

const ITEMS = [
  { id: 1, name: 'كتاب تجويد مُصوَّر',     pts: 200, Icon: IconBook },
  { id: 2, name: 'مسبحة إلكترونية',        pts: 350, Icon: IconCircle },
  { id: 3, name: 'قلم تخطيط للمصحف',      pts: 150, Icon: IconPencil },
  { id: 4, name: 'دروع تقدير من الإدارة', pts: 500, Icon: IconAward },
  { id: 5, name: 'اشتراك رحلة ترفيهية',   pts: 700, Icon: IconMapPin },
  { id: 6, name: 'شهادة تميز مُذهَّبة',    pts: 900, Icon: IconCertificate },
];

export default function StudentStore() {
  const theme = useAppTheme();
  const s = useMemo(() => createS(theme), [theme]);
  // Real balance: the student's total points (/rankings/me, all time).
  const { data: ranking } = useMyRanking('all');
  const MY_PTS = Math.round(ranking?.me.points ?? 0);
  const [redeemed, setRedeemed] = useState<number | null>(null);

  function handleRedeem(id: number, pts: number) {
    if (pts > MY_PTS) { error(); return; } // not enough points — say so in the hand
    success();
    setRedeemed(id);
    setTimeout(() => setRedeemed(null), 4000);
  }

  return (
    <SafeAreaView style={s.safe} edges={['bottom']}>
      <ScrollView contentContainerStyle={s.page} showsVerticalScrollIndicator={false}>
        <View style={s.balance}>
          <IconStar size={28} color={theme.gold} />
          <View>
            <Text style={s.balLabel}>رصيدك الحالي</Text>
            <Text style={s.balNum}>{ranking ? `${toAr(MY_PTS)} نقطة` : '—'}</Text>
          </View>
        </View>
        {redeemed !== null && <Text style={s.successBanner}>تم الاستبدال بنجاح! سيتواصل معك الأستاذ لتسليم المكافأة ✓</Text>}
        {ITEMS.map((item) => {
          const canAfford = MY_PTS >= item.pts;
          return (
            <Card key={item.id}>
              <View style={s.itemRow}>
                <item.Icon size={32} color={canAfford ? theme.gold : theme.textMuted} />
                <View style={{ flex: 1 }}>
                  <Text style={s.itemName}>{item.name}</Text>
                  <Text style={[s.itemPts, { color: canAfford ? theme.green : theme.textMuted }]}>{item.pts} نقطة</Text>
                </View>
                <Pressable
                  style={[s.btn, !canAfford && s.btnDisabled]}
                  disabled={!canAfford}
                  onPress={() => handleRedeem(item.id, item.pts)}
                >
                  <Text style={s.btnText}>{canAfford ? 'استبدال' : `تحتاج ${toAr(item.pts - MY_PTS)} نقطة`}</Text>
                </Pressable>
              </View>
            </Card>
          );
        })}
      </ScrollView>
    </SafeAreaView>
  );
}

function createS(theme: AppTheme) {
  return StyleSheet.create({
    safe: { flex: 1, backgroundColor: theme.cream },
    page: { padding: 16, gap: 14 },
    balance: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: theme.card, borderRadius: 12, padding: 16, borderWidth: 1, borderColor: theme.border },
    balLabel: { fontSize: 11, color: theme.textMuted, fontFamily: theme.fontCairo },
    balNum: { fontSize: 24, fontFamily: theme.fontCairoBold, color: theme.green },
    successBanner: { backgroundColor: theme.tone.green.bg, color: theme.tone.green.text, fontFamily: theme.fontCairoBold, fontSize: 13, padding: 12, borderRadius: 8, textAlign: 'center' },
    itemRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
    itemName: { fontSize: 14, fontFamily: theme.fontCairoBold, color: theme.text },
    itemPts: { fontSize: 13, fontFamily: theme.fontCairo, marginTop: 2 },
    btn: { backgroundColor: theme.greenAccent, borderRadius: 8, paddingHorizontal: 14, paddingVertical: 8 },
    btnDisabled: { backgroundColor: theme.border },
    btnText: { color: theme.white, fontFamily: theme.fontCairoBold, fontSize: 12 },
  });
}
