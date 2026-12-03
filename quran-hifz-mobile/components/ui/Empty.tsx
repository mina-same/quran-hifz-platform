import { View } from 'react-native';
import { IconMoodEmpty } from '@tabler/icons-react-native';
import Text from '@/components/ui/Text';
import ArchCard from '@/components/brand/ArchCard';
import { useAppTheme } from '@/lib/hooks/useAppTheme';

/**
 * Web NdEmpty: the icon sits in a small mihrab arch, then muted text and an
 * optional action. `icon` receives the colour to draw with.
 */
export default function Empty({
  title,
  hint,
  icon,
  action,
}: {
  title: string;
  hint?: string;
  icon?: (color: string) => React.ReactNode;
  action?: React.ReactNode;
}) {
  const theme = useAppTheme();
  return (
    <View style={{ alignItems: 'center', gap: 12, paddingVertical: 36, paddingHorizontal: 16 }}>
      <ArchCard
        archHeight={30}
        style={{ width: 60, height: 68, backgroundColor: theme.brandSoft, alignItems: 'center', justifyContent: 'center', paddingTop: 8 }}
      >
        {icon ? icon(theme.brand) : <IconMoodEmpty size={26} color={theme.brand} />}
      </ArchCard>
      <Text weight="bold" style={{ fontSize: 15, color: theme.text, textAlign: 'center' }}>{title}</Text>
      {hint ? <Text style={{ fontSize: 13, lineHeight: 22, color: theme.textMuted, textAlign: 'center' }}>{hint}</Text> : null}
      {action ? <View style={{ marginTop: 4 }}>{action}</View> : null}
    </View>
  );
}
