import type { ReactNode } from 'react';
import { View, StyleSheet, type StyleProp, type ViewStyle } from 'react-native';
import Svg, { Defs, RadialGradient, Stop, Rect } from 'react-native-svg';
import Pattern from './Pattern';
import { useAppTheme } from '@/lib/hooks/useAppTheme';

/**
 * The web's deep brand surface (login, parent child picker, landing hero):
 * `bg-deeper` + the pattern at 6% / 150px + one soft `--nd-deep-glow` radial
 * glow over the top 70% (`radial-gradient(55% 60% at 50% 30%, glow, transparent)`).
 * Fills its parent; content goes on top.
 * `lifted` (onboarding): the warmer `deep` maroon, a brighter, wider glow and a
 * more visible pattern, so the first screens don't read as near-black.
 */
export default function DeepSurface({ children, style, testID, lifted = false }: {
  children?: ReactNode; style?: StyleProp<ViewStyle>; testID?: string; lifted?: boolean;
}) {
  const theme = useAppTheme();
  const glow = lifted ? theme.liftGlow : theme.deepGlow;
  return (
    <View testID={testID} style={[{ flex: 1, backgroundColor: lifted ? theme.deep : theme.deeper, overflow: 'hidden' }, style]}>
      <Svg pointerEvents="none" style={[styles.glow, lifted && styles.glowLifted]} width="100%" height="100%">
        <Defs>
          <RadialGradient id="nd-deep-glow" cx="50%" cy="30%" rx={lifted ? "75%" : "55%"} ry={lifted ? "70%" : "60%"}>
            <Stop offset="0" stopColor={glow} stopOpacity={1} />
            <Stop offset="1" stopColor={glow} stopOpacity={0} />
          </RadialGradient>
        </Defs>
        <Rect width="100%" height="100%" fill="url(#nd-deep-glow)" />
      </Svg>
      <Pattern opacity={lifted ? 0.1 : 0.06} tile={150} />
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  glow: { position: 'absolute', top: 0, left: 0, right: 0, height: '70%' },
  glowLifted: { height: '85%' },
});
