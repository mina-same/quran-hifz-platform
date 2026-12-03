import { Text as RNText, StyleSheet, type TextProps, type TextStyle } from 'react-native';
import { textStart } from '@/lib/theme';

export type TextWeight = 'light' | 'regular' | 'bold' | 'extrabold';

const FAMILY: Record<TextWeight, string> = {
  light: 'Almarai_300Light',
  regular: 'Almarai_400Regular',
  bold: 'Almarai_700Bold',
  extrabold: 'Almarai_800ExtraBold',
};

/** fontWeight → Almarai weight (it ships 300/400/700/800 only). */
function weightFromFontWeight(w: TextStyle['fontWeight']): TextWeight {
  const n = w === 'bold' ? 700 : w === 'normal' || w == null ? 400 : Number(w);
  if (n >= 800) return 'extrabold';
  if (n >= 600) return 'bold';
  if (n <= 300) return 'light';
  return 'regular';
}

/**
 * Drop-in replacement for react-native's <Text> that starts every line at the
 * right, where Arabic reads from, and renders in Almarai.
 *
 * The app forces RTL, and RN then swaps left/right text alignment — so a bare
 * <Text> (and, worse, one that says `textAlign: 'right'`) ends up visually
 * LEFT-aligned. See the `textStart` / `textEnd` comment in lib/theme.ts.
 *
 * The base style comes first in the array, so any `textAlign` a call site passes
 * — 'center' for a banner, `textEnd` for a deliberate flush-left label — still wins.
 *
 * Weight: Android ignores `fontWeight` with custom fonts, so the weight is
 * picked by family. Order: the `weight` prop, then a style `fontFamily`, then a
 * style `fontWeight` mapped to a family, then regular. `fontWeight` itself is
 * dropped so iOS doesn't synthesise a fake bold on top.
 */
export default function Text({ style, weight, ...rest }: TextProps & { weight?: TextWeight }) {
  const flat = StyleSheet.flatten(style) ?? {};
  const fontFamily = weight
    ? FAMILY[weight]
    : flat.fontFamily ?? FAMILY[weightFromFontWeight(flat.fontWeight)];
  return <RNText {...rest} style={[styles.base, flat, { fontFamily, fontWeight: undefined }]} />;
}

const styles = StyleSheet.create({
  base: { textAlign: textStart },
});
