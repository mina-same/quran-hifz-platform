import { useMemo, useState } from 'react';
import { Pressable, View, StyleSheet, ViewStyle, ActivityIndicator, Platform } from 'react-native';
import Text from '@/components/ui/Text';
import { useAppTheme } from '@/lib/hooks/useAppTheme';
import { tap, medium } from '@/lib/haptics';

/** Web NdButton variants; `secondary` is the old name for `outline`. */
type Variant = 'primary' | 'gold' | 'outline' | 'ghost' | 'danger' | 'secondary';
type Size = 'sm' | 'default' | 'lg';

interface Props {
  label: string;
  onPress?: () => void;
  variant?: Variant;
  size?: Size;
  disabled?: boolean;
  loading?: boolean;
  icon?: React.ReactNode;
  style?: ViewStyle;
  fullWidth?: boolean;
  /**
   * Press feedback. Defaults to a light tap ('medium' for `danger`, which is
   * usually destructive). Pass 'none' when the screen fires its own haptic for
   * this press and the two would double up.
   */
  haptic?: 'tap' | 'medium' | 'none';
}

/**
 * Built per-theme rather than at module scope (a frozen map bakes the light
 * palette in). Values follow the web's NdButton (src/redesign/components/primitives.tsx).
 */
function buildVariants(theme: ReturnType<typeof useAppTheme>): Record<Variant, { bg: string; text: string; border?: string; elevated?: boolean }> {
  const outline = { bg: 'transparent', text: theme.brand, border: theme.input };
  return {
    primary:   { bg: theme.primary,              text: theme.primaryFg, elevated: true },
    gold:      { bg: theme.goldScale[400],       text: theme.burgundy[950] },
    outline,
    secondary: outline,
    ghost:     { bg: 'transparent',              text: theme.mutedFg },
    danger:    { bg: theme.dangerSoft,           text: theme.danger },
  };
}

// shadcn-style sizing: fixed control heights so labels always sit centred.
const SIZES: Record<Size, { height: number; paddingHorizontal: number; fontSize: number; radius: number; gap: number }> = {
  sm:      { height: 36, paddingHorizontal: 14, fontSize: 13, radius: 12, gap: 6 },
  default: { height: 44, paddingHorizontal: 18, fontSize: 14, radius: 12, gap: 8 },
  lg:      { height: 52, paddingHorizontal: 22, fontSize: 15, radius: 14, gap: 8 },
};

export default function Button({
  label, onPress, variant = 'primary', size = 'default', disabled, loading, icon, style, fullWidth, haptic,
}: Props) {
  const theme = useAppTheme();
  const v = useMemo(() => buildVariants(theme)[variant], [theme, variant]);
  const s = SIZES[size];
  const [pressed, setPressed] = useState(false);

  const styles = useMemo(() => StyleSheet.create({
    box: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      // Keeps every child (and any press feedback) inside the rounded corners.
      overflow: 'hidden',
    },
    selfStart: {
      alignSelf: 'flex-start',
    },
    fullWidth: {
      alignSelf: 'stretch',
      width: '100%',
    },
    pressed: {
      opacity: 0.85,
      transform: [{ scale: 0.98 }],
    },
    disabled: {
      opacity: 0.5,
    },
    label: {
      fontFamily: theme.fontCairoBold,
      textAlign: 'center',
      includeFontPadding: false,
    },
  }), [theme]);
  const kind = haptic ?? (variant === 'danger' ? 'medium' : 'tap');

  // The coloured box is a plain View with a plain style array: NativeWind's JSX
  // interop (jsxImportSource: 'nativewind') drops `style={({ pressed }) => …}`
  // functions on native, which left the button with no background at all.
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled || loading}
      onPressIn={() => {
        // Fires at finger-down so the feedback lands with the touch. A disabled
        // or loading button is inert, so it stays silent.
        if (!disabled && !loading && kind !== 'none') (kind === 'medium' ? medium : tap)();
        setPressed(true);
      }}
      onPressOut={() => setPressed(false)}
      style={fullWidth ? styles.fullWidth : styles.selfStart}
    >
      <View
        testID="button-box"
        style={[
          styles.box,
          {
            backgroundColor: v.bg,
            height: s.height,
            paddingHorizontal: s.paddingHorizontal,
            borderRadius: s.radius,
            gap: s.gap,
          },
          v.border ? { borderWidth: 1, borderColor: v.border } : null,
          v.elevated && Platform.OS === 'ios' ? theme.shadow.sm : null,
          fullWidth ? styles.fullWidth : styles.selfStart,
          pressed ? styles.pressed : null,
          disabled ? styles.disabled : null,
          style,
        ]}
      >
        {loading ? (
          <ActivityIndicator color={v.text} size="small" />
        ) : (
          <>
            {icon}
            <Text style={[styles.label, { color: v.text, fontSize: s.fontSize, lineHeight: s.fontSize + 6 }]}>
              {label}
            </Text>
          </>
        )}
      </View>
    </Pressable>
  );
}
