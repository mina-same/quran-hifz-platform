import { TextInput, View, StyleSheet } from 'react-native';
import { IconSearch, IconX } from '@tabler/icons-react-native';
import Pressable from '@/components/ui/Pressable';
import { useAppTheme } from '@/lib/hooks/useAppTheme';

/** Pinned list search: icon, text, and a 44pt clear button once there is text. */
export default function SearchBar({ value, onChangeText, placeholder }: { value: string; onChangeText: (t: string) => void; placeholder: string }) {
  const theme = useAppTheme();
  return (
    <View style={[styles.box, { backgroundColor: theme.card, borderColor: theme.border }]}>
      <IconSearch size={18} color={theme.textMuted} />
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={theme.textMuted}
        returnKeyType="search"
        autoCorrect={false}
        style={[styles.input, { color: theme.text, fontFamily: theme.fontRegular }]}
      />
      {value ? (
        <Pressable haptic="select" accessibilityRole="button" accessibilityLabel="مسح البحث" hitSlop={6} onPress={() => onChangeText('')} style={styles.clear}>
          <IconX size={16} color={theme.textMuted} />
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  box: { flexDirection: 'row', alignItems: 'center', gap: 8, borderWidth: 1, borderRadius: 12, paddingStart: 12, height: 46 },
  // TextInput is NOT swapped under forced RTL (see lib/theme.ts) — 'right' reads right.
  input: { flex: 1, fontSize: 15, textAlign: 'right', paddingVertical: 0 },
  clear: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
});
