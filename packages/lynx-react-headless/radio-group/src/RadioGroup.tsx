import * as React from "@lynx-js/react";
import type { IntrinsicElements } from "@lynx-js/types";
import { useRadioGroupRoot } from "./radioGroupParts.js";
import type { UseRadioGroupProps } from "./useRadioGroup.js";
import { RadioGroupProvider, useRadioGroupItemDependencies } from "./useRadioGroupContext.js";
import { useRadioGroupItem, type UseRadioGroupItemProps } from "./useRadioGroupItem.js";
import { RadioGroupItemProvider, useRadioGroupItemContext } from "./useRadioGroupItemContext.js";

type ViewProps = IntrinsicElements["view"];
type TextProps = IntrinsicElements["text"];

export interface RadioGroupRootProps
  extends UseRadioGroupProps, Omit<ViewProps, keyof UseRadioGroupProps> {}

/**
 * Unstyled native `<view>` that provides the RadioGroup selected value, disabled and invalid state,
 * and accessibility to its descendants. Descendants read `value`, `disabled`, and `invalid` with
 * `useRadioGroupContext`.
 */
export const RadioGroupRoot = React.forwardRef<unknown, RadioGroupRootProps>((props, ref) => {
  const {
    children,
    value,
    defaultValue,
    onValueChange,
    disabled,
    invalid,
    "accessibility-element": accessibilityElement,
    "accessibility-role-description": accessibilityRoleDescription,
    "accessibility-traits": accessibilityTraits,
    ...nativeProps
  } = props;

  const api = useRadioGroupRoot(
    {
      value,
      defaultValue,
      onValueChange,
      disabled,
      invalid,
      "accessibility-element": accessibilityElement,
      "accessibility-role-description": accessibilityRoleDescription,
      "accessibility-traits": accessibilityTraits,
    },
    false,
  );

  return (
    <RadioGroupProvider value={api}>
      <view {...(ref ? { ref: ref as ViewProps["ref"] } : {})} {...api.rootProps} {...nativeProps}>
        {children}
      </view>
    </RadioGroupProvider>
  );
});

RadioGroupRoot.displayName = "RadioGroupRoot";

export interface RadioGroupLabelProps extends TextProps {}

/**
 * Unstyled native `<text>` for the group name. Render only inside `RadioGroupRoot`.
 * Lynx has no id based label wiring, so set `accessibility-label` on the root separately.
 */
export const RadioGroupLabel = React.forwardRef<unknown, RadioGroupLabelProps>((props, ref) => {
  const { children, ...nativeProps } = props;
  useRadioGroupItemDependencies();

  return (
    <text {...(ref ? { ref: ref as TextProps["ref"] } : {})} {...nativeProps}>
      {children}
    </text>
  );
});

RadioGroupLabel.displayName = "RadioGroupLabel";

export interface RadioGroupDescriptionProps extends TextProps {}

/**
 * Unstyled native `<text>` for a supporting description. Render only inside `RadioGroupRoot`.
 */
export const RadioGroupDescription = React.forwardRef<unknown, RadioGroupDescriptionProps>(
  (props, ref) => {
    const { children, ...nativeProps } = props;
    useRadioGroupItemDependencies();

    return (
      <text {...(ref ? { ref: ref as TextProps["ref"] } : {})} {...nativeProps}>
        {children}
      </text>
    );
  },
);

RadioGroupDescription.displayName = "RadioGroupDescription";

export interface RadioGroupErrorMessageProps extends TextProps {}

/**
 * Unstyled native `<text>` for an error message. Render only inside `RadioGroupRoot`.
 * The consumer decides whether to show it, for example from `invalid`.
 */
export const RadioGroupErrorMessage = React.forwardRef<unknown, RadioGroupErrorMessageProps>(
  (props, ref) => {
    const { children, ...nativeProps } = props;
    useRadioGroupItemDependencies();

    return (
      <text {...(ref ? { ref: ref as TextProps["ref"] } : {})} {...nativeProps}>
        {children}
      </text>
    );
  },
);

RadioGroupErrorMessage.displayName = "RadioGroupErrorMessage";

export interface RadioGroupItemProps
  extends UseRadioGroupItemProps, Omit<ViewProps, keyof UseRadioGroupItemProps> {}

/**
 * Unstyled native `<view>` that wires item selection, press, and accessibility. Descendants read
 * `checked`, `disabled`, and `pressed` with `useRadioGroupItemContext`.
 */
export const RadioGroupItem = React.forwardRef<unknown, RadioGroupItemProps>((props, ref) => {
  const {
    children,
    value,
    disabled,
    bindtap,
    bindtouchstart,
    bindtouchend,
    bindtouchcancel,
    "main-thread:bindtap": mainThreadBindtap,
    "main-thread:bindtouchstart": mainThreadBindtouchstart,
    "main-thread:bindtouchmove": mainThreadBindtouchmove,
    "main-thread:bindtouchend": mainThreadBindtouchend,
    "main-thread:bindtouchcancel": mainThreadBindtouchcancel,
    mainThreadOnPressedChange,
    "accessibility-element": accessibilityElement,
    "accessibility-role-description": accessibilityRoleDescription,
    "accessibility-traits": accessibilityTraits,
    "accessibility-value": accessibilityValue,
    ...nativeProps
  } = props;

  const api = useRadioGroupItem({
    value,
    disabled,
    bindtap,
    "main-thread:bindtap": mainThreadBindtap,
    "main-thread:bindtouchstart": mainThreadBindtouchstart,
    "main-thread:bindtouchmove": mainThreadBindtouchmove,
    "main-thread:bindtouchend": mainThreadBindtouchend,
    "main-thread:bindtouchcancel": mainThreadBindtouchcancel,
    mainThreadOnPressedChange,
    "accessibility-element": accessibilityElement,
    "accessibility-role-description": accessibilityRoleDescription,
    "accessibility-traits": accessibilityTraits,
    "accessibility-value": accessibilityValue,
  });

  const {
    bindtouchstart: pressStart,
    bindtouchend: pressEnd,
    bindtouchcancel: pressCancel,
    ...itemProps
  } = api.itemProps;

  return (
    <RadioGroupItemProvider value={api}>
      <view
        {...(ref ? { ref: ref as ViewProps["ref"] } : {})}
        {...itemProps}
        {...nativeProps}
        bindtouchstart={(event) => {
          bindtouchstart?.(event);
          pressStart(event);
        }}
        bindtouchend={(event) => {
          bindtouchend?.(event);
          pressEnd(event);
        }}
        bindtouchcancel={(event) => {
          bindtouchcancel?.(event);
          pressCancel(event);
        }}
      >
        {children}
      </view>
    </RadioGroupItemProvider>
  );
});

RadioGroupItem.displayName = "RadioGroupItem";

export interface RadioGroupItemControlProps extends ViewProps {}

/**
 * Unstyled native `<view>` that shows the selected state. Render only inside `RadioGroupItem`.
 * The item owns press handling and the accessibility element.
 */
export const RadioGroupItemControl = React.forwardRef<unknown, RadioGroupItemControlProps>(
  (props, ref) => {
    const { children, ...nativeProps } = props;
    useRadioGroupItemContext();

    return (
      <view {...(ref ? { ref: ref as ViewProps["ref"] } : {})} {...nativeProps}>
        {children}
      </view>
    );
  },
);

RadioGroupItemControl.displayName = "RadioGroupItemControl";
