import { Stack } from 'expo-router';
import { useStackOptions } from './useStackOptions';

/**
 * Every portal's navigation: its tab group at the root, every other page pushed
 * on top with a native header (back chevron, iOS edge-swipe, slide transition).
 * `forms` open as sheets (swipe down to close) and keep their own FormPage header.
 */
export default function PortalStack({ pages, forms = {} }: { pages: Record<string, string>; forms?: Record<string, string> }) {
  const options = useStackOptions();
  return (
    <Stack screenOptions={options}>
      <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      {Object.entries(pages).map(([name, title]) => (
        <Stack.Screen key={name} name={name} options={{ title }} />
      ))}
      {Object.entries(forms).map(([name, title]) => (
        <Stack.Screen key={name} name={name} options={{ title, presentation: 'modal', headerShown: false }} />
      ))}
    </Stack>
  );
}
