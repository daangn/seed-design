import { sheetPrimitive, type DismissReason } from "@seed-design/headless-core";
import { createLynxParts } from "@seed-design/lynx-react-create-parts";
import type { BottomSheetOpenChangeReason } from "./useBottomSheetContext.js";

// Internal module; not exported from the package entry point.

const coreReasons = {
  trigger: "trigger",
  closeButton: "close-button",
  interactOutside: "outside-press",
  drag: "drag",
  dismiss: "back",
} as const satisfies Record<BottomSheetOpenChangeReason, DismissReason>;

type BottomSheetCoreReason = (typeof coreReasons)[BottomSheetOpenChangeReason];

const publicReasons = {
  trigger: "trigger",
  "close-button": "closeButton",
  "outside-press": "interactOutside",
  drag: "drag",
  back: "dismiss",
} as const satisfies Record<BottomSheetCoreReason, BottomSheetOpenChangeReason>;

/** @internal */
export function toCoreReason(reason: BottomSheetOpenChangeReason): BottomSheetCoreReason {
  return coreReasons[reason];
}

/**
 * Every reason the primitive reports came in through `toCoreReason`.
 * @internal
 */
export function toPublicReason(reason: DismissReason): BottomSheetOpenChangeReason {
  return publicReasons[reason as BottomSheetCoreReason];
}

/**
 * The engine signals the end of enter and exit itself, so presence needs no exit fallback timer.
 * @internal
 */
export const bottomSheetParts = createLynxParts(sheetPrimitive, {});
