import { cacheGraphemes, resolveGraphemes, textFieldPrimitive } from "@seed-design/headless-core";
import { createReactParts } from "@seed-design/react-create-parts";
import { useCallback, useState } from "react";
import { collectGraphemes } from "unicode-segmenter/grapheme";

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

const textFieldParts = /*#__PURE__*/ (() => createReactParts(textFieldPrimitive, {}))();

export function useTextFieldWithGraphemes({
  maxGraphemeCount,
  value,
  defaultValue,
  onValueChange,
}: UseTextFieldWithGraphemesParams) {
  const [splitGraphemes] = useState(() => cacheGraphemes(collectGraphemes));

  const root = textFieldParts.useRoot({
    value,
    defaultValue,
    onValueChange: (nextValue) => {
      const { graphemes, slicedValue, slicedGraphemes } = resolveGraphemes(
        nextValue,
        splitGraphemes,
        maxGraphemeCount,
      );

      onValueChange?.({ value: nextValue, graphemes, slicedValue, slicedGraphemes });
    },
    maxGraphemeCount,
    splitGraphemes,
  });

  const { api } = root;
  const { count } = textFieldParts.getPart("characterCount", root).state;

  const handleValueChange = useCallback(
    (nextValue: string) => {
      api.setValue(nextValue);
    },
    [api],
  );

  return {
    textFieldRootProps: {
      value: root.state.value,
      onValueChange: handleValueChange,
    },
    counterProps: {
      current: count,
      max: maxGraphemeCount ?? 0,
    },
    graphemes: splitGraphemes(root.state.value),
  };
}
