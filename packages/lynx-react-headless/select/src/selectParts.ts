import {
  createPresence,
  selectPrimitive,
  type DismissDetails,
  type DismissReason,
  type SelectDismissReason,
} from "@seed-design/headless-core";
import { createLynxParts, scheduleTimeout } from "@seed-design/lynx-react-create-parts";
import type {
  SelectOpenChangeDetails,
  SelectOpenChangeReason,
  UseSelectReturn,
} from "./useSelect.js";

// Internal module; not exported from the package entry point.

const coreReasons = {
  trigger: "trigger",
  interactOutside: "outside-press",
  itemSelect: "item-select",
  dismiss: "back",
} as const satisfies Record<SelectOpenChangeReason, DismissReason>;

type SelectCoreReason = (typeof coreReasons)[SelectOpenChangeReason];

const publicReasons = {
  trigger: "trigger",
  "outside-press": "interactOutside",
  "item-select": "itemSelect",
  back: "dismiss",
} as const satisfies Record<SelectCoreReason, SelectOpenChangeReason>;

/**
 * Maps public details onto core details. Fields other than `reason`, such as `event`, pass through.
 * @internal
 */
export function toCoreDetails(details: SelectOpenChangeDetails) {
  return { ...details, reason: coreReasons[details.reason] };
}

/**
 * Maps core details back onto public details.
 * @internal
 */
export function toPublicDetails(
  details: DismissDetails<SelectDismissReason> | undefined,
): SelectOpenChangeDetails {
  // Every open change reaches the primitive through `toCoreDetails`.
  const { reason, ...rest } = details as ReturnType<typeof toCoreDetails>;
  return { reason: publicReasons[reason], ...rest };
}

/**
 * Keeps the Positioner mounted until the exit transition ends and counts opens for measurement.
 * @internal
 */
export const lynxSelectPrimitive = selectPrimitive
  .extend("lynx-select")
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

// Trigger and Item keep their own `usePressTap` path: their public `pressed` follows the touch
// directly, which `usePart` would replace with the Main Thread press decision.
/** @internal */
export const selectParts = createLynxParts(lynxSelectPrimitive, {});

/** @internal */
export type LynxSelectInstance = ReturnType<typeof lynxSelectPrimitive.create>;

// Key the lookup on the stable `isOpenRef` so a spread or re-wrapped `useSelect` result still
// resolves the instance without exposing it on the public return type.
/** @internal */
export function getSelectInstance(value: Pick<UseSelectReturn, "isOpenRef">): LynxSelectInstance {
  const instance = selectParts.getInstance(value.isOpenRef);

  if (!instance) {
    throw new Error("Select parts must be rendered with a value returned by useSelect");
  }

  return instance;
}
