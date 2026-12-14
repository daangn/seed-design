import { useCallback } from "@lynx-js/react";
import { resolveGraphemes, textFieldPrimitive } from "@seed-design/headless-core";
import { splitGraphemes } from "unicode-segmenter/grapheme";

import { textFieldParts } from "./textFieldParts.js";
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
 * 값을 grapheme(사용자가 한 글자로 보는 단위)으로 나누고 `maxGraphemeCount`로 자른 결과를 만듭니다.
 * `textFieldRootProps`를 `TextFieldRoot`에 펼치면 `onValueChange`가 grapheme 결과를 함께 받고,
 * 최대 개수에 도달한 동안 native 입력에 UTF-16 삽입 상한을 적용합니다.
 * `counterProps`는 글자 수 표시에 씁니다.
 */
export function useTextFieldWithGraphemes({
  maxGraphemeCount,
  value,
  defaultValue,
  onValueChange,
}: UseTextFieldWithGraphemesParams) {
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

  const { count, remaining } = textFieldPrimitive.definition.slots.characterCount(state, options);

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
      nativeInsertionMaxLength:
        maxGraphemeCount === undefined
          ? undefined
          : remaining === 0
            ? state.value.length
            : NATIVE_TEXT_MAX_LENGTH_UNLIMITED,
    },
    counterProps: {
      current: count,
      max: maxGraphemeCount ?? 0,
    },
    graphemes: getGraphemes(state.value),
  };
}
