import { useCallback, useMemo } from 'react';
import { View, StyleSheet } from 'react-native';
import Text from '@/components/ui/Text';
import {
  BottomSheetScrollView,
  BottomSheetFooter,
  type BottomSheetFooterProps,
} from '@gorhom/bottom-sheet';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { IconX, IconLogout, IconSun, IconMoon, IconChevronLeft } from '@tabler/icons-react-native';
import { usePortalStore } from '@/lib/store/portalStore';
import { useAppTheme } from '@/lib/hooks/useAppTheme';
import { PORTALS } from '@/lib/constants/portals';
import type { PortalType, NavGroup } from '@/lib/types/portal';
import { ICON_MAP } from './iconMap';
import BottomSheet from '@/components/ui/BottomSheet';
import Pressable from '@/components/ui/Pressable';
import ScopeTabs from '@/components/ui/ScopeTabs';
import Logo from '@/components/brand/Logo';
import Pattern from '@/components/brand/Pattern';
import { initials } from '@/components/ui/Avatar';
import type { GenderScope } from '@/lib/constants/genderScope';

const GENDER_SCOPE_OPTIONS = [
  { value: 'all', label: 'الكل' },
  { value: 'male', label: 'بنين' },
  { value: 'female', label: 'بنات' },
];

interface Props {
  visible: boolean;
  onClose: () => void;
  portal: PortalType;
  hiddenIds: string[];
}

/**
 * The web's NdSidebar on a phone: a deep burgundy sheet with the gold logo and
 * portal badge on top, the portal's nav groups (only the items with no tab of
 * their own), and the user / theme / logout footer.
 */
export default function MoreSheet({ visible, onClose, portal, hiddenIds }: Props) {
  const router = useRouter();
  const theme = useAppTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);
  const { genderScope, setGenderScope, readOnly } = usePortalStore();

  const groups: NavGroup[] = PORTALS[portal].nav
    .map((g) => ({ ...g, items: g.items.filter((i) => hiddenIds.includes(i.id)) }))
    .filter((g) => g.items.length > 0);

  const handleNavigate = (id: string) => {
    onClose();
    router.push(`/(portal)/${portal}/${id}` as never);
  };

  // Pinned by the library on top of the scroll content (absolute + zIndex).
  const renderFooter = useCallback(
    (props: BottomSheetFooterProps) => (
      <BottomSheetFooter {...props}>
        <MoreSheetFooter onClose={onClose} />
      </BottomSheetFooter>
    ),
    [onClose],
  );

  return (
    <BottomSheet visible={visible} onClose={onClose} snapPoints={['85%']} rawContent footerComponent={renderFooter} tone="deep">
      <View style={styles.sheetInner}>
        <Pattern opacity={0.05} />
        <View style={styles.header}>
          <View style={{ gap: 10 }}>
            <Logo tone="gold" height={36} />
            <View style={styles.badge}>
              <View style={styles.badgeDot} />
              <Text style={styles.badgeText}>{PORTALS[portal].badge}</Text>
            </View>
          </View>
          <Pressable onPress={onClose} hitSlop={10} style={styles.closeBtn} accessibilityLabel="إغلاق">
            <IconX size={19} color={theme.goldScale[200]} />
          </Pressable>
        </View>

        {/* A supervisor's gender scope is fixed at account creation — nothing to
            switch, so the control is hidden entirely (readOnly). */}
        {portal === 'admin' && !readOnly && (
          <View style={styles.genderScope}>
            <Text style={styles.groupLabel}>النطاق</Text>
            <ScopeTabs options={GENDER_SCOPE_OPTIONS} value={genderScope} onChange={(v) => setGenderScope(v as GenderScope)} />
          </View>
        )}

        <BottomSheetScrollView
          style={styles.list}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          enableFooterMarginAdjustment
        >
          {groups.map((g) => (
            <View key={g.group}>
              <Text testID="more-group" style={styles.groupLabel}>{g.group}</Text>
              {g.items.map((item) => {
                const Icon = ICON_MAP[item.icon] ?? IconX;
                return (
                  <Pressable key={item.id} style={styles.row} onPress={() => handleNavigate(item.id)}>
                    <Icon size={20} color={theme.goldScale[400]} />
                    <View style={styles.rowText}>
                      <Text style={styles.rowLabel} numberOfLines={1}>{item.label}</Text>
                      {!!item.desc && <Text style={styles.rowDesc} numberOfLines={1}>{item.desc}</Text>}
                    </View>
                    {item.dot && <View style={styles.rowDot} accessibilityLabel="جديد" />}
                    <IconChevronLeft size={17} color="rgba(218,200,163,0.5)" />
                  </Pressable>
                );
              })}
            </View>
          ))}
        </BottomSheetScrollView>
      </View>
    </BottomSheet>
  );
}

/**
 * User chip, theme toggle and logout. The safe-area gap is PADDING INSIDE the
 * footer, not `bottomInset`: the library measures only the footer's own height
 * for enableFooterMarginAdjustment. Exported for tests (the sheet mock does
 * not render footers).
 */
export function MoreSheetFooter({ onClose }: { onClose: () => void }) {
  const router = useRouter();
  const theme = useAppTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);
  const insets = useSafeAreaInsets();
  const { user, logout, themeMode, toggleTheme } = usePortalStore();

  const handleLogout = () => {
    onClose();
    logout();
    router.replace('/');
  };

  return (
    <View style={[styles.footer, { paddingBottom: theme.space.md + insets.bottom }]}>
      <View style={styles.avatar}>
        <Text style={styles.avatarText}>{user?.initials || initials(user?.name ?? '')}</Text>
      </View>
      <View style={styles.userInfo}>
        <Text style={styles.userName} numberOfLines={1}>{user?.name}</Text>
        <Text style={styles.userRole} numberOfLines={1}>{user?.role}</Text>
      </View>
      <Pressable
        haptic="select"
        onPress={toggleTheme}
        hitSlop={8}
        style={styles.footerBtn}
        accessibilityLabel={themeMode === 'dark' ? 'وضع النهار' : 'وضع الليل'}
      >
        {themeMode === 'dark' ? <IconSun size={19} color={theme.goldScale[300]} /> : <IconMoon size={19} color={theme.goldScale[300]} />}
      </Pressable>
      <Pressable haptic="medium" onPress={handleLogout} hitSlop={8} style={styles.footerBtn} accessibilityLabel="تسجيل الخروج">
        <IconLogout size={19} color={theme.goldScale[300]} />
      </Pressable>
    </View>
  );
}

function createStyles(theme: ReturnType<typeof useAppTheme>) {
  const goldLine = 'rgba(201,177,131,0.15)';
  return StyleSheet.create({
    sheetInner: { flex: 1, overflow: 'hidden' },
    header: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      justifyContent: 'space-between',
      paddingHorizontal: 22,
      paddingTop: 6,
      paddingBottom: 16,
      borderBottomWidth: 1,
      borderBottomColor: goldLine,
    },
    badge: {
      flexDirection: 'row',
      alignItems: 'center',
      alignSelf: 'flex-start',
      gap: 6,
      borderRadius: theme.radiusFull,
      backgroundColor: 'rgba(201,177,131,0.15)',
      paddingHorizontal: 12,
      paddingVertical: 2,
    },
    badgeDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: theme.goldScale[400] },
    badgeText: { fontSize: 12, fontFamily: theme.fontBold, color: theme.goldScale[300] },
    closeBtn: {
      width: 38, height: 38, borderRadius: theme.radiusFull,
      alignItems: 'center', justifyContent: 'center',
      backgroundColor: 'rgba(201,177,131,0.1)',
    },
    genderScope: { paddingHorizontal: 22, paddingTop: 12, paddingBottom: 4 },
    list: { flex: 1 },
    listContent: { paddingHorizontal: 14, paddingBottom: theme.space.xl },
    groupLabel: {
      fontSize: 11,
      fontFamily: theme.fontBold,
      color: 'rgba(218,200,163,0.55)',
      marginTop: 18,
      marginBottom: 6,
      paddingHorizontal: 10,
    },
    /** Plain object style, never `({ pressed }) => …` — NativeWind's interop drops function styles on native. */
    row: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      minHeight: 52,
      paddingHorizontal: 12,
      paddingVertical: 8,
      borderRadius: 14,
    },
    rowText: { flex: 1, minWidth: 0 },
    rowLabel: { fontSize: 15, color: 'rgba(251,248,242,0.9)', fontFamily: theme.fontBold },
    rowDesc: { fontSize: 12, color: 'rgba(218,200,163,0.6)', fontFamily: theme.fontRegular, marginTop: 1 },
    rowDot: { width: 7, height: 7, borderRadius: 4, backgroundColor: theme.goldScale[400] },
    // Pinned over the scroll content, so it paints its own opaque background.
    footer: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
      paddingHorizontal: 18,
      paddingTop: theme.space.md,
      backgroundColor: theme.deeper,
      borderTopWidth: 1,
      borderTopColor: goldLine,
    },
    avatar: {
      width: 40, height: 40, borderRadius: 20,
      alignItems: 'center', justifyContent: 'center',
      backgroundColor: 'rgba(201,177,131,0.15)',
      borderWidth: 1, borderColor: 'rgba(201,177,131,0.4)',
    },
    avatarText: { fontSize: 14, color: theme.goldScale[200], fontFamily: theme.fontExtraBold },
    userInfo: { flex: 1, minWidth: 0 },
    userName: { fontSize: 13, color: theme.goldScale[50], fontFamily: theme.fontBold },
    userRole: { fontSize: 12, color: 'rgba(218,200,163,0.6)', fontFamily: theme.fontRegular, marginTop: 1 },
    footerBtn: { width: 38, height: 38, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  });
}
