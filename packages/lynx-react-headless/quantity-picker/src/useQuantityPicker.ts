import { useCallback, useMemo, useState, type ReactNode } from "@lynx-js/react";
import type { IntrinsicElements } from "@lynx-js/types";
import {
  assertQuantityPickerOptions,
  inheritField,
  quantityPickerPrimitive,
} from "@seed-design/headless-core";
import { useFieldContext } from "@seed-design/lynx-react-field";
import { quantityPickerParts } from "./quantityPickerParts.js";

type ViewProps = IntrinsicElements["view"];

export type QuantityPickerLoading =
  | boolean
  | {
      decrement?: boolean;
      increment?: boolean;
    };

export type QuantityPickerGetValueText = (valueText: string, value: number | string) => ReactNode;

const defaultGetValueText: QuantityPickerGetValueText = (valueText) => valueText;

export interface UseQuantityPickerBaseProps extends Pick<ViewProps, "accessibility-label"> {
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
   * Disables all interactions. Inherits from the enclosing `FieldRoot` via `inheritField`.
   * @default false
   */
  disabled?: boolean;
  /**
   * Marks the quantity as invalid. Inherits from the enclosing `FieldRoot` via `inheritField`.
   * @default false
   */
  invalid?: boolean;
  /**
   * Shows the value but prevents changes. Inherits from the enclosing `FieldRoot` via `inheritField`.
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
   * Layout direction of the buttons and value. With `"rtl"`, Root reverses its children.
   * @default "ltr"
   */
  dir?: "ltr" | "rtl";
}

type QuantityPickerRemovableProps = {
  /** Turns the Decrement button into a Remove button when the value is `min`. */
  removable: true;
  /** Accessible name of the Remove button. Replaces the Decrement button's `accessibility-label`. */
  removeAccessibilityLabel: string;
  onRemove: () => void;
};

type QuantityPickerNonRemovableProps = {
  /**
   * Turns the Decrement button into a Remove button when the value is `min`.
   * @default false
   */
  removable?: false;
  /** Accessible name of the Remove button. */
  removeAccessibilityLabel?: string;
};

export type UseQuantityPickerProps = UseQuantityPickerBaseProps &
  (QuantityPickerRemovableProps | QuantityPickerNonRemovableProps);

export type QuantityPickerRootNativeProps = Required<Pick<ViewProps, "accessibility-element">>;

export type QuantityPickerValueDisplayNativeProps = Required<
  Pick<ViewProps, "accessibility-element" | "accessibility-value" | "flatten">
> &
  Pick<ViewProps, "accessibility-label">;

export interface UseQuantityPickerReturn {
  value: number;
  min: number;
  max: number;
  step: number;
  dir: "ltr" | "rtl";
  disabled: boolean;
  invalid: boolean;
  readOnly: boolean;
  removable: boolean;
  isAtMin: boolean;
  isAtMax: boolean;
  /** `true` when `removable` and the value is `min`. The Decrement button then removes. */
  isRemoveButton: boolean;
  removeAccessibilityLabel?: string;
  decrementLoading: boolean;
  incrementLoading: boolean;
  /** `true` when `disabled`, `readOnly`, or the `min` bound (unless it turns into Remove) blocks Decrement. Excludes loading. */
  decrementDisabled: boolean;
  /** `true` when `disabled`, `readOnly`, or `max` blocks Increment. Excludes loading. */
  incrementDisabled: boolean;
  getValueText: QuantityPickerGetValueText;
  /** Result of `getValueText(String(value), value)`. */
  valueText: ReactNode;
  /** Unless blocked, adds `step` and stops at `max`. */
  increment: () => void;
  /** Unless blocked, subtracts `step` and stops at `min`. Calls `remove` in the Remove state. */
  decrement: () => void;
  /** Unless Decrement is blocked, calls `onRemove` without changing the value. */
  remove: () => void;
  /** Spread onto the Root native view. Root is not an accessibility element; ValueDisplay exposes the name and current quantity. */
  rootProps: QuantityPickerRootNativeProps;
  /** Accessibility defaults for the name and current quantity, spread onto the ValueDisplay native view. Props spread later override them. */
  valueDisplayProps: QuantityPickerValueDisplayNativeProps;
}

function getAccessibleText(valueText: ReactNode, value: number) {
  return typeof valueText === "string" || typeof valueText === "number"
    ? String(valueText)
    : String(value);
}

/**
 * @platform Lynx
 *
 * Headless hook providing the QuantityPicker range, controlled state, Remove, per-action loading blocks, and Root and ValueDisplay accessibility defaults.
 * Unlike web `@seed-design/react-quantity-picker`, Lynx has no form submission model, so no hidden input is created.
 */
export function useQuantityPicker(props: UseQuantityPickerProps): UseQuantityPickerReturn {
  const {
    defaultValue,
    dir = "ltr",
    getValueText = defaultGetValueText,
    loading,
    max,
    min,
    onRemove,
    onValueChange,
    removeAccessibilityLabel,
    removable = false,
    step = 1,
    value: valueProp,
    "accessibility-label": accessibilityLabel,
  } = props;

  const { disabled, readOnly, invalid } = inheritField(useFieldContext({ strict: false }), props);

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
  const { instance, api, state } = quantityPickerParts.useRoot(options);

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

  const increment = useCallback(() => {
    "background only";
    api.increment();
  }, [api]);

  const decrement = useCallback(() => {
    "background only";
    api.decrement();
  }, [api]);

  const remove = useCallback(() => {
    "background only";
    api.remove();
  }, [api]);

  useState(() => quantityPickerParts.attachInstance(increment, instance));

  const valueText = getValueText(String(value), value);
  const accessibilityValue = getAccessibleText(valueText, value);

  return useMemo<UseQuantityPickerReturn>(
    () => ({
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
      removeAccessibilityLabel,
      decrementLoading,
      incrementLoading,
      decrementDisabled,
      incrementDisabled,
      getValueText,
      valueText,
      increment,
      decrement,
      remove,
      rootProps: {
        "accessibility-element": false,
      },
      valueDisplayProps: {
        "accessibility-element": true,
        "accessibility-label": accessibilityLabel,
        "accessibility-value": accessibilityValue,
        flatten: false,
      },
    }),
    [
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
      removeAccessibilityLabel,
      decrementLoading,
      incrementLoading,
      decrementDisabled,
      incrementDisabled,
      getValueText,
      valueText,
      increment,
      decrement,
      remove,
      accessibilityValue,
      accessibilityLabel,
    ],
  );
}
