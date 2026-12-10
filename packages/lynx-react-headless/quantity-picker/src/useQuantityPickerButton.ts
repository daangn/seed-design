import { useMemo } from "@lynx-js/react";
import type { IntrinsicElements } from "@lynx-js/types";
import type { UsePressTapReturn } from "@seed-design/lynx-react-use-press-tap";
import { quantityPickerParts } from "./quantityPickerParts.js";
import { useQuantityPickerContext } from "./useQuantityPickerContext.js";

type ViewProps = IntrinsicElements["view"];

type ButtonAccessibilityProps = Pick<
  ViewProps,
  | "accessibility-element"
  | "accessibility-label"
  | "accessibility-role-description"
  | "accessibility-traits"
  | "flatten"
>;

type MainThreadTouchProps = Pick<
  ViewProps,
  | "main-thread:bindtouchstart"
  | "main-thread:bindtouchmove"
  | "main-thread:bindtouchend"
  | "main-thread:bindtouchcancel"
>;

export interface UseQuantityPickerButtonProps
  extends ButtonAccessibilityProps, MainThreadTouchProps {
  /** User tap handler. Runs after the quantity change or Remove, only when the action is not blocked. */
  bindtap?: ViewProps["bindtap"];
  /** Included in `buttonProps` only when the action is not blocked. */
  "main-thread:bindtap"?: ViewProps["main-thread:bindtap"];
}

export interface UseQuantityPickerButtonReturn {
  /** `true` when `disabled`, `readOnly`, or a bound blocks the action. */
  disabled: boolean;
  /** `true` while this action is loading. */
  loading: boolean;
  /** `true` only when both `disabled` and `loading` are `false`. */
  interactive: boolean;
  /** `true` while pressed. Always `false` when not `interactive`. */
  pressed: boolean;
  /**
   * Spread onto the button native view. Pass consumer `main-thread:bindtouch*` handlers to this hook, not the view,
   * so they are composed with the pressed state handlers.
   */
  buttonProps: Required<
    Pick<
      ButtonAccessibilityProps,
      | "accessibility-element"
      | "accessibility-role-description"
      | "accessibility-traits"
      | "flatten"
    >
  > &
    Pick<ButtonAccessibilityProps, "accessibility-label"> &
    MainThreadTouchProps & {
      bindtap: UsePressTapReturn["bindtap"];
      bindtouchstart: UsePressTapReturn["bindtouchstart"];
      bindtouchend: UsePressTapReturn["bindtouchend"];
      bindtouchcancel: UsePressTapReturn["bindtouchcancel"];
      "main-thread:bindtap"?: UsePressTapReturn["main-thread:bindtap"];
    };
}

export interface UseQuantityPickerDecrementButtonReturn extends UseQuantityPickerButtonReturn {
  /** `true` when turned into Remove. `accessibility-label` is then Root's `removeAccessibilityLabel` instead of the user value. */
  isRemoveButton: boolean;
}

function useQuantityPickerButton(
  slot: "decrement" | "increment",
  props: UseQuantityPickerButtonProps,
  accessibilityLabel: string | undefined,
): UseQuantityPickerDecrementButtonReturn {
  const context = useQuantityPickerContext();
  const instance = quantityPickerParts.getInstance(context.increment);

  if (!instance) {
    throw new Error("QuantityPicker buttons require a context value returned by useQuantityPicker");
  }

  const {
    state,
    interaction: { pressed },
    props: buttonProps,
  } = quantityPickerParts.usePart(
    slot,
    { instance, api: instance.api, options: instance.options(), state: instance.get() },
    { ...props, "accessibility-label": accessibilityLabel },
  );

  const { disabled, loading, isRemoveButton } = state;

  return useMemo<UseQuantityPickerDecrementButtonReturn>(
    () => ({
      disabled,
      loading,
      interactive: !disabled && !loading,
      pressed,
      isRemoveButton,
      buttonProps: buttonProps as UseQuantityPickerButtonReturn["buttonProps"],
    }),
    [disabled, loading, pressed, isRemoveButton, buttonProps],
  );
}

/**
 * @platform Lynx
 *
 * Wires tap, pressed state, and accessibility for the Decrement button inside `QuantityPickerRoot`.
 * When the value is `min` and `removable`, calls only `onRemove` without changing the value.
 */
export function useQuantityPickerDecrementButton(
  props: UseQuantityPickerButtonProps = {},
): UseQuantityPickerDecrementButtonReturn {
  const context = useQuantityPickerContext();

  // As in React QuantityPicker, the Remove name takes precedence over the user label.
  return useQuantityPickerButton(
    "decrement",
    props,
    context.isRemoveButton ? context.removeAccessibilityLabel : props["accessibility-label"],
  );
}

/**
 * @platform Lynx
 *
 * Wires tap, pressed state, and accessibility for the Increment button inside `QuantityPickerRoot`.
 */
export function useQuantityPickerIncrementButton(
  props: UseQuantityPickerButtonProps = {},
): UseQuantityPickerButtonReturn {
  return useQuantityPickerButton("increment", props, props["accessibility-label"]);
}
