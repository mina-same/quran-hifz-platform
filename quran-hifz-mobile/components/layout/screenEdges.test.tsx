import { renderHook } from '@testing-library/react-native';
import { HeaderShownContext } from 'expo-router/build/react-navigation/elements';
import { useScreenEdges } from './useScreenEdges';

test('under a native header: no top inset (the header already clears the notch)', async () => {
  const { result } = await renderHook(() => useScreenEdges(), {
    wrapper: ({ children }) => <HeaderShownContext.Provider value={true}>{children}</HeaderShownContext.Provider>,
  });
  expect(result.current).toEqual(['bottom']);
});

test('tab root / no header: keep the top inset', async () => {
  const { result } = await renderHook(() => useScreenEdges());
  expect(result.current).toEqual(['top', 'bottom']);
});
