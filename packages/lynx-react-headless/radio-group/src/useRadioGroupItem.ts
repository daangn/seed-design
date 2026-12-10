import { useMemo, useSyncExternalStore } from "@lynx-js/react";
import type { IntrinsicElements } from "@lynx-js/types";
import { usePressTap, type UsePressTapReturn } from "@seed-design/lynx-react-use-press-tap";
import { radioGroupParts } from "./radioGroupParts.js";
import { useRadioGroupItemDependencies } from "./useRadioGroupContext.js";

type ViewProps = IntrinsicElements["view"];
type TapEvent = Parameters<NonNullable<ViewProps["bindtap"]>>[0];

type ItemAccessibilityProps = Pick<
  ViewProps,
  | "accessibility-element"
  | "accessibility-role-description"
  | "accessibility-traits"
  | "accessibility-value"
>;

const subscribeNothing = () => () => {};

export interface UseRadioGroupItemProps
  extends
    ItemAccessibilityProps,
    Pick<
      ViewProps,
      "main-thread:bindtouchstart" | "main-thread:bindtouchend" | "main-thread:bindtouchcancel"
    > {
  value: string;

  /**
   * When `true`, blocks press, user tap handlers, and selection changes for this item. A disabled
   * root blocks them as well.
   * @default false
   */
  disabled?: boolean;

  /** User tap handler. Runs before the selection changes unless disabled. */
  bindtap?: ViewProps["bindtap"];

  /** Included in `itemProps` only when not disabled. */
  "main-thread:bindtap"?: ViewProps["main-thread:bindtap"];
}

export type RadioGroupItemNativeProps = Required<
  Pick<
    ViewProps,
    "accessibility-element" | "accessibility-role-description" | "accessibility-value"
  >
> &
  Required<Pick<ViewProps, "flatten">> &
  Pick<ViewProps, "accessibility-traits"> &
  Omit<UsePressTapReturn, "pressed">;

export interface UseRadioGroupItemReturn {
  value: string;
  checked: boolean;
  /** `true` when the root or the item is disabled. */
  disabled: boolean;
  /** `true` while pressed. Always `false` when `disabled`. */
  pressed: boolean;
  /**
   * Spread onto the item native view. Default accessibility props do not override user-supplied
   * values. `accessibility-traits` defaults to `"disabled"` when disabled, and `accessibility-value`
   * defaults to `"selected"` or `"not selected"`.
   */
  itemProps: RadioGroupItemNativeProps;
}

/**
 * @platform Lynx
 *
 * Headless hook providing item selection, disabled, press, and default accessibility props inside
 * `RadioGroupRoot`. Pressing an already selected item does not deselect it.
 *
 * Unlike `getItemProps` in web `@seed-design/react-radio-group`, this is a hook because it holds
 * press state.
 */
export function useRadioGroupItem(props: UseRadioGroupItemProps): UseRadioGroupItemReturn {
  const {
    value,
    disabled: itemDisabled = false,
    bindtap,
    "main-thread:bindtap": mainThreadOnTap,
    "main-thread:bindtouchstart": mainThreadOnTouchStart,
    "main-thread:bindtouchend": mainThreadOnTouchEnd,
    "main-thread:bindtouchcancel": mainThreadOnTouchCancel,
    "accessibility-element": accessibilityElement = true,
    "accessibility-role-description": accessibilityRoleDescription = "radio",
    "accessibility-traits": accessibilityTraits,
    "accessibility-value": accessibilityValue,
  } = props;

  const { valueStore, disabled: rootDisabled, instance, select } = useRadioGroupItemDependencies();
  const disabled = rootDisabled || itemDisabled;
  const slot = radioGroupParts.useSlotState("item", instance, value);

  const storeChecked = useSyncExternalStore(
    instance ? subscribeNothing : valueStore.subscribe,
    () => valueStore.getSnapshot() === value,
  );

  const checked = slot ? slot.checked : storeChecked;

  const { pressed, ...pressHandlers } = usePressTap({
    disabled,
    onTap: (event: TapEvent) => {
      "background only";
      bindtap?.(event);
      select(value);
    },
    mainThreadOnTap,
    mainThreadOnTouchStart,
    mainThreadOnTouchEnd,
    mainThreadOnTouchCancel,
  });

  const {
    bindtap: handleTap,
    bindtouchstart,
    bindtouchend,
    bindtouchcancel,
    "main-thread:bindtap": mainThreadBindtap,
    "main-thread:bindtouchstart": mainThreadBindtouchstart,
    "main-thread:bindtouchend": mainThreadBindtouchend,
    "main-thread:bindtouchcancel": mainThreadBindtouchcancel,
  } = pressHandlers;

  const resolvedAccessibilityTraits = accessibilityTraits ?? (disabled ? "disabled" : undefined);
  const resolvedAccessibilityValue = accessibilityValue ?? (checked ? "selected" : "not selected");

  return useMemo<UseRadioGroupItemReturn>(
    () => ({
      value,
      checked,
      disabled,
      pressed,
      itemProps: {
        flatten: false,
        bindtap: handleTap,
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
        "accessibility-element": accessibilityElement,
        "accessibility-role-description": accessibilityRoleDescription,
        "accessibility-traits": resolvedAccessibilityTraits,
        "accessibility-value": resolvedAccessibilityValue,
      },
    }),
    [
      value,
      checked,
      disabled,
      pressed,
      handleTap,
      bindtouchstart,
      bindtouchend,
      bindtouchcancel,
      mainThreadBindtap,
      mainThreadBindtouchstart,
      mainThreadBindtouchend,
      mainThreadBindtouchcancel,
      accessibilityElement,
      accessibilityRoleDescription,
      resolvedAccessibilityTraits,
      resolvedAccessibilityValue,
    ],
  );
}
