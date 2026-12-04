import { View } from 'react-native';
import { IconX } from '@tabler/icons-react-native';
import Text from '@/components/ui/Text';
import Pressable from '@/components/ui/Pressable';
import { useAppTheme } from '@/lib/hooks/useAppTheme';

export type AddForm = { name: string; email: string; password: string };
export const EMPTY_ADD: AddForm = { name: '', email: '', password: '' };

export type EditForm = { name: string; email: string; newPassword: string };
export type Credentials = { email: string; password: string };

/** A linked child in the parent's «ربط الأبناء» sheet; × unlinks (labelled, 44pt hit area). */
export function ChildChip({ name, onRemove, theme }: { name: string; onRemove?: () => void; theme: ReturnType<typeof useAppTheme> }) {
  return (
    <View style={{
      flexDirection: 'row', alignItems: 'center', gap: 4,
      backgroundColor: theme.greenPale, borderRadius: theme.radiusFull,
      paddingHorizontal: 10, paddingVertical: 4,
    }}>
      <Text style={{ fontSize: 12, fontFamily: theme.fontCairo, color: theme.green }}>{name}</Text>
      {!!onRemove && (
        <Pressable haptic="medium" onPress={onRemove} hitSlop={14} accessibilityRole="button" accessibilityLabel={`إلغاء ربط ${name}`}>
          <IconX size={13} color={theme.green} />
        </Pressable>
      )}
    </View>
  );
}
