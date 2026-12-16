import { useListItem } from "@floating-ui/react";
import { useLayoutEffect } from "@radix-ui/react-use-layout-effect";
import type * as React from "react";
import { useSelectContext } from "./useSelectContext";

export interface UseSelectItemProps {
  value: string;
  disabled?: boolean;
  /** 키보드 typeahead가 비교할 문자열을 덮어씁니다. */
  typeaheadLabel?: string;
  /**
   * 옵션 행에 렌더링하는 표시 라벨입니다. 문자열이고 `typeaheadLabel`을 생략하면 typeahead
   * 라벨로도 씁니다. 트리거는 한 줄짜리 값 슬롯이라 노드의 레이아웃을 유지할 수 없으므로
   * 대신 `textValue`를 표시합니다. 트리거에 노드를 보여주려면 루트의 `formatValue`를 사용합니다.
   */
  label?: React.ReactNode;
  /**
   * 트리거 표시와 숨겨진 네이티브 `<option>` 텍스트에 쓰는 문자열 값입니다. 생략하면
   * `label`이 문자열일 때는 `label`을, 아니면 옵션의 `value`를 씁니다. `label`이
   * `ReactNode`이면 지정합니다. 이때 `typeaheadLabel`이 없으면 typeahead 비교 문자열로도 씁니다.
   */
  textValue?: string;
  /**
   * 옵션의 아이콘입니다. headless 항목은 직접 렌더링하지 않고 등록만 하며, 이 항목만
   * 선택되어 있을 때 트리거의 prefix 슬롯에 다시 렌더링합니다. 단일 `svg` 요소를 기대하며,
   * 그 요소에 연결한 ref는 두 렌더링 위치 중 한 곳에만 연결됩니다.
   */
  icon?: React.ReactNode;
}

/** @internal */
export type UseSelectItemReturn = ReturnType<typeof useSelectItem>;

// Registers one rendered option with the root: its position in the list (for
// typeahead and aria-activedescendant) and its display payload (for the trigger
// display and the hidden native `<option>`).
/** @internal */
export function useSelectItem(props: UseSelectItemProps) {
  const { value, disabled, typeaheadLabel, label, textValue, icon } = props;
  const { getItemProps, registerOption, unregisterOption } = useSelectContext();

  const resolvedTextValue = textValue ?? (typeof label === "string" ? label : value);

  // `null` excludes disabled options from typeahead (APG: they are not typeable).
  // A ReactNode label falls back to `textValue` rather than letting floating-ui
  // read the DOM textContent, which would concatenate every rendered part
  // (label + description) into the match string.
  const { ref: listRef, index } = useListItem({
    label: disabled
      ? null
      : (typeaheadLabel ?? (typeof label === "string" ? label : resolvedTextValue)),
  });

  // SSR-safe (no-op on the server): registration runs in a layout effect so the
  // trigger value paints in the same frame items mount, instead of one frame late.
  useLayoutEffect(() => {
    if (
      process.env.NODE_ENV !== "production" &&
      textValue === undefined &&
      label != null &&
      typeof label !== "string"
    ) {
      console.warn(
        `SelectItem "${value}": \`label\` is a ReactNode, so \`textValue\` falls back to the option value — and \`textValue\` is what the trigger and the hidden <option> show, since the trigger never renders the \`label\` node. Pass \`textValue\` to set the display string.`,
      );
    }

    registerOption(value, { label, textValue: resolvedTextValue, icon });
    return () => unregisterOption(value);
  }, [value, label, textValue, resolvedTextValue, icon, registerOption, unregisterOption]);

  return {
    ...getItemProps(props, index),

    // label/icon are the item's own props, handed straight back so styled
    // `ItemLabel`/`ItemPrefixIcon` can consume them without the caller
    // re-threading them through the registry.
    label,
    icon,

    refs: {
      item: listRef,
    },
  };
}
