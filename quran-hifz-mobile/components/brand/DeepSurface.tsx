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
 */
export default function DeepSurface({ children, style, testID }: { children?: ReactNode; style?: StyleProp<ViewStyle>; testID?: string }) {
  const theme = useAppTheme();
  return (
    <View testID={testID} style={[{ flex: 1, backgroundColor: theme.deeper, overflow: 'hidden' }, style]}>
      <Svg pointerEvents="none" style={styles.glow} width="100%" height="100%">
        <Defs>
          <RadialGradient id="nd-deep-glow" cx="50%" cy="30%" rx="55%" ry="60%">
            <Stop offset="0" stopColor={theme.deepGlow} stopOpacity={1} />
            <Stop offset="1" stopColor={theme.deepGlow} stopOpacity={0} />
          </RadialGradient>
        </Defs>
        <Rect width="100%" height="100%" fill="url(#nd-deep-glow)" />
      </Svg>
      <Pattern opacity={0.06} tile={150} />
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  glow: { position: 'absolute', top: 0, left: 0, right: 0, height: '70%' },
});
