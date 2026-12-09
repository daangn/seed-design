import { useCallback, useMemo, useState } from "@lynx-js/react";
import { splitGraphemes } from "unicode-segmenter/grapheme";

import { NATIVE_TEXT_MAX_LENGTH_UNLIMITED } from "./useTextFieldInput.js";

export interface UseTextFieldWithGraphemesParams {
  maxGraphemeCount?: number;
  value?: string;
  defaultValue?: string;
  onValueChange?: (values: {
    value: string;
    graphemes: string[];
    slicedValue: string;
    slicedGraphemes: string[];
  }) => void;
}

let cachedValue = "";
let cachedGraphemes: string[] = [];

function getGraphemes(value: string): string[] {
  if (value === cachedValue) return cachedGraphemes;

  cachedValue = value;
  cachedGraphemes = Array.from(splitGraphemes(value));
  return cachedGraphemes;
}

/**
 * @platform Lynx
 *
 * Splits the value into graphemes and slices it to `maxGraphemeCount`.
 * Spread `textFieldRootProps` onto `TextFieldRoot` to receive grapheme details in `onValueChange`
 * and enforce a UTF-16 insertion cap on the native input while at the limit.
 * `counterProps` provides the character count props.
 */
export function useTextFieldWithGraphemes({
  maxGraphemeCount,
  value: controlledValue,
  defaultValue = "",
  onValueChange,
}: UseTextFieldWithGraphemesParams) {
  const [uncontrolledValue, setUncontrolledValue] = useState(defaultValue);
  const isControlled = controlledValue !== undefined;
  const value = isControlled ? controlledValue : uncontrolledValue;
  const graphemes = useMemo(() => getGraphemes(value), [value]);

  const handleValueChange = useCallback(
    (nextValue: string) => {
      "background only";

      const nextGraphemes = getGraphemes(nextValue);

      const slicedGraphemes =
        maxGraphemeCount === undefined ? nextGraphemes : nextGraphemes.slice(0, maxGraphemeCount);

      if (!isControlled) {
        setUncontrolledValue(nextValue);
      }

      onValueChange?.({
        value: nextValue,
        graphemes: nextGraphemes,
        slicedValue: slicedGraphemes.join(""),
        slicedGraphemes,
      });
    },
    [isControlled, maxGraphemeCount, onValueChange],
  );

  return {
    textFieldRootProps: {
      value,
      onValueChange: handleValueChange,
      nativeInsertionMaxLength:
        maxGraphemeCount === undefined
          ? undefined
          : graphemes.length >= maxGraphemeCount
            ? value.length
            : NATIVE_TEXT_MAX_LENGTH_UNLIMITED,
    },
    counterProps: {
      current: graphemes.length,
      max: maxGraphemeCount ?? 0,
    },
    graphemes,
  };
}
