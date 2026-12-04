import { useMemo, useState } from 'react';
import { Tabs } from 'expo-router';
import {
  IconHome, IconUsers, IconCalendarEvent, IconChartBar, IconDots,
} from '@tabler/icons-react-native';
import { useAppTheme } from '@/lib/hooks/useAppTheme';
import { usePortalStore } from '@/lib/store/portalStore';

type AppTheme = ReturnType<typeof useAppTheme>;
import { tap } from '@/lib/haptics';
import MoreSheet from '@/components/layout/MoreSheet';
import { useTabBarOptions } from '@/components/layout/useTabBarOptions';
import { createMoreTabButton } from '@/components/layout/MoreTabButton';

// The 5 admin tabs (platform max). Every other page is pushed on the parent
// Stack (../_layout.tsx). Nav items with no tab of their own — the "المزيد" sheet lists exactly these.
// A supervisor (who reuses this same tab layout) never sees "register" (a
// pure-create page, gated by readOnly anyway) or "supervisors" (admin-only).
const ADMIN_MORE_IDS = ['register', 'teachers', 'parents', 'masajid', 'supervisors', 'messages', 'dailyreports', 'gradechanges', 'kpis'];
const SUPERVISOR_MORE_IDS = ['teachers', 'parents', 'masajid', 'messages', 'dailyreports', 'gradechanges', 'kpis'];

export default function AdminTabLayout() {
  const tabBarOptions = useTabBarOptions();
  const [moreOpen, setMoreOpen] = useState(false);
  const isSupervisor = usePortalStore((s) => s.authUser?.role === 'supervisor');
  const moreIds = isSupervisor ? SUPERVISOR_MORE_IDS : ADMIN_MORE_IDS;
  // Memoised so the tab button keeps its identity across renders — an inline
  // component would be a new type every render and remount the tab.
  const MoreTabButton = useMemo(() => createMoreTabButton(() => setMoreOpen(true)), []);

  return (
    <>
    <Tabs
      // Every tab press ticks. The "المزيد" tab never reaches this listener —
      // its custom tabBarButton short-circuits navigation and fires its own.
      screenListeners={{ tabPress: () => tap() }}
      screenOptions={tabBarOptions}
    >
      <Tabs.Screen name="dashboard" options={{ title: 'الرئيسية', tabBarIcon: ({ color, size }) => <IconHome size={size} color={color} /> }} />
      <Tabs.Screen name="students"  options={{ title: 'الطلاب',   tabBarIcon: ({ color, size }) => <IconUsers size={size} color={color} /> }} />
      <Tabs.Screen name="tracks"    options={{ title: 'المسارات', tabBarIcon: ({ color, size }) => <IconCalendarEvent size={size} color={color} /> }} />
      <Tabs.Screen name="reports"   options={{ title: 'التقارير', tabBarIcon: ({ color, size }) => <IconChartBar size={size} color={color} /> }} />
      <Tabs.Screen
        name="more"
        options={{ title: 'المزيد', tabBarIcon: ({ color, size }) => <IconDots size={size} color={color} />, tabBarButton: MoreTabButton }}
      />
    </Tabs>

    <MoreSheet
      visible={moreOpen}
      onClose={() => setMoreOpen(false)}
      portal="admin"
      hiddenIds={moreIds}
    />
    </>
  );
}
