import { ActionSheetIOS, Alert, Platform } from 'react-native';

export type RowAction = { label: string; onPress: () => void; destructive?: boolean };

/** A row's long-press menu as the platform's own sheet (iOS action sheet / Android dialog). */
export function showRowMenu(title: string, actions: RowAction[]) {
  if (Platform.OS === 'ios') {
    const destructive = actions.findIndex((a) => a.destructive);
    ActionSheetIOS.showActionSheetWithOptions(
      {
        title,
        options: [...actions.map((a) => a.label), 'إلغاء'],
        destructiveButtonIndex: destructive >= 0 ? destructive : undefined,
        cancelButtonIndex: actions.length,
      },
      (i) => { if (i < actions.length) actions[i].onPress(); },
    );
    return;
  }
  Alert.alert(title, undefined, [
    ...actions.map((a) => ({ text: a.label, style: a.destructive ? ('destructive' as const) : ('default' as const), onPress: a.onPress })),
    { text: 'إلغاء', style: 'cancel' as const },
  ]);
}
