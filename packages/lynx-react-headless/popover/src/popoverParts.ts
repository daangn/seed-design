import { createContext, useContext, type Context } from "@lynx-js/react";
import { createPresence, popoverPrimitive } from "@seed-design/headless-core";
import { createLynxParts, scheduleTimeout } from "@seed-design/lynx-react-create-parts";
import type { UsePopoverReturn } from "./usePopover.js";

// Internal module; not exported from the package entry point.

/** How long to wait before unmounting the Positioner when no exit-transition end signal arrives. */
const EXIT_FALLBACK_MS = 200;

/**
 * Keeps the Positioner mounted until the exit transition ends and counts opens for measurement.
 * @internal
 */
export const lynxPopoverPrimitive = popoverPrimitive
  .extend("lynx-popover")
  .use(createPresence("open", { exitFallbackMs: EXIT_FALLBACK_MS, schedule: scheduleTimeout }))
  .define({
    api: ({ presence }) => ({
      settle: presence.settle,
      /** Returns `false` while open. */
      unmount: presence.unmount,
      scheduleExitFallback: presence.scheduleExitFallback,
    }),
  });

/** @internal */
export const popoverParts = createLynxParts(lynxPopoverPrimitive, {
  trigger: {
    press: {
      onPress: ({ api }) => {
        api.toggle();
      },
      order: "primitive-first",
      // The trigger has no pressed style, so touches must not re-render it.
      trackPressed: false,
    },
    native: (state) => ({
      "accessibility-element": true,
      "accessibility-role-description": "button",
      "accessibility-value": state.open ? "expanded" : "collapsed",
      "accessibility-traits": "button",
    }),
  },
});

/** @internal */
export type LynxPopoverInstance = ReturnType<typeof lynxPopoverPrimitive.create>;

// Key the lookup on the stable `isOpenRef` so a spread or re-wrapped `usePopover` result still
// resolves the instance without exposing it on the public return type.
/** @internal */
export function getPopoverInstance(
  value: Pick<UsePopoverReturn, "isOpenRef">,
): LynxPopoverInstance {
  const instance = popoverParts.getInstance(value.isOpenRef);

  if (!instance) {
    throw new Error("Popover parts must be rendered with a value returned by usePopover");
  }

  return instance;
}

/** @internal */
export type PopoverParts = Pick<
  UsePopoverReturn,
  "side" | "arrowRef" | "requestPositionUpdate" | "positionStore" | "setOpen"
>;

// Arrow, CloseButton, and position subscribers do not read the open state. Subscribing to the full
// context would make each of them commit separately on every open and close.
/** @internal */
export const PopoverPartsContext: Context<PopoverParts | null> = createContext<PopoverParts | null>(
  null,
);

/** @internal */
export function usePopoverParts(): PopoverParts {
  const parts = useContext(PopoverPartsContext);

  if (!parts) {
    throw new Error("usePopoverContext must be used within a PopoverRoot");
  }

  return parts;
}
