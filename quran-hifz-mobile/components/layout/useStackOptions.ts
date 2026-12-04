import { useMemo, type ComponentProps } from 'react';
import type { Stack } from 'expo-router';
import { useAppTheme } from '@/lib/hooks/useAppTheme';

// expo-router bundles its own react-navigation types — derive them from <Stack>.
type StackOptions = Exclude<NonNullable<ComponentProps<typeof Stack>['screenOptions']>, (...args: never[]) => unknown>;

/**
 * Native stack header for pushed pages: page title, back chevron (+ iOS
 * edge-swipe back), card surface, brand ink, no hairline shadow.
 */
export function useStackOptions(): StackOptions {
  const theme = useAppTheme();
  return useMemo(() => ({
    headerShown: true,
    headerTitleAlign: 'center',
    headerBackButtonDisplayMode: 'minimal',
    headerTintColor: theme.brand,
    headerStyle: { backgroundColor: theme.card },
    headerShadowVisible: false,
    headerTitleStyle: { fontFamily: theme.fontBold, fontSize: 16, color: theme.text },
    contentStyle: { backgroundColor: theme.bg },
  }), [theme]);
}
