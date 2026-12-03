import { useEffect } from 'react';
import { View, StyleSheet, type StyleProp, type ViewStyle } from 'react-native';
import Animated, {
  Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withRepeat, withTiming,
} from 'react-native-reanimated';
import { usePortalStore } from '@/lib/store/portalStore';
import Logo, { type LogoTone } from './Logo';

/** ≈ the web's --ease-brand cubic-bezier(0.22, 1, 0.36, 1): ease-out-quint. */
function EASE(x: number) {
  'worklet';
  return 1 - Math.pow(1 - x, 5);
}
const CYCLE = 2400;

/**
 * Loading state: the brand symbol rising into view from its base, on a loop —
 * the web's NdLoader / `nd-arch-rise` keyframes (main site's ArchReveal). The
 * artwork is never redrawn or recoloured: a bottom-anchored clipping box
 * grows upward to reveal it (RN has no clip-path). Without `tone` it shows the
 * colour symbol in light mode and the gold one in dark mode. Reduced motion →
 * a gentle opacity pulse. Replaces «جارٍ التحميل» text and full-screen spinners.
 */
export default function Loader({
  size = 40,
  tone,
  style,
}: {
  size?: number;
  tone?: LogoTone;
  style?: StyleProp<ViewStyle>;
}) {
  const mode = usePortalStore((s) => s.themeMode);
  const reduced = useReducedMotion();
  const t = useSharedValue(0);

  useEffect(() => {
    t.value = withRepeat(withTiming(1, { duration: CYCLE, easing: Easing.linear }), -1, false);
  }, [t]);

  const height = size;
  const width = Math.round(size * (537 / 600));

  // keyframes: 0% hidden 14px low → 15% opaque → 55–80% fully shown → 100% faded
  const reveal = useAnimatedStyle(() => {
    const p = t.value;
    if (reduced) return { opacity: 0.55 + 0.45 * Math.abs(Math.cos(p * Math.PI)) };
    const rise = Math.min(p / 0.55, 1);
    const eased = EASE(rise);
    const opacity = p < 0.15 ? p / 0.15 : p > 0.8 ? 1 - (p - 0.8) / 0.2 : 1;
    return { opacity, transform: [{ translateY: 14 * (1 - eased) }] };
  });
  // clip-path inset(100% → 0 from the top) = visible height growing from the base
  const clip = useAnimatedStyle(() => {
    if (reduced) return { height };
    return { height: height * EASE(Math.min(t.value / 0.55, 1)) };
  });

  const resolved: LogoTone = tone ?? (mode === 'dark' ? 'gold' : 'color');
  return (
    <View accessibilityRole="progressbar" accessibilityLabel="جارٍ التحميل" style={[styles.wrap, style]}>
      <Animated.View style={[{ width, height, justifyContent: 'flex-end' }, reveal]}>
        <Animated.View style={[{ width, overflow: 'hidden' }, clip]}>
          <Logo variant="symbol" tone={resolved} height={height} style={styles.art} />
        </Animated.View>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: 'center', justifyContent: 'center', paddingVertical: 16 },
  art: { position: 'absolute', bottom: 0, left: 0 },
});
