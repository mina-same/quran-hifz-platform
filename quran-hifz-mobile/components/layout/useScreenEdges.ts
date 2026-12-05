import { useContext } from 'react';
import type { Edge } from 'react-native-safe-area-context';
// expo-router ships its own copy of react-navigation; its Stack provides THIS
// context instance (not @react-navigation/elements'). Deep path: re-check on
// expo-router upgrades.
import { HeaderShownContext } from 'expo-router/build/react-navigation/elements';

/**
 * SafeAreaView edges for a screen: a pushed page sits under the native header,
 * which already clears the notch — asking for the top inset again leaves a
 * ~60pt blank band on iPhone. Tab roots (no header) still need it.
 */
export function useScreenEdges(): Edge[] {
  const headerShown = useContext(HeaderShownContext);
  return headerShown ? ['bottom'] : ['top', 'bottom'];
}
