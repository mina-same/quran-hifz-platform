import { useMemo, useEffect } from 'react';
import { View, ScrollView, StyleSheet } from 'react-native';
import Text from '@/components/ui/Text';
import Pressable from '@/components/ui/Pressable';
import { useParentChildren } from '@/lib/queries/parent';
import { usePortalStore } from '@/lib/store/portalStore';
import { useAppTheme } from '@/lib/hooks/useAppTheme';
import Loader from '@/components/brand/Loader';

type AppTheme = ReturnType<typeof useAppTheme>;

/**
 * Child picker for the parent portal (web: ParentChildSwitch in the topbar of
 * every parent page) — rendered at the top of each child-scoped parent screen;
 * the choice lives in portalStore's `selectedChildId`.
 *
 * - No valid selection: first child auto-selected; one child: no picker UI.
 * - Multiple children: horizontal pill picker.
 * - Zero children / loading / error: lightweight inline states.
 */
export default function ChildSelector() {
  const theme = useAppTheme();
  const s = useMemo(() => createS(theme), [theme]);
  const { data: children, isLoading, isError } = useParentChildren();
  const selectedChildId = usePortalStore((s) => s.selectedChildId);
  const setSelectedChild = usePortalStore((s) => s.setSelectedChild);

  useEffect(() => {
    // Web gates the parent portal behind a child pick; here we default to the
    // first child so every screen shows the same child the pills highlight.
    if (children?.length && !children.some((c) => c._id === selectedChildId)) {
      setSelectedChild(children[0]._id);
    }
  }, [children, selectedChildId, setSelectedChild]);

  if (isLoading) {
    return (
      <View style={s.center}>
        <Loader size={28} />
      </View>
    );
  }

  if (isError) {
    return (
      <View style={s.center}>
        <Text style={s.errorText}>تعذّر تحميل قائمة الأبناء.</Text>
      </View>
    );
  }

  if (!children || children.length === 0) {
    return (
      <View style={s.center}>
        <Text style={s.emptyText}>لا يوجد طلاب مرتبطون بحسابك.</Text>
      </View>
    );
  }

  // Single child: auto-selected above, no picker needed.
  if (children.length === 1) {
    return null;
  }

  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.row}>
      {children.map((child) => {
        const active = child._id === selectedChildId;
        return (
          <Pressable
            haptic="select"
            key={child._id}
            accessibilityLabel="تغيير الابن"
            onPress={() => setSelectedChild(child._id)}
            style={[s.pill, active && s.pillActive]}
          >
            <View testID="avatar" style={[s.initial, active && s.initialActive]}>
              <Text style={[s.initialText, active && s.initialTextActive]}>{child.name.trim().charAt(0)}</Text>
            </View>
            <Text style={[s.pillText, active && s.pillTextActive]} numberOfLines={1}>{child.name}</Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

/** Web ParentChildSwitch: initials + name pills, the active one in the brand fill. */
function createS(theme: AppTheme) {
  return StyleSheet.create({
    row: { flexDirection: 'row', gap: 8, paddingBottom: 2 },
    center: { paddingVertical: 10, alignItems: 'center' },
    pill: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
      paddingStart: 4,
      paddingEnd: 14,
      height: 40,
      maxWidth: 220,
      borderRadius: theme.radiusFull,
      borderWidth: 1,
      borderColor: theme.border,
      backgroundColor: theme.card,
    },
    pillActive: { backgroundColor: theme.primary, borderColor: theme.primary },
    initial: {
      width: 30, height: 30, borderRadius: 15,
      alignItems: 'center', justifyContent: 'center',
      backgroundColor: theme.secondary,
    },
    initialActive: { backgroundColor: 'rgba(255,255,255,0.18)' },
    initialText: { fontSize: 13, fontFamily: theme.fontExtraBold, color: theme.goldInk },
    initialTextActive: { color: theme.primaryFg },
    pillText: { fontSize: 13, fontFamily: theme.fontBold, color: theme.text, flexShrink: 1 },
    pillTextActive: { color: theme.primaryFg },
    errorText: { fontSize: 12, fontFamily: theme.fontRegular, color: theme.danger },
    emptyText: { fontSize: 12, fontFamily: theme.fontRegular, color: theme.textMuted },
  });
}
