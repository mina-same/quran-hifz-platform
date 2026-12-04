import { useMemo } from 'react';
import { useLocalSearchParams } from 'expo-router';
import { ScrollView, StyleSheet } from 'react-native';
import Text from '@/components/ui/Text';
import { SafeAreaView } from 'react-native-safe-area-context';
import TrackDetail from '@/components/domain/TrackDetail';
import { useAppTheme } from '@/lib/hooks/useAppTheme';

type AppTheme = ReturnType<typeof useAppTheme>;

export default function TeacherTrackDetailRoute() {
  const theme = useAppTheme();
  const s = useMemo(() => createS(theme), [theme]);
  const { id } = useLocalSearchParams<{ id?: string }>();

  return (
    <SafeAreaView style={s.safe} edges={['bottom']}>
      <ScrollView contentContainerStyle={s.page} showsVerticalScrollIndicator={false}>
        {id ? <TrackDetail trackId={id} role="teacher" /> : <Text style={s.muted}>لم يتم تحديد مسار</Text>}
      </ScrollView>
    </SafeAreaView>
  );
}

function createS(theme: AppTheme) {
  return StyleSheet.create({
    safe: { flex: 1, backgroundColor: theme.bg },
    page: { padding: theme.pagePadding },
    muted: { fontSize: 13, color: theme.textMuted, fontFamily: theme.fontCairo, textAlign: 'center', paddingVertical: 24 },
  });
}
