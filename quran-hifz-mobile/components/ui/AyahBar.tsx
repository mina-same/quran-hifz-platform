import { useMemo } from 'react';
import { View, StyleSheet } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Text from '@/components/ui/Text';
import { useAppTheme } from '@/lib/hooks/useAppTheme';

/** Web NdAyahBar: deep burgundy band, gold hairlines either side, Amiri ayah in gold-100. */
export default function AyahBar({
  children = '﴿ وَلَقَدْ يَسَّرْنَا الْقُرْآنَ لِلذِّكْرِ فَهَلْ مِن مُّدَّكِرٍ ﴾',
}: { children?: string }) {
  const theme = useAppTheme();

  const styles = useMemo(() => StyleSheet.create({
    bar: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      paddingVertical: 14,
      paddingHorizontal: 16,
      borderRadius: theme.radiusLg,
      backgroundColor: theme.deep,
      marginBottom: 16,
      overflow: 'hidden',
      ...(theme.mode === 'dark' ? { borderWidth: 1, borderColor: 'rgba(201,177,131,0.2)' } : null),
    },
    line: { flex: 1, height: 1, maxWidth: 48 },
    ayah: {
      flexShrink: 1,
      color: theme.goldScale[100],
      fontFamily: theme.fontQuran,
      fontSize: 19,
      lineHeight: 34,
      textAlign: 'center',
    },
  }), [theme]);

  const gold = 'rgba(201,177,131,0.6)';
  return (
    <View testID="ayah-bar" style={styles.bar}>
      <LinearGradient colors={['transparent', gold]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={styles.line} />
      <Text style={styles.ayah}>{children}</Text>
      <LinearGradient colors={[gold, 'transparent']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={styles.line} />
    </View>
  );
}
