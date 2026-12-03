import { View } from 'react-native';
import Text from '@/components/ui/Text';
import { useAppTheme } from '@/lib/hooks/useAppTheme';
import { textEnd } from '@/lib/theme';

/**
 * Web NdInfoRow: label (muted, optional gold-ink icon) at the start, bold value
 * at the end, dashed divider under every row but the last (`last`).
 */
export default function InfoRow({
  label,
  value,
  icon,
  last,
}: {
  label: string;
  value: React.ReactNode;
  icon?: (color: string) => React.ReactNode;
  last?: boolean;
}) {
  const theme = useAppTheme();
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 12,
        paddingVertical: 12,
        borderBottomWidth: last ? 0 : 1,
        borderStyle: 'dashed',
        borderColor: theme.input,
      }}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flexShrink: 0 }}>
        {icon?.(theme.goldInk)}
        <Text style={{ fontSize: 14, color: theme.textMuted }}>{label}</Text>
      </View>
      {typeof value === 'string' || typeof value === 'number' ? (
        <Text weight="bold" numberOfLines={2} style={{ flexShrink: 1, fontSize: 14, color: theme.text, textAlign: textEnd }}>
          {value}
        </Text>
      ) : (
        value
      )}
    </View>
  );
}
