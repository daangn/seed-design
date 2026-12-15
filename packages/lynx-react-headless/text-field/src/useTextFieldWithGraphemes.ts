import { useCallback, useState } from "@lynx-js/react";
import { cacheGraphemes, resolveGraphemes, textFieldPrimitive } from "@seed-design/headless-core";
import { splitGraphemes } from "unicode-segmenter/grapheme";

import { textFieldParts } from "./textFieldParts.js";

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

function splitToArray(value: string): string[] {
  return Array.from(splitGraphemes(value));
}

/**
 * @platform Lynx
 *
 * 값을 grapheme(사용자가 한 글자로 보는 단위)으로 나누고 `maxGraphemeCount`로 자른 결과를 만듭니다.
 * `textFieldRootProps`를 `TextFieldRoot`에 펼치면 `onValueChange`가 grapheme 결과를 함께 받습니다.
 * 입력을 최대 개수에서 막지 않으므로, 넘친 값은 `slicedValue`로 잘라 쓰거나 `counterProps`로 초과를 표시합니다.
 */
export function useTextFieldWithGraphemes({
  maxGraphemeCount,
  value,
  defaultValue,
  onValueChange,
}: UseTextFieldWithGraphemesParams) {
  const [getGraphemes] = useState(() => cacheGraphemes(splitToArray));

  const { api, state, options } = textFieldParts.useRoot({
    value,
    defaultValue,
    onValueChange: (nextValue) => {
      "background only";

      const { graphemes, slicedValue, slicedGraphemes } = resolveGraphemes(
        nextValue,
        getGraphemes,
        maxGraphemeCount,
      );

      onValueChange?.({ value: nextValue, graphemes, slicedValue, slicedGraphemes });
    },
    maxGraphemeCount,
    splitGraphemes: getGraphemes,
  });

  const { count } = textFieldPrimitive.definition.slots.characterCount(state, options);

  const handleValueChange = useCallback(
    (nextValue: string) => {
      "background only";

      api.setValue(nextValue);
    },
    [api],
  );

  return {
    textFieldRootProps: {
      value: state.value,
      onValueChange: handleValueChange,
    },
    counterProps: {
      current: count,
      max: maxGraphemeCount ?? 0,
    },
    graphemes: getGraphemes(state.value),
  };
}
