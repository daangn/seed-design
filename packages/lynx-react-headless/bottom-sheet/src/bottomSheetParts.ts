import { createSheetPrimitive, sheetDismissPolicy } from "@seed-design/headless-core";
import { createLynxParts } from "@seed-design/lynx-react-create-parts";
import type { BottomSheetOpenChangeReason } from "./useBottomSheetContext.js";

// Internal module; not exported from the package entry point.

/**
 * Sheet primitive limited to the reasons Lynx BottomSheet reports. The engine signals the end of
 * enter and exit itself, so presence needs no exit fallback timer.
 * @internal
 */
export const lynxSheetPrimitive = createSheetPrimitive<BottomSheetOpenChangeReason>(
  {
    trigger: "trigger",
    closeButton: "close-button",
    interactOutside: "outside-press",
    drag: "drag",
  },
  sheetDismissPolicy,
);

/** @internal */
export const bottomSheetParts = createLynxParts(lynxSheetPrimitive, {});
