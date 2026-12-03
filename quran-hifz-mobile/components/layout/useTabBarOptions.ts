import { useMemo, type ComponentProps } from 'react';
import type { Tabs } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAppTheme } from '@/lib/hooks/useAppTheme';

/**
 * One tab-bar look for all four portals: brand ink for the active tab, muted
 * for the rest, card surface with a hairline top border, Almarai bold labels,
 * danger badges.
 */
// expo-router bundles its own copy of react-navigation, so its option types
// differ from @react-navigation/bottom-tabs' — derive them from <Tabs>.
type TabOptions = Exclude<NonNullable<ComponentProps<typeof Tabs>['screenOptions']>, (...args: never[]) => unknown>;

export function useTabBarOptions(): TabOptions {
  const theme = useAppTheme();
  const insets = useSafeAreaInsets();
  return useMemo(() => ({
    headerShown: false,
    tabBarActiveTintColor: theme.brand,
    tabBarInactiveTintColor: theme.textMuted,
    tabBarStyle: {
      backgroundColor: theme.card,
      borderTopColor: theme.border,
      borderTopWidth: 1,
      height: 62 + insets.bottom,
      paddingTop: 6,
    },
    tabBarLabelStyle: { fontFamily: theme.fontBold, fontSize: 11 },
    tabBarBadgeStyle: { backgroundColor: theme.danger, color: theme.white, fontFamily: theme.fontBold, fontSize: 10 },
  }), [theme, insets.bottom]);
}
