import { useState, type ReactNode } from 'react';
import { View, type StyleProp, type ViewStyle, type LayoutChangeEvent } from 'react-native';

/**
 * The mihrab arch from the logo — the design system's ONE signature shape
 * (web: `arch-top` utility, `border-start-*-radius: 50% 88px`). RN has no
 * elliptical radii, so the top corners get a circular radius of half the
 * card's width, capped at `archHeight`. Use it only where the web does: login
 * card, portal/onboarding cards, the feature tile.
 */
export default function ArchCard({
  children,
  style,
  archHeight = 88,
}: {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
  archHeight?: number;
}) {
  const [width, setWidth] = useState(0);
  const r = width ? Math.min(width / 2, archHeight) : archHeight;
  return (
    <View
      testID="arch-card"
      onLayout={(e: LayoutChangeEvent) => setWidth(e.nativeEvent.layout.width)}
      style={[style, { borderTopLeftRadius: r, borderTopRightRadius: r, overflow: 'hidden' }]}
    >
      {children}
    </View>
  );
}
