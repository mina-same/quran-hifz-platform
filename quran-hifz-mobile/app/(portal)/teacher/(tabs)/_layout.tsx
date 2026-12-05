import { useMemo, useState } from 'react';
import { Tabs } from 'expo-router';
import {
  IconLayoutDashboard, IconCalendarEvent, IconCalendarCheck, IconMicrophone, IconDots } from '@tabler/icons-react-native';
import { useAppTheme } from '@/lib/hooks/useAppTheme';

type AppTheme = ReturnType<typeof useAppTheme>;
import { tap } from '@/lib/haptics';
import MoreSheet from '@/components/layout/MoreSheet';
import { useTabBarOptions } from '@/components/layout/useTabBarOptions';
import { createMoreTabButton } from '@/components/layout/MoreTabButton';
import { useHomework } from '@/lib/queries/homework';
import { usePortalStore } from '@/lib/store/portalStore';

// Nav items that have no tab of their own — the "المزيد" sheet lists exactly these.
const MORE_IDS = [
  'students', 'dailyreport', 'recordlesson', 'grouphomework', 'plans', 'reports', 'messages', 'settings',
];

export default function TeacherTabLayout() {
  const tabBarOptions = useTabBarOptions();
  const [moreOpen, setMoreOpen] = useState(false);
  // Real count of student homework waiting for this teacher's review.
  const teacherId = usePortalStore((s) => s.authUser?.profileId);
  const { data: pending = [] } = useHomework({ teacher: teacherId, status: 'معلق' });
  const pendingCount = pending.length;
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
      <Tabs.Screen name="dashboard"  options={{ title: 'لوحة التحكم', tabBarIcon: ({ color, size }) => <IconLayoutDashboard size={size} color={color} /> }} />
      <Tabs.Screen name="tracks"     options={{ title: 'مساراتي',      tabBarIcon: ({ color, size }) => <IconCalendarEvent    size={size} color={color} /> }} />
      <Tabs.Screen name="attendance" options={{ title: 'الحضور',        tabBarIcon: ({ color, size }) => <IconCalendarCheck    size={size} color={color} /> }} />
      <Tabs.Screen name="homework"   options={{ title: 'الواجبات',      tabBarIcon: ({ color, size }) => <IconMicrophone       size={size} color={color} />, tabBarBadge: pendingCount > 0 ? pendingCount : undefined }} />
      {/* Opens the sheet instead of navigating to the (empty) more route. */}
      <Tabs.Screen
        name="more"
        options={{ title: 'المزيد', tabBarIcon: ({ color, size }) => <IconDots size={size} color={color} />, tabBarButton: MoreTabButton }}
      />
      {/* Reachable from the "المزيد" sheet only. */}
    </Tabs>

    <MoreSheet
      visible={moreOpen}
      onClose={() => setMoreOpen(false)}
      portal="teacher"
      hiddenIds={MORE_IDS}
    />
    </>
  );
}
