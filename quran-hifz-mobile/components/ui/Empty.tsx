import { View } from 'react-native';
import Text from '@/components/ui/Text';
import Doodle, { type DoodleName } from '@/components/brand/Doodle';
import { useAppTheme } from '@/lib/hooks/useAppTheme';

/**
 * Web NdEmpty: a hand-drawn doodle (same art as the web), then the message
 * and an optional action. Pick the doodle that matches the content; «box» is
 * the web's fallback.
 */
export default function Empty({
  title,
  hint,
  doodle = 'box',
  action,
}: {
  title: string;
  hint?: string;
  doodle?: DoodleName;
  action?: React.ReactNode;
}) {
  const theme = useAppTheme();
  return (
    <View style={{ alignItems: 'center', gap: 14, paddingVertical: 36, paddingHorizontal: 16 }}>
      <Doodle name={doodle} />
      <Text weight="bold" style={{ fontSize: 15, color: theme.text, textAlign: 'center' }}>{title}</Text>
      {hint ? <Text style={{ fontSize: 13, lineHeight: 22, color: theme.textMuted, textAlign: 'center' }}>{hint}</Text> : null}
      {action ? <View style={{ marginTop: 4 }}>{action}</View> : null}
    </View>
  );
}
