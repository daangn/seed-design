import { ariaAttr, buttonProps, dataAttr, elementProps, inputProps } from "@seed-design/dom-utils";
import {
  assertQuantityPickerOptions,
  quantityPickerPrimitive,
  type QuantityPickerRootSlotState,
} from "@seed-design/headless-core";
import { createReactParts } from "@seed-design/react-create-parts";
import { useMemo, type ReactNode } from "react";

export type QuantityPickerLoading =
  | boolean
  | {
      decrement?: boolean;
      increment?: boolean;
    };

export type QuantityPickerGetValueText = (valueText: string, value: number | string) => ReactNode;

const defaultGetValueText: QuantityPickerGetValueText = (valueText) => valueText;

const stateAttrs = (state: QuantityPickerRootSlotState) =>
  elementProps({
    "data-disabled": dataAttr(state.disabled),
    "data-invalid": dataAttr(state.invalid),
    "data-loading": dataAttr(state.decrementLoading || state.incrementLoading),
    "data-max": dataAttr(state.isAtMax),
    "data-min": dataAttr(state.isAtMin),
    "data-readonly": dataAttr(state.readOnly),
  });

// Every part reads the root slot: the button slots lack the shared state attributes.
const quantityPickerParts = /*#__PURE__*/ (() =>
  createReactParts(quantityPickerPrimitive, {
    root: {
      attrs: (state) =>
        elementProps({
          ...stateAttrs(state),
          role: "group",
          "aria-disabled": ariaAttr(state.disabled),
        }),
    },
    decrementButton: {
      slot: "root",
      attrs: (state, { api }) =>
        buttonProps({
          ...stateAttrs(state),
          type: "button",
          // Keep readOnly buttons focusable: native `disabled` excludes readOnly while
          // `aria-disabled` includes it.
          disabled: state.disabled || (!state.isRemoveButton && state.isAtMin),
          "aria-busy": ariaAttr(state.decrementLoading),
          "aria-disabled": ariaAttr(state.decrementDisabled || state.decrementLoading),
          "data-disabled": dataAttr(state.decrementDisabled),
          "data-loading": dataAttr(state.decrementLoading),
          "data-remove": dataAttr(state.isRemoveButton),
          onClick(event) {
            if (event.defaultPrevented) return;
            api.decrement();
          },
        }),
    },
    incrementButton: {
      slot: "root",
      attrs: (state, { api }) =>
        buttonProps({
          ...stateAttrs(state),
          type: "button",
          disabled: state.disabled || state.isAtMax,
          "aria-busy": ariaAttr(state.incrementLoading),
          "aria-disabled": ariaAttr(state.incrementDisabled || state.incrementLoading),
          "data-disabled": dataAttr(state.incrementDisabled),
          "data-loading": dataAttr(state.incrementLoading),
          onClick(event) {
            if (event.defaultPrevented) return;
            api.increment();
          },
        }),
    },
    decrementIcon: {
      slot: "root",
      attrs: (state) => ({ "data-disabled": dataAttr(state.decrementDisabled) }),
    },
    incrementIcon: {
      slot: "root",
      attrs: (state) => ({ "data-disabled": dataAttr(state.incrementDisabled) }),
    },
    valueDisplay: {
      slot: "root",
      attrs: (state) =>
        elementProps({ ...stateAttrs(state), "aria-atomic": "true", "aria-live": "polite" }),
    },
    hiddenInput: {
      slot: "root",
      attrs: (state) =>
        inputProps({
          ...stateAttrs(state),
          type: "hidden",
          value: String(state.value),
          disabled: state.disabled,
          readOnly: state.readOnly,
        }),
    },
  }))();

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
    invalid,
    readOnly,
    loading,
    removable,
    onRemove,
  };

  assertQuantityPickerOptions(options);
  const root = quantityPickerParts.useRoot(options);
  const { api } = root;
  const rootPart = quantityPickerParts.getPart("root", root);

  const {
    value,
    isAtMin,
    isAtMax,
    isRemoveButton,
    decrementDisabled,
    incrementDisabled,
    decrementLoading,
    incrementLoading,
  } = rootPart.state;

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

  const decrementButtonProps = quantityPickerParts.getPart("decrementButton", root)
    .props as ReturnType<typeof buttonProps>;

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
    stateProps: stateAttrs(rootPart.state),
    getValueText,

    rootProps: elementProps({ ...rootPart.props, dir }),
    decrementButtonProps: buttonProps({
      ...decrementButtonProps,
      "aria-label": isRemoveButton ? removeAriaLabel : undefined,
    }),
    incrementButtonProps: quantityPickerParts.getPart("incrementButton", root).props as ReturnType<
      typeof buttonProps
    >,
    decrementIconProps: quantityPickerParts.getPart("decrementIcon", root).props as {
      "data-disabled": "" | undefined;
    },
    incrementIconProps: quantityPickerParts.getPart("incrementIcon", root).props as {
      "data-disabled": "" | undefined;
    },
    valueDisplayProps: elementProps({
      ...quantityPickerParts.getPart("valueDisplay", root).props,
      children: getValueText(String(value), value),
    }),
    hiddenInputProps: quantityPickerParts.getPart("hiddenInput", root).props as ReturnType<
      typeof inputProps
    >,
  };
}
