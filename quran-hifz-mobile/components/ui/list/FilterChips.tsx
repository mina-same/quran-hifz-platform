import { ScrollView, StyleSheet } from 'react-native';
import Text from '@/components/ui/Text';
import Pressable from '@/components/ui/Pressable';
import { useAppTheme } from '@/lib/hooks/useAppTheme';
import { toAr } from '@/lib/format';

export type ChipOption<T extends string> = { id: T; label: string; count?: number };

/** One-line horizontally scrolling filter chips, each with its count. */
export default function FilterChips<T extends string>({ options, value, onChange }: { options: ChipOption<T>[]; value: T; onChange: (id: T) => void }) {
  const theme = useAppTheme();
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.row}>
      {options.map((o) => {
        const on = o.id === value;
        const label = o.count === undefined ? o.label : `${o.label} · ${toAr(o.count)}`;
        return (
          <Pressable
            key={o.id}
            haptic="select"
            accessibilityRole="button"
            accessibilityLabel={label}
            accessibilityState={{ selected: on }}
            onPress={() => onChange(o.id)}
            style={[styles.chip, { backgroundColor: on ? theme.brand : theme.card, borderColor: on ? theme.brand : theme.border }]}
          >
            <Text style={{ fontSize: 13, fontFamily: theme.fontBold, color: on ? theme.white : theme.text }}>{label}</Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  row: { gap: 8, paddingVertical: 2 },
  chip: { minHeight: 36, paddingHorizontal: 14, borderRadius: 999, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
});
