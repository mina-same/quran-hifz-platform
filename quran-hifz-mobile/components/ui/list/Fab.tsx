import { StyleSheet } from 'react-native';
import { IconPlus } from '@tabler/icons-react-native';
import Text from '@/components/ui/Text';
import Pressable from '@/components/ui/Pressable';
import { useAppTheme } from '@/lib/hooks/useAppTheme';

/** Floating primary action, bottom corner in thumb reach (Material FAB, RTL end). */
export default function Fab({ label, onPress }: { label: string; onPress: () => void }) {
  const theme = useAppTheme();
  return (
    <Pressable
      haptic="medium"
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={[styles.fab, { backgroundColor: theme.brand }, theme.shadow.md]}
    >
      <IconPlus size={20} color={theme.white} />
      <Text style={{ color: theme.white, fontFamily: theme.fontBold, fontSize: 14 }}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  fab: {
    position: 'absolute', bottom: 20, left: 20, height: 52, paddingHorizontal: 18, borderRadius: 26,
    flexDirection: 'row', alignItems: 'center', gap: 8,
  },
});
