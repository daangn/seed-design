import { useCallback, useEffect, useMemo, type ForwardedRef } from "@lynx-js/react";
import type { IntrinsicElements, NodesRef } from "@lynx-js/types";
import { usePressTap, type UsePressTapReturn } from "@seed-design/lynx-react-use-press-tap";

import { useSelectContext } from "./useSelectContext.js";

type ViewProps = IntrinsicElements["view"];
type TapHandler = NonNullable<ViewProps["bindtap"]>;

export interface UseSelectTriggerProps extends Pick<
  ViewProps,
  | "bindtap"
  | "main-thread:bindtap"
  | "main-thread:bindtouchstart"
  | "main-thread:bindtouchend"
  | "main-thread:bindtouchcancel"
  | "accessibility-element"
  | "accessibility-label"
  | "accessibility-traits"
> {
  /** Ref that also receives the Trigger's native node. */
  ref?: ForwardedRef<unknown>;
}

export type SelectTriggerRootProps = Omit<UsePressTapReturn, "pressed"> &
  Pick<
    ViewProps,
    | "accessibility-element"
    | "accessibility-label"
    | "accessibility-role-description"
    | "accessibility-value"
    | "accessibility-traits"
  >;

export interface UseSelectTriggerReturn {
  /** `true` when Root is `disabled` or `readOnly`. */
  disabled: boolean;
  pressed: boolean;
  /**
   * Pass to the `ref` of the Trigger's native `<view>`. Stores the reference node for positioning
   * and forwards it to the `ref` prop.
   */
  rootRef: (node: NodesRef | null) => void;
  /** Tap, press, and accessibility props to spread onto the Trigger's native `<view>`. */
  rootProps: SelectTriggerRootProps;
}

/**
 * @platform Lynx
 *
 * Connects the Trigger's tap, pressed state, accessibility, and ref. Tapping changes the open state
 * with the `"trigger"` reason, then runs the user `bindtap`. Announces the open state as
 * `"expanded"` or `"collapsed"` in `accessibility-value`, and defaults to
 * `accessibility-traits="button"`. Does not open when Root is `disabled` or `readOnly`.
 */
export function useSelectTrigger(props: UseSelectTriggerProps = {}): UseSelectTriggerReturn {
  const {
    ref,
    bindtap,
    "main-thread:bindtap": mainThreadOnTap,
    "main-thread:bindtouchstart": mainThreadOnTouchStart,
    "main-thread:bindtouchend": mainThreadOnTouchEnd,
    "main-thread:bindtouchcancel": mainThreadOnTouchCancel,
    "accessibility-element": accessibilityElement = true,
    "accessibility-label": accessibilityLabel,
    "accessibility-traits": accessibilityTraits,
  } = props;

  const {
    open,
    disabled: rootDisabled,
    readOnly,
    setOpen,
    triggerRef,
    setTriggerHandlers,
  } = useSelectContext();

  const disabled = rootDisabled || readOnly;

  const handleTap = useCallback<TapHandler>(
    (event, instance) => {
      "background only";
      setOpen(!open, { reason: "trigger", event });
      bindtap?.(event, instance);
    },
    [bindtap, open, setOpen],
  );

  const { pressed, ...pressHandlers } = usePressTap({
    disabled,
    onTap: handleTap,
    mainThreadOnTap,
    mainThreadOnTouchStart,
    mainThreadOnTouchEnd,
    mainThreadOnTouchCancel,
  });

  const {
    bindtap: pressBindtap,
    bindtouchstart,
    bindtouchend,
    bindtouchcancel,
    "main-thread:bindtap": mainThreadBindtap,
    "main-thread:bindtouchstart": mainThreadBindtouchstart,
    "main-thread:bindtouchend": mainThreadBindtouchend,
    "main-thread:bindtouchcancel": mainThreadBindtouchcancel,
  } = pressHandlers;

  useEffect(() => {
    "background only";

    setTriggerHandlers(
      mainThreadBindtap
        ? { bindtap: pressBindtap, "main-thread:bindtap": mainThreadBindtap }
        : { bindtap: pressBindtap },
    );

    return () => setTriggerHandlers({});
  }, [setTriggerHandlers, mainThreadBindtap, pressBindtap]);

  const rootRef = useCallback(
    (node: NodesRef | null) => {
      triggerRef.current = node;

      if (typeof ref === "function") ref(node);
      else if (ref) ref.current = node;
    },
    [triggerRef, ref],
  );

  const traits = accessibilityTraits ?? (disabled ? "disabled" : "button");

  const rootProps = useMemo<SelectTriggerRootProps>(
    () => ({
      "accessibility-element": accessibilityElement,
      "accessibility-label": accessibilityLabel,
      "accessibility-role-description": "button",
      "accessibility-value": open ? "expanded" : "collapsed",
      "accessibility-traits": traits,
      bindtap: pressBindtap,
      bindtouchstart,
      bindtouchend,
      bindtouchcancel,
      ...(mainThreadBindtap ? { "main-thread:bindtap": mainThreadBindtap } : {}),
      ...(mainThreadBindtouchstart
        ? { "main-thread:bindtouchstart": mainThreadBindtouchstart }
        : {}),
      ...(mainThreadBindtouchend ? { "main-thread:bindtouchend": mainThreadBindtouchend } : {}),
      ...(mainThreadBindtouchcancel
        ? { "main-thread:bindtouchcancel": mainThreadBindtouchcancel }
        : {}),
    }),
    [
      accessibilityElement,
      accessibilityLabel,
      open,
      traits,
      pressBindtap,
      bindtouchstart,
      bindtouchend,
      bindtouchcancel,
      mainThreadBindtap,
      mainThreadBindtouchstart,
      mainThreadBindtouchend,
      mainThreadBindtouchcancel,
    ],
  );

  return useMemo(
    () => ({ disabled, pressed, rootRef, rootProps }),
    [disabled, pressed, rootRef, rootProps],
  );
}
