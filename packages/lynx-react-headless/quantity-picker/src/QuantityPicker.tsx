import * as React from "@lynx-js/react";
import type { IntrinsicElements } from "@lynx-js/types";
import { useQuantityPicker, type UseQuantityPickerProps } from "./useQuantityPicker.js";
import {
  useQuantityPickerDecrementButton,
  useQuantityPickerIncrementButton,
  type UseQuantityPickerButtonProps,
  type UseQuantityPickerButtonReturn,
} from "./useQuantityPickerButton.js";
import { QuantityPickerProvider, useQuantityPickerContext } from "./useQuantityPickerContext.js";

type ViewProps = IntrinsicElements["view"];
type TouchHandler = NonNullable<ViewProps["bindtouchstart"]>;

type QuantityPickerHookPropName =
  | "value"
  | "defaultValue"
  | "onValueChange"
  | "min"
  | "max"
  | "step"
  | "disabled"
  | "invalid"
  | "readOnly"
  | "loading"
  | "onRemove"
  | "getValueText"
  | "dir"
  | "removable"
  | "removeAccessibilityLabel";

function flattenChildren(children: React.ReactNode): React.ReactNode[] {
  if (children == null || typeof children === "boolean") return [];
  if (Array.isArray(children)) return children.flatMap(flattenChildren);

  if (
    React.isValidElement<{ children?: React.ReactNode }>(children) &&
    children.type === React.Fragment
  ) {
    return flattenChildren(children.props.children);
  }

  return [children];
}

export type QuantityPickerRootProps = UseQuantityPickerProps &
  Omit<ViewProps, QuantityPickerHookPropName | "children"> & {
    children?: React.ReactNode;
  };

/**
 * Unstyled native `<view>` sharing the quantity state. Root is not an accessibility element by default; the buttons and ValueDisplay are exposed independently.
 * With `dir="rtl"`, reverses the children after flattening Fragments. Descendants read the state via `useQuantityPickerContext`.
 */
export const QuantityPickerRoot = React.forwardRef<unknown, QuantityPickerRootProps>(
  (props, ref) => {
    const {
      children,
      value,
      defaultValue,
      onValueChange,
      min,
      max,
      step,
      disabled,
      invalid,
      readOnly,
      loading,
      onRemove,
      getValueText,
      dir,
      removable,
      removeAccessibilityLabel,
      // ValueDisplay exposes the Root name with the current quantity. Setting it on Root too would announce the name twice.
      "accessibility-label": _accessibilityLabel,
      ...nativeProps
    } = props;

    const api = useQuantityPicker(props);
    const orderedChildren = api.dir === "rtl" ? flattenChildren(children).reverse() : children;

    return (
      <QuantityPickerProvider value={api}>
        <view
          {...(ref ? { ref: ref as ViewProps["ref"] } : {})}
          {...api.rootProps}
          {...nativeProps}
        >
          {orderedChildren}
        </view>
      </QuantityPickerProvider>
    );
  },
);

QuantityPickerRoot.displayName = "QuantityPickerRoot";

interface QuantityPickerButtonProps
  extends UseQuantityPickerButtonProps, Omit<ViewProps, keyof UseQuantityPickerButtonProps> {}

function useQuantityPickerButtonView(
  props: QuantityPickerButtonProps,
  ref: React.ForwardedRef<unknown>,
  useButton: (props: UseQuantityPickerButtonProps) => UseQuantityPickerButtonReturn,
) {
  const {
    children,
    bindtap,
    bindtouchstart,
    bindtouchend,
    bindtouchcancel,
    "main-thread:bindtap": mainThreadBindtap,
    "main-thread:bindtouchstart": mainThreadBindtouchstart,
    "main-thread:bindtouchmove": mainThreadBindtouchmove,
    "main-thread:bindtouchend": mainThreadBindtouchend,
    "main-thread:bindtouchcancel": mainThreadBindtouchcancel,
    "accessibility-element": accessibilityElement,
    "accessibility-label": accessibilityLabel,
    "accessibility-role-description": accessibilityRoleDescription,
    "accessibility-traits": accessibilityTraits,
    ...nativeProps
  } = props;

  const { buttonProps } = useButton({
    bindtap,
    "main-thread:bindtap": mainThreadBindtap,
    "main-thread:bindtouchstart": mainThreadBindtouchstart,
    "main-thread:bindtouchmove": mainThreadBindtouchmove,
    "main-thread:bindtouchend": mainThreadBindtouchend,
    "main-thread:bindtouchcancel": mainThreadBindtouchcancel,
    "accessibility-element": accessibilityElement,
    "accessibility-label": accessibilityLabel,
    "accessibility-role-description": accessibilityRoleDescription,
    "accessibility-traits": accessibilityTraits,
  });

  const {
    bindtouchstart: pressStart,
    bindtouchend: pressEnd,
    bindtouchcancel: pressCancel,
  } = buttonProps;

  return (
    <view
      {...(ref ? { ref: ref as ViewProps["ref"] } : {})}
      {...buttonProps}
      {...nativeProps}
      bindtouchstart={(event: Parameters<TouchHandler>[0]) => {
        bindtouchstart?.(event);
        pressStart(event);
      }}
      bindtouchend={(event: Parameters<TouchHandler>[0]) => {
        bindtouchend?.(event);
        pressEnd(event);
      }}
      bindtouchcancel={(event: Parameters<TouchHandler>[0]) => {
        bindtouchcancel?.(event);
        pressCancel(event);
      }}
    >
      {children}
    </view>
  );
}

export interface QuantityPickerDecrementButtonProps extends QuantityPickerButtonProps {}

/**
 * Unstyled native `<view>` wiring tap, pressed state, and accessibility for the Decrement (Remove) action.
 * Consumers choose the icon and loading indicator from `isRemoveButton` and `decrementLoading` of `useQuantityPickerContext`.
 */
export const QuantityPickerDecrementButton = React.forwardRef<
  unknown,
  QuantityPickerDecrementButtonProps
>((props, ref) => useQuantityPickerButtonView(props, ref, useQuantityPickerDecrementButton));

QuantityPickerDecrementButton.displayName = "QuantityPickerDecrementButton";

export interface QuantityPickerIncrementButtonProps extends QuantityPickerButtonProps {}

/**
 * Unstyled native `<view>` wiring tap, pressed state, and accessibility for the Increment action.
 */
export const QuantityPickerIncrementButton = React.forwardRef<
  unknown,
  QuantityPickerIncrementButtonProps
>((props, ref) => useQuantityPickerButtonView(props, ref, useQuantityPickerIncrementButton));

QuantityPickerIncrementButton.displayName = "QuantityPickerIncrementButton";

export interface QuantityPickerValueDisplayProps extends ViewProps {}

/**
 * Native `<view>` exposing the display text (`valueText`) and Root's accessible name and current quantity as an independent accessibility element.
 * The default `<text>` is hidden from the accessibility tree to avoid duplicate announcements. `children` render instead of the default `<text>`.
 */
export const QuantityPickerValueDisplay = React.forwardRef<
  unknown,
  QuantityPickerValueDisplayProps
>((props, ref) => {
  const { children, ...nativeProps } = props;
  const { valueText, valueDisplayProps } = useQuantityPickerContext();

  return (
    <view
      {...(ref ? { ref: ref as ViewProps["ref"] } : {})}
      {...valueDisplayProps}
      {...nativeProps}
    >
      {children ?? (
        <text accessibility-element={false} accessibility-elements-hidden={true}>
          {valueText}
        </text>
      )}
    </view>
  );
});

QuantityPickerValueDisplay.displayName = "QuantityPickerValueDisplay";
