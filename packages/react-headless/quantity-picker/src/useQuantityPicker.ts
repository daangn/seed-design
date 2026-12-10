import { ariaAttr, buttonProps, dataAttr, elementProps, inputProps } from "@seed-design/dom-utils";
import { assertQuantityPickerOptions, quantityPickerPrimitive } from "@seed-design/headless-core";
import { usePrimitive } from "@seed-design/react-use-primitive";
import { useMemo, type ReactNode } from "react";

export type QuantityPickerLoading =
  | boolean
  | {
      decrement?: boolean;
      increment?: boolean;
    };

export type QuantityPickerGetValueText = (valueText: string, value: number | string) => ReactNode;

const defaultGetValueText: QuantityPickerGetValueText = (valueText) => valueText;

interface UseQuantityPickerBaseProps {
  /** 제어 상태에서 현재 수량을 지정합니다. */
  value?: number;
  /** 비제어 상태에서 초기 수량을 지정합니다. 지정하지 않으면 `min`을 사용합니다. */
  defaultValue?: number;
  /** 수량이 변경될 때 호출됩니다. */
  onValueChange?: (value: number) => void;

  /** 선택할 수 있는 최소 수량입니다. */
  min: number;
  /** 선택할 수 있는 최대 수량입니다. */
  max: number;
  /**
   * 한 번의 조작으로 변경할 수량입니다.
   * @default 1
   */
  step?: number;

  /**
   * 모든 조작을 비활성화합니다.
   * @default false
   */
  disabled?: boolean;
  /**
   * 수량이 유효하지 않은 상태임을 나타냅니다.
   * @default false
   */
  invalid?: boolean;
  /**
   * 값을 표시하되 변경할 수 없도록 합니다.
   * @default false
   */
  readOnly?: boolean;
  /** 전체 또는 특정 action을 loading 상태로 전환하고 해당 조작을 막습니다. */
  loading?: QuantityPickerLoading;

  /** Remove 버튼을 누를 때 호출됩니다. */
  onRemove?: () => void;
  /** 표시할 수량 텍스트를 반환합니다. 단위나 보조 설명을 덧붙일 때 사용합니다. */
  getValueText?: QuantityPickerGetValueText;
  /**
   * 버튼과 값의 배치 방향입니다.
   * @default "ltr"
   */
  dir?: "ltr" | "rtl";
}

type QuantityPickerRemovableProps = {
  /** 값이 `min`일 때 Decrement 버튼을 Remove 버튼으로 전환합니다. */
  removable: true;
  /** Remove 버튼의 접근성 이름입니다. */
  removeAriaLabel: string;
};

type QuantityPickerNonRemovableProps = {
  /**
   * 값이 `min`일 때 Decrement 버튼을 Remove 버튼으로 전환합니다.
   * @default false
   */
  removable?: false;
  /** Remove 버튼의 접근성 이름입니다. */
  removeAriaLabel?: string;
};

export type UseQuantityPickerProps = UseQuantityPickerBaseProps &
  (QuantityPickerRemovableProps | QuantityPickerNonRemovableProps);

export type UseQuantityPickerReturn = ReturnType<typeof useQuantityPicker>;

export function useQuantityPicker(props: UseQuantityPickerProps) {
  const {
    defaultValue,
    dir = "ltr",
    disabled = false,
    getValueText = defaultGetValueText,
    invalid = false,
    loading,
    max,
    min,
    onRemove,
    onValueChange,
    readOnly = false,
    removeAriaLabel,
    removable = false,
    step = 1,
    value: valueProp,
  } = props;

  const options = {
    value: valueProp,
    defaultValue,
    onValueChange,
    min,
    max,
    step,
    disabled,
    readOnly,
    loading,
    removable,
    onRemove,
  };

  assertQuantityPickerOptions(options);
  const { state, api } = usePrimitive(quantityPickerPrimitive, options);

  const {
    value,
    isAtMin,
    isAtMax,
    isRemoveButton,
    decrementDisabled,
    incrementDisabled,
    decrementLoading,
    incrementLoading,
  } = quantityPickerPrimitive.definition.slots.root(state, options);

  const { increment, decrement, remove } = useMemo(
    () => ({
      increment: () => {
        api.increment();
      },
      decrement: () => {
        api.decrement();
      },
      remove: () => {
        api.remove();
      },
    }),
    [api],
  );

  // Keep readOnly buttons focusable: native `disabled` excludes readOnly while `aria-disabled` includes it.
  const decrementNativeDisabled = disabled || (!isRemoveButton && isAtMin);
  const incrementNativeDisabled = disabled || isAtMax;
  const decrementBlocked = decrementDisabled || decrementLoading;
  const incrementBlocked = incrementDisabled || incrementLoading;

  const stateProps = elementProps({
    "data-disabled": dataAttr(disabled),
    "data-invalid": dataAttr(invalid),
    "data-loading": dataAttr(decrementLoading || incrementLoading),
    "data-max": dataAttr(isAtMax),
    "data-min": dataAttr(isAtMin),
    "data-readonly": dataAttr(readOnly),
  });

  return {
    value,
    min,
    max,
    step,
    dir,
    disabled,
    invalid,
    readOnly,
    removable,
    isAtMin,
    isAtMax,
    isRemoveButton,
    decrementLoading,
    incrementLoading,
    decrementDisabled,
    incrementDisabled,

    increment,
    decrement,
    remove,
    stateProps,
    getValueText,

    rootProps: elementProps({
      ...stateProps,
      role: "group",
      dir,
      "aria-disabled": ariaAttr(disabled),
    }),
    decrementButtonProps: buttonProps({
      ...stateProps,
      type: "button",
      disabled: decrementNativeDisabled,
      "aria-busy": ariaAttr(decrementLoading),
      "aria-disabled": ariaAttr(decrementBlocked),
      "aria-label": isRemoveButton ? removeAriaLabel : undefined,
      "data-disabled": dataAttr(decrementDisabled),
      "data-loading": dataAttr(decrementLoading),
      "data-remove": dataAttr(isRemoveButton),
      onClick(event) {
        if (event.defaultPrevented) return;
        decrement();
      },
    }),
    incrementButtonProps: buttonProps({
      ...stateProps,
      type: "button",
      disabled: incrementNativeDisabled,
      "aria-busy": ariaAttr(incrementLoading),
      "aria-disabled": ariaAttr(incrementBlocked),
      "data-disabled": dataAttr(incrementDisabled),
      "data-loading": dataAttr(incrementLoading),
      onClick(event) {
        if (event.defaultPrevented) return;
        increment();
      },
    }),
    decrementIconProps: {
      "data-disabled": dataAttr(decrementDisabled),
    },
    incrementIconProps: {
      "data-disabled": dataAttr(incrementDisabled),
    },
    valueDisplayProps: elementProps({
      ...stateProps,
      "aria-atomic": "true",
      "aria-live": "polite",
      children: getValueText(String(value), value),
    }),
    hiddenInputProps: inputProps({
      ...stateProps,
      type: "hidden",
      value: String(value),
      disabled,
      readOnly,
    }),
  };
}
