import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useSyncExternalStore,
  type ForwardedRef,
  type ReactNode,
} from "@lynx-js/react";
import type { IntrinsicElements, NodesRef } from "@lynx-js/types";
import { usePressTap, type UsePressTapReturn } from "@seed-design/lynx-react-use-press-tap";

import { useSelectItemDependencies } from "./useSelectContext.js";

type ViewProps = IntrinsicElements["view"];
type TapHandler = NonNullable<ViewProps["bindtap"]>;

export interface UseSelectItemProps extends Pick<
  ViewProps,
  | "bindtap"
  | "main-thread:bindtap"
  | "main-thread:bindtouchstart"
  | "main-thread:bindtouchend"
  | "main-thread:bindtouchcancel"
  | "accessibility-element"
  | "accessibility-label"
  | "accessibility-traits"
  | "accessibility-value"
> {
  value: string;

  /** Label shown in the item row. The Trigger shows `textValue`. */
  label?: ReactNode;

  /**
   * String used for the Trigger display and the accessibility label. Defaults to `label` if it is a
   * string, otherwise `value`.
   */
  textValue?: string;

  /**
   * The item's icon. This hook only registers it and does not render it. In single selection, it
   * becomes `selectedItem.icon`.
   */
  icon?: ReactNode;

  /**
   * When `true`, or when Root is `disabled` or `readOnly`, tapping does not change the value or
   * call callbacks. @default false
   */
  disabled?: boolean;

  /** Blocks selection like `disabled`. @default false */
  readOnly?: boolean;

  /** Ref that also receives the item's native node. */
  ref?: ForwardedRef<unknown>;
}

export type SelectItemRootProps = Omit<UsePressTapReturn, "pressed"> &
  Pick<
    ViewProps,
    | "accessibility-element"
    | "accessibility-label"
    | "accessibility-role-description"
    | "accessibility-value"
    | "accessibility-traits"
  >;

export interface UseSelectItemReturn {
  value: string;
  label: ReactNode;
  textValue: string;
  icon: ReactNode;
  selected: boolean;
  disabled: boolean;
  pressed: boolean;
  /**
   * Pass to the `ref` of the item's native `<view>`. Registers the node used to scroll to the
   * selected item and forwards it to the `ref` prop.
   */
  rootRef: (node: NodesRef | null) => void;
  /** Tap, press, and accessibility props to spread onto the item's native `<view>`. */
  rootProps: SelectItemRootProps;
}

/**
 * @platform Lynx
 *
 * Registers the item with Root and connects tap, pressed state, and accessibility. Tapping an
 * enabled item changes the value, then runs the user `bindtap`. Single selection closes with the
 * `"itemSelect"` reason, and multiple selection keeps the list open. `accessibility-label` defaults
 * to `textValue`, and `accessibility-value` to `"selected"` or `"not selected"`.
 */
export function useSelectItem(props: UseSelectItemProps): UseSelectItemReturn {
  const {
    value,
    label,
    textValue: textValueProp,
    icon,
    disabled: disabledProp = false,
    readOnly = false,
    ref,
    bindtap,
    "main-thread:bindtap": mainThreadOnTap,
    "main-thread:bindtouchstart": mainThreadOnTouchStart,
    "main-thread:bindtouchend": mainThreadOnTouchEnd,
    "main-thread:bindtouchcancel": mainThreadOnTouchCancel,
    "accessibility-element": accessibilityElement = true,
    "accessibility-label": accessibilityLabel,
    "accessibility-traits": accessibilityTraits,
    "accessibility-value": accessibilityValue,
  } = props;

  const context = useSelectItemDependencies();
  const { valueStore, registerItem, unregisterItem, selectValue } = context;
  const nodeRef = useRef<NodesRef | null>(null);
  const disabled = context.disabled || context.readOnly || disabledProp || readOnly;

  const selected = useSyncExternalStore(valueStore.subscribe, () =>
    valueStore.getSnapshot().includes(value),
  );

  const textValue = textValueProp ?? (typeof label === "string" ? label : value);

  const handleTap = useCallback<TapHandler>(
    (event, instance) => {
      "background only";
      selectValue(value, event);
      bindtap?.(event, instance);
    },
    [bindtap, selectValue, value],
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

  const rootRef = useCallback(
    (node: NodesRef | null) => {
      nodeRef.current = node;

      if (typeof ref === "function") ref(node);
      else if (ref) ref.current = node;
    },
    [ref],
  );

  useEffect(() => {
    "background only";
    registerItem(value, { label, textValue, icon, nodeRef });
    return () => unregisterItem(value);
  }, [registerItem, unregisterItem, label, icon, textValue, value]);

  const resolvedLabel = accessibilityLabel ?? textValue;
  const resolvedValue = accessibilityValue ?? (selected ? "selected" : "not selected");
  const traits = accessibilityTraits ?? (disabled ? "disabled" : undefined);

  const rootProps = useMemo<SelectItemRootProps>(
    () => ({
      "accessibility-element": accessibilityElement,
      "accessibility-label": resolvedLabel,
      "accessibility-role-description": "option",
      "accessibility-value": resolvedValue,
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
      resolvedLabel,
      resolvedValue,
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
    () => ({ value, label, textValue, icon, selected, disabled, pressed, rootRef, rootProps }),
    [value, label, textValue, icon, selected, disabled, pressed, rootRef, rootProps],
  );
}
