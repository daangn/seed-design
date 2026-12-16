import { segmentedTextInputPrimitive } from "@seed-design/headless-core";
import { createLynxParts } from "@seed-design/lynx-react-create-parts";
import type { UseSegmentedTextInputReturn } from "./useSegmentedTextInput.js";

// Internal module; not exported from the package entry point.

/** @internal */
export const segmentedTextInputParts = /*#__PURE__*/ (() =>
  createLynxParts(segmentedTextInputPrimitive, {}))();

/** @internal */
export type SegmentedTextInputInstance = ReturnType<typeof segmentedTextInputPrimitive.create>;

// Key the lookup on the stable `rootRef` so a spread or re-wrapped `useSegmentedTextInput` result
// still resolves the instance without exposing it on the public return type.
/** @internal */
export function getSegmentedTextInputInstance(
  value: Pick<UseSegmentedTextInputReturn, "rootRef">,
): SegmentedTextInputInstance {
  const instance = segmentedTextInputParts.getInstance(value.rootRef);

  if (!instance) {
    throw new Error(
      "SegmentedTextInput parts must be rendered with a value returned by useSegmentedTextInput",
    );
  }

  return instance;
}
