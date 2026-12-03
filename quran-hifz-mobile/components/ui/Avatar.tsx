import { View } from 'react-native';
import Text from '@/components/ui/Text';
import { useAppTheme } from '@/lib/hooks/useAppTheme';

/** Same rule as the web's `initials()`: first letters of the first two words. */
export function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '؟';
  if (parts.length === 1) return parts[0].slice(0, 2);
  return (parts[0][0] ?? '') + (parts[1][0] ?? '');
}

/** Web NdAvatar: gold secondary fill, gold-ink initials, gold-300 ring. */
export default function Avatar({ name, size = 40 }: { name: string; size?: number }) {
  const theme = useAppTheme();
  return (
    <View
      testID="avatar"
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        backgroundColor: theme.secondary,
        borderWidth: 1,
        borderColor: theme.goldScale[300],
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <Text weight="extrabold" style={{ color: theme.goldInk, fontSize: Math.round(size * 0.35), textAlign: 'center' }}>
        {initials(name)}
      </Text>
    </View>
  );
}
