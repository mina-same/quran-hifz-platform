import { ScrollView, View, StyleSheet } from 'react-native';
import Text from '@/components/ui/Text';
import Pressable from '@/components/ui/Pressable';
import { useAppTheme } from '@/lib/hooks/useAppTheme';
import { toAr } from '@/lib/format';

export type ChipOption<T extends string> = { id: T; label: string; count?: number };

/** One-line horizontally scrolling filter chips, each with its count. */
export default function FilterChips<T extends string>({ options, value, onChange, wrap, testID }: {
  options: ChipOption<T>[]; value: T; onChange: (id: T) => void;
  /** Wrap onto more lines instead of scrolling sideways — every option stays visible. */
  wrap?: boolean;
  testID?: string;
}) {
  const theme = useAppTheme();
  const chips = (
    <>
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
    </>
  );
  return wrap
    ? <View testID={testID} style={[styles.row, styles.wrap]}>{chips}</View>
    : <ScrollView testID={testID} horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.row}>{chips}</ScrollView>;
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: 8, paddingVertical: 2 },
  wrap: { flexWrap: 'wrap' },
  chip: { minHeight: 36, paddingHorizontal: 14, borderRadius: 999, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
});
