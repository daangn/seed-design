import * as React from "@lynx-js/react";
import type { IntrinsicElements } from "@lynx-js/types";
import { useCheckbox, type UseCheckboxProps } from "./useCheckbox.js";
import { CheckboxProvider, useCheckboxContext } from "./useCheckboxContext.js";

type ViewProps = IntrinsicElements["view"];

export interface CheckboxRootProps
  extends UseCheckboxProps, Omit<ViewProps, keyof UseCheckboxProps> {}

/**
 * Unstyled native `<view>` that connects Checkbox checked state, press, and accessibility.
 * Only Root owns press and disabled state; descendants read `checked`, `indeterminate`,
 * `disabled`, and `pressed` via `useCheckboxContext`.
 */
export const CheckboxRoot = React.forwardRef<unknown, CheckboxRootProps>((props, ref) => {
  const {
    children,
    checked,
    defaultChecked,
    onCheckedChange,
    indeterminate,
    disabled = false,
    "accessibility-element": accessibilityElement,
    "accessibility-role-description": accessibilityRoleDescription,
    "accessibility-traits": accessibilityTraits,
    "accessibility-value": accessibilityValue,
    bindtap,
    "main-thread:bindtap": mainThreadBindtap,
    bindtouchstart,
    bindtouchend,
    bindtouchcancel,
    "main-thread:bindtouchstart": mainThreadBindtouchstart,
    "main-thread:bindtouchend": mainThreadBindtouchend,
    "main-thread:bindtouchcancel": mainThreadBindtouchcancel,
    ...nativeProps
  } = props;

  const api = useCheckbox({
    checked,
    defaultChecked,
    onCheckedChange,
    indeterminate,
    disabled,
    "accessibility-element": accessibilityElement,
    "accessibility-role-description": accessibilityRoleDescription,
    "accessibility-traits": accessibilityTraits,
    "accessibility-value": accessibilityValue,
    bindtap,
    "main-thread:bindtap": mainThreadBindtap,
    "main-thread:bindtouchstart": mainThreadBindtouchstart,
    "main-thread:bindtouchend": mainThreadBindtouchend,
    "main-thread:bindtouchcancel": mainThreadBindtouchcancel,
  });

  const {
    bindtap: handleTap,
    bindtouchstart: pressStart,
    bindtouchend: pressEnd,
    bindtouchcancel: pressCancel,
    ...rootProps
  } = api.rootProps;

  return (
    <CheckboxProvider value={api}>
      <view
        {...(ref ? { ref: ref as ViewProps["ref"] } : {})}
        {...rootProps}
        {...nativeProps}
        bindtap={api.disabled ? undefined : handleTap}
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
    </CheckboxProvider>
  );
});

CheckboxRoot.displayName = "CheckboxRoot";

export interface CheckboxControlProps extends ViewProps {}

/**
 * Unstyled native `<view>` displaying the checked state. Root owns press and accessibility.
 */
export const CheckboxControl = React.forwardRef<unknown, CheckboxControlProps>((props, ref) => {
  const { children, ...nativeProps } = props;
  useCheckboxContext();

  return (
    <view {...(ref ? { ref: ref as ViewProps["ref"] } : {})} {...nativeProps}>
      {children}
    </view>
  );
});

CheckboxControl.displayName = "CheckboxControl";
