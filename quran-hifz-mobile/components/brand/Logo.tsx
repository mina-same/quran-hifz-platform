import { Image, type ImageStyle, type StyleProp } from 'react-native';

/**
 * Official artwork only (byte copies of the web's /public/brand, which copies
 * the main site). Brand rule — same as the web's NdLogo: never recolour,
 * stretch, rotate or add effects, so only the height is configurable and the
 * width always follows the artwork's own ratio. Gold artwork is for burgundy /
 * dark backgrounds, colour artwork for light ones. Stacked exists in colour only.
 */
export const LOGO_SOURCES = {
  'horizontal-color': require('@/assets/brand/logo-horizontal-color.png'),
  'horizontal-gold': require('@/assets/brand/logo-horizontal-gold.png'),
  'stacked-color': require('@/assets/brand/logo-stacked-color.png'),
  'symbol-color': require('@/assets/brand/symbol-color.png'),
  'symbol-gold': require('@/assets/brand/symbol-gold.png'),
} as const;

/** width / height of each artwork file. */
const RATIO = { horizontal: 1414 / 480, stacked: 583 / 900, symbol: 537 / 600 } as const;

export type LogoVariant = 'horizontal' | 'stacked' | 'symbol';
export type LogoTone = 'color' | 'gold';

export default function Logo({
  variant = 'horizontal',
  tone = 'color',
  height = 48,
  style,
}: {
  variant?: LogoVariant;
  tone?: LogoTone;
  height?: number;
  style?: StyleProp<ImageStyle>;
}) {
  const key = (variant === 'stacked' ? 'stacked-color' : `${variant}-${tone}`) as keyof typeof LOGO_SOURCES;
  return (
    <Image
      testID="brand-logo"
      source={LOGO_SOURCES[key]}
      resizeMode="contain"
      accessible={variant !== 'symbol'}
      accessibilityRole={variant !== 'symbol' ? 'image' : undefined}
      accessibilityLabel={variant !== 'symbol' ? 'جمعية تحفيظ القرآن بالعماير' : undefined}
      style={[style, { height, width: Math.round(height * RATIO[variant]) }]}
    />
  );
}
