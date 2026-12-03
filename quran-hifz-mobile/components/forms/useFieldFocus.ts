import { useState } from 'react';
import type { NativeSyntheticEvent, TargetedEvent, TextInputProps, ViewStyle } from 'react-native';
import type { useAppTheme } from '@/lib/hooks/useAppTheme';

type FocusEvt = NativeSyntheticEvent<TargetedEvent>;

/**
 * Web `fieldCls` focus ring for RN fields: 1px `input` border at rest, 2px
 * gold `ring` while focused, `danger` on error. The extra pixel comes out of
 * the padding so the text doesn't jump.
 */
export function useFieldFocus(
  theme: ReturnType<typeof useAppTheme>,
  { error, onFocus, onBlur, padH, padV }: {
    error?: boolean;
    onFocus?: TextInputProps['onFocus'];
    onBlur?: TextInputProps['onBlur'];
    padH: number;
    padV: number;
  },
) {
  const [focused, setFocused] = useState(false);
  const ring = focused;
  const border: ViewStyle = {
    borderWidth: ring ? 2 : 1,
    borderColor: error ? theme.danger : ring ? theme.ring : theme.input,
    paddingHorizontal: padH - (ring ? 1 : 0),
    paddingVertical: padV - (ring ? 1 : 0),
  };
  return {
    border,
    handlers: {
      onFocus: (e: FocusEvt) => { setFocused(true); onFocus?.(e); },
      onBlur: (e: FocusEvt) => { setFocused(false); onBlur?.(e); },
    },
  };
}
