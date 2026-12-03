import { useMemo } from 'react';
import { View, StyleSheet } from 'react-native';
import Text from '@/components/ui/Text';
import Pressable from '@/components/ui/Pressable';
import { useAppTheme } from '@/lib/hooks/useAppTheme';

export interface SegmentedOption {
  value: string;
  label: string;
  icon?: (color: string) => React.ReactNode;
}

/** Web NdSegmented: surface-2 track, active pill = card + brand ink. */
export default function Segmented({
  options,
  value,
  onChange,
}: {
  options: SegmentedOption[];
  value: string;
  onChange: (value: string) => void;
}) {
  const theme = useAppTheme();
  const s = useMemo(() => StyleSheet.create({
    track: {
      flexDirection: 'row',
      gap: 4,
      padding: 4,
      borderRadius: theme.radiusSm,
      borderWidth: 1,
      borderColor: theme.border,
      backgroundColor: theme.surface2,
    },
    item: {
      flex: 1,
      minHeight: 36,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 6,
      borderRadius: 8,
      paddingHorizontal: 10,
    },
    active: { backgroundColor: theme.card, ...theme.shadow.sm },
    label: { fontSize: 13, fontFamily: theme.fontBold, color: theme.textMuted, textAlign: 'center' },
    labelActive: { color: theme.brand },
  }), [theme]);

  return (
    <View style={s.track} accessibilityRole="tablist">
      {options.map((o) => {
        const active = o.value === value;
        return (
          <Pressable
            key={o.value}
            accessibilityRole="tab"
            accessibilityState={{ selected: active }}
            onPress={() => onChange(o.value)}
            style={[s.item, active && s.active]}
          >
            {o.icon?.(active ? theme.brand : theme.textMuted)}
            <Text style={[s.label, active && s.labelActive]} numberOfLines={1}>{o.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}
