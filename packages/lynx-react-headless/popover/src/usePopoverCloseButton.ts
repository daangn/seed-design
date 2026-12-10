import { useCallback, useEffect } from "@lynx-js/react";
import type { IntrinsicElements } from "@lynx-js/types";
import { usePressTap, type UsePressTapReturn } from "@seed-design/lynx-react-use-press-tap";
import { usePopoverParts } from "./popoverParts.js";

type ViewProps = IntrinsicElements["view"];
type TapHandler = NonNullable<ViewProps["bindtap"]>;

type CloseButtonAccessibilityProps = Pick<
  ViewProps,
  "accessibility-element" | "accessibility-label" | "accessibility-traits"
>;

export interface UsePopoverCloseButtonProps extends CloseButtonAccessibilityProps {
  /** Runs before the popover closes. */
  bindtap?: ViewProps["bindtap"];
  "main-thread:bindtap"?: ViewProps["main-thread:bindtap"];
  "main-thread:bindtouchstart"?: ViewProps["main-thread:bindtouchstart"];
  "main-thread:bindtouchend"?: ViewProps["main-thread:bindtouchend"];
  "main-thread:bindtouchcancel"?: ViewProps["main-thread:bindtouchcancel"];
}

export interface UsePopoverCloseButtonReturn {
  /** `true` while pressed. */
  pressed: boolean;
  /**
   * Spread onto the CloseButton native view. `bindtap` runs the user handler, then closes the popover.
   * Defaults to `accessibility-element={true}` and `accessibility-traits="button"`.
   */
  closeButtonProps: Omit<UsePressTapReturn, "pressed"> &
    Required<
      Pick<CloseButtonAccessibilityProps, "accessibility-element" | "accessibility-traits">
    > &
    Pick<CloseButtonAccessibilityProps, "accessibility-label">;
}

/**
 * @platform Lynx
 *
 * Headless hook providing the tap handling, pressed state, and accessibility defaults of a button that
 * closes the popover inside `PopoverRoot`.
 */
export function usePopoverCloseButton(
  props: UsePopoverCloseButtonProps = {},
): UsePopoverCloseButtonReturn {
  const {
    bindtap,
    "main-thread:bindtap": mainThreadOnTap,
    "main-thread:bindtouchstart": mainThreadOnTouchStart,
    "main-thread:bindtouchend": mainThreadOnTouchEnd,
    "main-thread:bindtouchcancel": mainThreadOnTouchCancel,
    "accessibility-element": accessibilityElement = true,
    "accessibility-label": accessibilityLabel,
    "accessibility-traits": accessibilityTraits = "button",
  } = props;

  const { setOpen } = usePopoverParts();

  const handleTap = useCallback<TapHandler>(
    (...args) => {
      "background only";
      bindtap?.(...args);
      setOpen(false);
    },
    [bindtap, setOpen],
  );

  const { pressed, ...pressHandlers } = usePressTap({
    onTap: handleTap,
    mainThreadOnTap,
    mainThreadOnTouchStart,
    mainThreadOnTouchEnd,
    mainThreadOnTouchCancel,
  });

  useEffect(() => {
    if (process.env.NODE_ENV !== "production" && accessibilityElement && !accessibilityLabel) {
      console.warn("PopoverCloseButton requires `accessibility-label` for accessibility.");
    }
  }, [accessibilityElement, accessibilityLabel]);

  return {
    pressed,
    closeButtonProps: {
      ...pressHandlers,
      "accessibility-element": accessibilityElement,
      "accessibility-label": accessibilityLabel,
      "accessibility-traits": accessibilityTraits,
    },
  };
}
