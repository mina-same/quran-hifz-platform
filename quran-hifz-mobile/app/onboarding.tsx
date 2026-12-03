import { useMemo, useState } from 'react';
import { View, Image, StyleSheet } from 'react-native';
import Text from '@/components/ui/Text';
import Pressable from '@/components/ui/Pressable';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import { IconSun, IconMoon } from '@tabler/icons-react-native';
import { usePortalStore } from '@/lib/store/portalStore';
import { useAppTheme } from '@/lib/hooks/useAppTheme';
import Button from '@/components/ui/Button';
import ArchCard from '@/components/brand/ArchCard';
import DeepSurface from '@/components/brand/DeepSurface';

type AppTheme = ReturnType<typeof useAppTheme>;

/* The original three illustrated slides (content unchanged), on the new
   brand colors: lifted maroon surface, gold arch, cream type, gold button. */
const SLIDES = [
  {
    image: require('@/assets/onboarding/1.png'),
    title: 'حفظ القرآن الكريم\nنور لحياتك',
    desc: 'نساعدك على حفظ كتاب الله وتدبره خطوة بخطوة بإذن الله.',
  },
  {
    image: require('@/assets/onboarding/2.png'),
    title: 'متابعة يومية\nوتشجيع مستمر',
    desc: 'خطط يومية مرنة، وإحصائيات تساعدك على الاستمرار وتحقيق أهدافك.',
  },
  {
    image: require('@/assets/onboarding/3.png'),
    title: 'اجعل القرآن\nجزءاً من يومك',
    desc: 'منصة تجمع لك الأدوات والمجتمع لتعيش رحلة حفظ مميزة.',
  },
];

export default function OnboardingScreen() {
  const theme = useAppTheme();
  const s = useMemo(() => createStyles(theme), [theme]);
  const router = useRouter();
  const completeOnboarding = usePortalStore((st) => st.completeOnboarding);
  const toggleTheme = usePortalStore((st) => st.toggleTheme);
  const [index, setIndex] = useState(0);

  const isLast = index === SLIDES.length - 1;
  const slide = SLIDES[index];

  // Swipe left for the next slide, right for the previous one. runOnJS keeps the
  // callback off the UI thread so it can call setIndex directly.
  const swipe = Gesture.Pan()
    .runOnJS(true)
    .activeOffsetX([-20, 20])
    .onEnd((e) => {
      if (e.translationX < -40) setIndex((i) => Math.min(i + 1, SLIDES.length - 1));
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
          <View style={s.content}>
            <View style={s.art}>
              {/* thin gold mihrab outline behind the illustration */}
              <ArchCard archHeight={150} style={s.arch}><View /></ArchCard>
              <Image testID="onboarding-image" source={slide.image} style={s.image} resizeMode="contain" />
            </View>
            <Text style={s.title}>{slide.title}</Text>
            <Text style={s.desc}>{slide.desc}</Text>
          </View>
        </GestureDetector>

        <View style={s.bottom}>
          <View style={s.dots}>
            {SLIDES.map((_, i) => (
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

function createStyles(theme: AppTheme) {
  const g = theme.goldScale;
  return StyleSheet.create({
    safe: { flex: 1, paddingHorizontal: 24 },
    // `flex-end` renders at the visual left under forced RTL — matches the login screen.
    topbar: { alignItems: 'flex-end', paddingTop: 8 },
    iconBtn: { width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
    content: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 8 },
    art: { width: 280, height: 300, alignItems: 'center', justifyContent: 'flex-end', marginBottom: 22 },
    arch: {
      position: 'absolute', top: 0, left: 0, right: 0, bottom: 0,
      borderWidth: 1, borderBottomWidth: 0, borderColor: 'rgba(201,177,131,0.3)',
      backgroundColor: 'rgba(255,255,255,0.04)',
    },
    image: { width: 250, height: 250, marginBottom: 12 },
    title: { fontSize: 26, lineHeight: 40, fontFamily: theme.fontExtraBold, color: g[50], textAlign: 'center' },
    desc: {
      fontSize: 15, lineHeight: 28, fontFamily: theme.fontRegular, color: 'rgba(251,248,242,0.75)',
      textAlign: 'center', paddingHorizontal: 8, marginTop: 6,
    },
    bottom: { paddingTop: 12, paddingBottom: 20, gap: 20, alignItems: 'center', width: '100%' },
    dots: { flexDirection: 'row-reverse', gap: 8 },
    dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: 'rgba(201,177,131,0.3)' },
    dotActive: { width: 22, backgroundColor: g[400] },
  });
}
