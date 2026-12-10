import { createPresence, menuPrimitive } from "@seed-design/headless-core";
import { createLynxParts, scheduleTimeout } from "@seed-design/lynx-react-create-parts";
import type { MenuOpenChangeDetails, UseMenuReturn } from "./useMenu.js";

// Internal module; not exported from the package entry point.

/**
 * Keeps the Positioner mounted until the exit transition ends and counts opens for measurement.
 * @internal
 */
export const lynxMenuPrimitive = menuPrimitive
  .extend("lynx-menu")
  // Unmounts the Positioner 200ms after closing when no exit-transition end signal arrives.
  .use(createPresence("open", { exitFallbackMs: 200, schedule: scheduleTimeout }))
  .define({
    api: ({ presence }) => ({
      settle: presence.settle,
      /** Returns `false` while open. */
      unmount: presence.unmount,
      scheduleExitFallback: presence.scheduleExitFallback,
    }),
  });

/** @internal */
export const menuParts = createLynxParts(lynxMenuPrimitive, {
  trigger: {
    press: {
      onPress: ({ api, event }) => {
        const details: MenuOpenChangeDetails = { reason: "trigger", event };
        api.toggle(details);
      },
      disabled: (state) => state.disabled,
      order: "primitive-first",
      // The trigger has no pressed style, so touches must not re-render it.
      trackPressed: false,
    },
    native: (state) => ({
      "accessibility-element": true,
      "accessibility-role-description": "button",
      "accessibility-value": state.open ? "expanded" : "collapsed",
      "accessibility-traits": state.disabled ? "disabled" : "button",
    }),
  },
});

/** @internal */
export type LynxMenuInstance = ReturnType<typeof lynxMenuPrimitive.create>;

// Key the lookup on the stable `isOpenRef` so a spread or re-wrapped `useMenu` result still resolves
// the instance without exposing it on the public return type.
/** @internal */
export function getMenuInstance(value: Pick<UseMenuReturn, "isOpenRef">): LynxMenuInstance {
  const instance = menuParts.getInstance(value.isOpenRef);

  if (!instance) {
    throw new Error("Menu parts must be rendered with a value returned by useMenu");
  }

  return instance;
}
