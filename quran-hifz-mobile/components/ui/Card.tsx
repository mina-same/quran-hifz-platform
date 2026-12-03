import { useMemo } from 'react';
import { View, StyleSheet, ViewProps } from 'react-native';
import { useAppTheme } from '@/lib/hooks/useAppTheme';

interface Props extends ViewProps {
  children: React.ReactNode;
  noPadding?: boolean;
}

export default function Card({ children, noPadding, style, ...rest }: Props) {
  const theme = useAppTheme();

  const styles = useMemo(() => StyleSheet.create({
    card: {
      backgroundColor: theme.card,
      // Flat, as the web's NdCard: 1px border, no shadow, rounded-2xl.
      borderRadius: theme.radiusLg,
      borderWidth: 1,
      borderColor: theme.border,
      padding: 18,
    },
    noPadding: {
      padding: 0,
    },
  }), [theme]);

  return (
    <View style={[styles.card, noPadding && styles.noPadding, style]} {...rest}>
      {children}
    </View>
  );
}
