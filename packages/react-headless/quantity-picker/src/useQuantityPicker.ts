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
  /** Current quantity when controlled. */
  value?: number;
  /** Initial quantity when uncontrolled. Falls back to `min`. */
  defaultValue?: number;
  /** Called when the quantity changes. */
  onValueChange?: (value: number) => void;

  /** Minimum selectable quantity. */
  min: number;
  /** Maximum selectable quantity. */
  max: number;
  /**
   * Amount changed by one action.
   * @default 1
   */
  step?: number;

  /**
   * Disables all interactions.
   * @default false
   */
  disabled?: boolean;
  /**
   * Marks the quantity as invalid.
   * @default false
   */
  invalid?: boolean;
  /**
   * Shows the value but prevents changes.
   * @default false
   */
  readOnly?: boolean;
  /** Puts all or specific actions into a loading state and blocks them. */
  loading?: QuantityPickerLoading;

  /** Called when the Remove button is pressed. */
  onRemove?: () => void;
  /** Returns the displayed quantity text. Use it to append units or supplementary text. */
  getValueText?: QuantityPickerGetValueText;
  /**
   * Layout direction of the buttons and value.
   * @default "ltr"
   */
  dir?: "ltr" | "rtl";
}

type QuantityPickerRemovableProps = {
  /** Turns the Decrement button into a Remove button when the value is `min`. */
  removable: true;
  /** Accessible name of the Remove button. */
  removeAriaLabel: string;
};

type QuantityPickerNonRemovableProps = {
  /**
   * Turns the Decrement button into a Remove button when the value is `min`.
   * @default false
   */
  removable?: false;
  /** Accessible name of the Remove button. */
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
