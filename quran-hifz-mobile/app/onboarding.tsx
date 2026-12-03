import { useMemo, useState } from 'react';
import { View, ScrollView, StyleSheet } from 'react-native';
import Text from '@/components/ui/Text';
import Pressable from '@/components/ui/Pressable';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import {
  IconSun, IconMoon, IconBook2, IconChalkboard, IconLayoutDashboard, IconUserHeart,
  IconUserPlus, IconLink, IconCalendarCheck, IconTrophy, type Icon as TablerIcon,
} from '@tabler/icons-react-native';
import { usePortalStore } from '@/lib/store/portalStore';
import { useAppTheme } from '@/lib/hooks/useAppTheme';
import Button from '@/components/ui/Button';
import ArchCard from '@/components/brand/ArchCard';
import Logo from '@/components/brand/Logo';
import DeepSurface from '@/components/brand/DeepSurface';
import { toAr } from '@/lib/format';

type AppTheme = ReturnType<typeof useAppTheme>;

/* Content = the web landing page (quran/pages/LandingPage.tsx): hero copy,
   PORTALS and HOW_IT_WORKS arrays, verbatim. */
const PORTALS: { Icon: TablerIcon; title: string; features: string[] }[] = [
  { Icon: IconBook2, title: 'بوابة الطالب', features: ['خطة الحفظ الشخصية', 'سجل الحضور والغياب', 'الواجبات والمراجعة', 'جدول الحلقة', 'نقاطي ومتجر المكافآت', 'الرسائل مع المعلم'] },
  { Icon: IconChalkboard, title: 'بوابة المعلم', features: ['إدارة حلقاتي وطلابي', 'تسجيل الحضور اليومي', 'تسجيل دروس الحلقة', 'واجبات الحلقة والتقييم', 'الخطط الفردية للطلاب', 'تقارير الأداء'] },
  { Icon: IconLayoutDashboard, title: 'بوابة الإدارة', features: ['لوحة تحكم شاملة', 'إدارة الطلاب والمعلمين', 'إدارة الحلقات والمساجد', 'مسارات', 'مؤشرات الأداء (KPIs)', 'تقارير وإحصائيات'] },
  { Icon: IconUserHeart, title: 'بوابة ولي الأمر', features: ['مسيرة الحفظ لابني', 'الدروس المسجّلة', 'متابعة الواجبات', 'سجل الحضور', 'الرسائل مع المعلم'] },
];

const HOW_IT_WORKS: { Icon: TablerIcon; title: string; desc: string }[] = [
  { Icon: IconUserPlus, title: 'تسجيل الطالب', desc: 'يسجّل المدير الطالب ويحدد المسار المناسب بناءً على مستواه' },
  { Icon: IconLink, title: 'ربط الحلقة', desc: 'يُعيَّن الطالب في حلقته ومسجده ويرتبط بمعلمه' },
  { Icon: IconCalendarCheck, title: 'المتابعة اليومية', desc: 'يسجّل المعلم الحضور والواجبات، ويتابع ولي الأمر من بوابته' },
  { Icon: IconTrophy, title: 'التقييم والتقدم', desc: 'نقاط تحفيزية وتقارير دورية تُظهر تقدم كل طالب' },
];

const SLIDE_COUNT = 3;

export default function OnboardingScreen() {
  const theme = useAppTheme();
  const s = useMemo(() => createStyles(theme), [theme]);
  const router = useRouter();
  const completeOnboarding = usePortalStore((st) => st.completeOnboarding);
  const toggleTheme = usePortalStore((st) => st.toggleTheme);
  const [index, setIndex] = useState(0);

  const isLast = index === SLIDE_COUNT - 1;

  // Swipe left for the next slide, right for the previous one. runOnJS keeps the
  // callback off the UI thread so it can call setIndex directly.
  const swipe = Gesture.Pan()
    .runOnJS(true)
    .activeOffsetX([-20, 20])
    .onEnd((e) => {
      if (e.translationX < -40) setIndex((i) => Math.min(i + 1, SLIDE_COUNT - 1));
      else if (e.translationX > 40) setIndex((i) => Math.max(i - 1, 0));
    });

  async function finish() {
    await completeOnboarding();
    router.replace('/');
  }

  const g = theme.goldScale;

  return (
    <DeepSurface lifted testID="onboarding-surface">
      <StatusBar style="light" />
      <SafeAreaView style={s.safe} edges={['top', 'bottom']}>
        <View style={s.topbar}>
          <Pressable
            haptic="select"
            onPress={toggleTheme}
            hitSlop={8}
            style={s.iconBtn}
            accessibilityLabel={theme.mode === 'dark' ? 'الوضع النهاري' : 'الوضع الليلي'}
          >
            {theme.mode === 'dark' ? <IconSun size={20} color={g[200]} /> : <IconMoon size={20} color={g[200]} />}
          </Pressable>
        </View>

        <GestureDetector gesture={swipe}>
          <ScrollView style={s.flex} contentContainerStyle={s.content} showsVerticalScrollIndicator={false}>
            {index === 0 && (
              <View style={s.hero}>
                {/* the arch: a thin gold mihrab outline behind the headline */}
                <ArchCard archHeight={220} style={s.heroArch}><View /></ArchCard>
                <Logo tone="gold" height={52} />
                <Text style={s.basmala}>بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ</Text>
                <Text style={s.heroTitle}>منصة متكاملة لإدارة حلقات تحفيظ القرآن</Text>
                <Text style={s.heroSub}>تجمع الطلاب والمعلمين وأولياء الأمور والإدارة في منظومة واحدة لخدمة كتاب الله.</Text>
              </View>
            )}

            {index === 1 && (
              <View>
                <SectionHead s={s} kicker="بوابات المنصة" title="كل مستخدم يجد ما يحتاجه" sub="أربع بوابات متخصصة، كل منها مصممة خصيصاً لاحتياجات مستخدمها" />
                <View style={s.grid}>
                  {PORTALS.map(({ Icon, title, features }) => (
                    <ArchCard key={title} archHeight={64} style={s.portal}>
                      <View style={s.portalInner}>
                        <View style={s.chip}><Icon size={22} color={g[300]} /></View>
                        <Text style={s.portalTitle}>{title}</Text>
                        {features.slice(0, 3).map((f) => (
                          <Text key={f} style={s.portalFeature} numberOfLines={1}>• {f}</Text>
                        ))}
                      </View>
                    </ArchCard>
                  ))}
                </View>
              </View>
            )}

            {index === 2 && (
              <View>
                <SectionHead s={s} kicker="كيف تعمل المنصة" title="أربع خطوات للبداية" sub="من التسجيل إلى التقدم في كتاب الله" />
                <View style={s.steps}>
                  {HOW_IT_WORKS.map(({ Icon, title, desc }, i) => (
                    <View key={title} style={s.step}>
                      <View style={s.stepNum}><Text style={s.stepNumText}>{toAr(i + 1)}</Text></View>
                      <View style={s.flex}>
                        <View style={s.stepHead}>
                          <Icon size={18} color={g[400]} />
                          <Text style={s.stepTitle}>{title}</Text>
                        </View>
                        <Text style={s.stepDesc}>{desc}</Text>
                      </View>
                    </View>
                  ))}
                </View>
              </View>
            )}
          </ScrollView>
        </GestureDetector>

        <View style={s.bottom}>
          <View style={s.dots}>
            {Array.from({ length: SLIDE_COUNT }, (_, i) => (
              <View key={i} style={[s.dot, i === index && s.dotActive]} />
            ))}
          </View>
          <Button
            variant="gold"
            label={isLast ? 'ابدأ الآن' : 'التالي'}
            onPress={() => (isLast ? finish() : setIndex((i) => i + 1))}
            fullWidth
            size="lg"
          />
        </View>
      </SafeAreaView>
    </DeepSurface>
  );
}

function SectionHead({ s, kicker, title, sub }: { s: ReturnType<typeof createStyles>; kicker: string; title: string; sub: string }) {
  return (
    <View style={s.sectionHead}>
      <Text style={s.kicker}>{kicker}</Text>
      <Text style={s.sectionTitle}>{title}</Text>
      <Text style={s.sectionSub}>{sub}</Text>
    </View>
  );
}

function createStyles(theme: AppTheme) {
  const g = theme.goldScale;
  const soft = 'rgba(251,248,242,0.75)';
  return StyleSheet.create({
    flex: { flex: 1 },
    safe: { flex: 1, paddingHorizontal: 20 },
    // `flex-end` renders at the visual left under forced RTL — matches the login screen.
    topbar: { alignItems: 'flex-end', paddingTop: 8 },
    iconBtn: { width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
    content: { flexGrow: 1, justifyContent: 'center', paddingVertical: 16 },
    hero: { alignItems: 'center', gap: 14, paddingTop: 40, paddingBottom: 24 },
    heroArch: {
      position: 'absolute', top: 0, left: 8, right: 8, bottom: -40,
      borderWidth: 1, borderBottomWidth: 0, borderColor: 'rgba(201,177,131,0.25)',
    },
    basmala: { fontSize: 24, lineHeight: 42, fontFamily: theme.fontQuran, color: g[300], textAlign: 'center', marginTop: 12 },
    heroTitle: { fontSize: 30, lineHeight: 42, fontFamily: theme.fontExtraBold, color: g[50], textAlign: 'center' },
    heroSub: { fontSize: 15, lineHeight: 28, fontFamily: theme.fontRegular, color: soft, textAlign: 'center', paddingHorizontal: 8 },
    sectionHead: { alignItems: 'center', gap: 6, marginBottom: 20 },
    kicker: { fontSize: 12, fontFamily: theme.fontBold, color: g[400] },
    sectionTitle: { fontSize: 22, lineHeight: 32, fontFamily: theme.fontExtraBold, color: g[50], textAlign: 'center' },
    sectionSub: { fontSize: 13, lineHeight: 24, fontFamily: theme.fontRegular, color: soft, textAlign: 'center' },
    grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
    portal: {
      width: '48%', flexGrow: 1,
      backgroundColor: 'rgba(255,255,255,0.05)',
      borderWidth: 1, borderColor: 'rgba(201,177,131,0.25)',
      borderBottomLeftRadius: 16, borderBottomRightRadius: 16,
    },
    portalInner: { alignItems: 'center', gap: 4, paddingTop: 22, paddingBottom: 16, paddingHorizontal: 10 },
    chip: {
      width: 44, height: 44, borderRadius: 22, marginBottom: 6,
      alignItems: 'center', justifyContent: 'center',
      backgroundColor: 'rgba(201,177,131,0.15)',
    },
    portalTitle: { fontSize: 14, fontFamily: theme.fontExtraBold, color: g[50], marginBottom: 4 },
    portalFeature: { fontSize: 11, lineHeight: 18, fontFamily: theme.fontRegular, color: 'rgba(251,248,242,0.7)' },
    steps: { gap: 14 },
    step: {
      flexDirection: 'row', alignItems: 'flex-start', gap: 12,
      borderRadius: 16, borderWidth: 1, borderColor: 'rgba(201,177,131,0.2)',
      backgroundColor: 'rgba(255,255,255,0.04)', padding: 14,
    },
    stepNum: {
      width: 32, height: 32, borderRadius: 16,
      alignItems: 'center', justifyContent: 'center',
      backgroundColor: g[400],
    },
    stepNumText: { fontSize: 14, fontFamily: theme.fontExtraBold, color: theme.burgundy[950] },
    stepHead: { flexDirection: 'row', alignItems: 'center', gap: 6 },
    stepTitle: { fontSize: 15, fontFamily: theme.fontExtraBold, color: g[50] },
    stepDesc: { fontSize: 12, lineHeight: 22, fontFamily: theme.fontRegular, color: 'rgba(251,248,242,0.7)', marginTop: 4 },
    bottom: { paddingTop: 12, paddingBottom: 20, gap: 20, alignItems: 'center', width: '100%' },
    dots: { flexDirection: 'row-reverse', gap: 8 },
    dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: 'rgba(201,177,131,0.3)' },
    dotActive: { width: 22, backgroundColor: g[400] },
  });
}
