import * as React from "@lynx-js/react";
import type { IntrinsicElements } from "@lynx-js/types";
import { useSwitch, type UseSwitchProps } from "./useSwitch.js";
import { SwitchProvider, useSwitchContext } from "./useSwitchContext.js";

type ViewProps = IntrinsicElements["view"];

export interface SwitchRootProps extends UseSwitchProps, Omit<ViewProps, keyof UseSwitchProps> {}

/**
 * Unstyled native `<view>` that wires Switch checked state, press feedback, and accessibility.
 * Root owns press and disabled state; descendants read `checked`, `disabled`, and `pressed` via `useSwitchContext`.
 */
export const SwitchRoot = React.forwardRef<unknown, SwitchRootProps>((props, ref) => {
  const {
    children,
    checked,
    defaultChecked,
    onCheckedChange,
    disabled,
    bindtap,
    bindtouchstart,
    bindtouchend,
    bindtouchcancel,
    "main-thread:bindtap": mainThreadBindtap,
    "main-thread:bindtouchstart": mainThreadBindtouchstart,
    "main-thread:bindtouchend": mainThreadBindtouchend,
    "main-thread:bindtouchcancel": mainThreadBindtouchcancel,
    ...nativeProps
  } = props;

  const api = useSwitch({
    checked,
    defaultChecked,
    onCheckedChange,
    disabled,
    bindtap,
    "main-thread:bindtap": mainThreadBindtap,
    "main-thread:bindtouchstart": mainThreadBindtouchstart,
    "main-thread:bindtouchend": mainThreadBindtouchend,
    "main-thread:bindtouchcancel": mainThreadBindtouchcancel,
  });

  const {
    bindtouchstart: pressStart,
    bindtouchend: pressEnd,
    bindtouchcancel: pressCancel,
    ...rootProps
  } = api.rootProps;

  return (
    <SwitchProvider value={api}>
      <view
        {...(ref ? { ref: ref as ViewProps["ref"] } : {})}
        {...rootProps}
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
    </SwitchProvider>
  );
});

SwitchRoot.displayName = "SwitchRoot";

export interface SwitchControlProps extends ViewProps {}

/**
 * Unstyled native `<view>` displaying the checked state. Root owns press and accessibility element props.
 */
export const SwitchControl = React.forwardRef<unknown, SwitchControlProps>((props, ref) => {
  const { children, ...nativeProps } = props;
  useSwitchContext();

  return (
    <view {...(ref ? { ref: ref as ViewProps["ref"] } : {})} {...nativeProps}>
      {children}
    </view>
  );
});

SwitchControl.displayName = "SwitchControl";

export interface SwitchThumbProps extends ViewProps {}

/**
 * Unstyled native `<view>` for the switch thumb. Can be rendered anywhere inside Root, even outside Control.
 */
export const SwitchThumb = React.forwardRef<unknown, SwitchThumbProps>((props, ref) => {
  const { children, ...nativeProps } = props;
  useSwitchContext();

  return (
    <view {...(ref ? { ref: ref as ViewProps["ref"] } : {})} {...nativeProps}>
      {children}
    </view>
  );
});

SwitchThumb.displayName = "SwitchThumb";
