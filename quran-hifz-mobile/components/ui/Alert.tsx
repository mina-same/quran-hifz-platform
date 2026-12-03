import { Children, useMemo } from 'react';
import { View, StyleSheet } from 'react-native';
import {
  IconInfoCircle, IconCircleCheck, IconAlertTriangle, IconAlertOctagon,
} from '@tabler/icons-react-native';
import Text from '@/components/ui/Text';
import { useAppTheme } from '@/lib/hooks/useAppTheme';

/** Old names (`error`) + the web NdAlert tone `danger`. */
type Variant = 'success' | 'info' | 'warning' | 'error' | 'danger';

interface Props {
  variant?: Variant;
  /** Replaces the tone's default icon. */
  icon?: React.ReactNode;
  title?: string;
  children: React.ReactNode;
}

/** Web NdAlert: soft tone fill, tone/30 border, tone icon + title, body in foreground. */
export default function Alert({ variant = 'info', icon, title, children }: Props) {
  const theme = useAppTheme();
  const tone = useMemo(() => {
    const k = variant === 'error' ? 'danger' : variant;
    const map = {
      info: { ink: theme.info, soft: theme.infoSoft, Icon: IconInfoCircle },
      success: { ink: theme.success, soft: theme.successSoft, Icon: IconCircleCheck },
      warning: { ink: theme.warning, soft: theme.warningSoft, Icon: IconAlertTriangle },
      danger: { ink: theme.danger, soft: theme.dangerSoft, Icon: IconAlertOctagon },
    } as const;
    return map[k];
  }, [theme, variant]);

  const styles = useMemo(() => StyleSheet.create({
    box: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      gap: 10,
      borderWidth: 1,
      borderRadius: theme.radiusSm,
      paddingVertical: 12,
      paddingHorizontal: 14,
    },
    icon: { marginTop: 2 },
    content: { flex: 1, gap: 2 },
    title: { fontSize: 14, fontFamily: theme.fontBold },
    text: { fontSize: 14, fontFamily: theme.fontRegular, lineHeight: 24, color: theme.text },
  }), [theme]);

  // Interpolated message text (`<Alert>عن غياب: {names} — ...</Alert>`) arrives as an
  // array of strings, not a single string — without wrapping those too, React Native
  // throws "Text strings must be rendered within a <Text> component".
  const parts = Children.toArray(children);
  const isTextOnly = parts.length > 0 && parts.every((p) => typeof p === 'string' || typeof p === 'number');
  return (
    <View testID="alert" style={[styles.box, { backgroundColor: tone.soft, borderColor: `${tone.ink}4d` }]}>
      <View style={styles.icon}>{icon ?? <tone.Icon size={20} color={tone.ink} />}</View>
      <View style={styles.content}>
        {title ? <Text style={[styles.title, { color: tone.ink }]}>{title}</Text> : null}
        {isTextOnly ? <Text style={styles.text}>{children}</Text> : children}
      </View>
    </View>
  );
}
