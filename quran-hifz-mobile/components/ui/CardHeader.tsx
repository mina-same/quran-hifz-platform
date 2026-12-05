import { useMemo } from 'react';
import { View, StyleSheet, ViewStyle } from 'react-native';
import Text from '@/components/ui/Text';
import { useAppTheme } from '@/lib/hooks/useAppTheme';

interface Props {
  title: string;
  /** Tabler icon, drawn in a brand-soft chip (web NdCard header). Receives the ink colour. */
  icon?: (color: string) => React.ReactNode;
  subtitle?: string;
  right?: React.ReactNode;
  style?: ViewStyle;
}

export default function CardHeader({ title, icon, subtitle, right, style }: Props) {
  const theme = useAppTheme();

  const styles = useMemo(() => StyleSheet.create({
    row: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginBottom: 14,
    },
    left: {
      flex: 1,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
    },
    chip: {
      width: 32, height: 32, borderRadius: 8,
      alignItems: 'center', justifyContent: 'center',
      backgroundColor: theme.brandSoft,
    },
    title: {
      fontSize: 16,
      fontFamily: theme.fontExtraBold,
      color: theme.text,
    },
    subtitle: {
      fontSize: 12,
      color: theme.textMuted,
      fontFamily: theme.fontRegular,
      marginTop: 2,
    },
  }), [theme]);

  return (
    <View style={[styles.row, style]}>
      <View style={styles.left}>
        {icon ? <View style={styles.chip}>{icon(theme.brand)}</View> : null}
        <View style={{ flex: 1 }}>
          <Text style={styles.title} numberOfLines={1}>{title}</Text>
          {!!subtitle && <Text style={styles.subtitle}>{subtitle}</Text>}
        </View>
      </View>
      {right && <View>{right}</View>}
    </View>
  );
}
