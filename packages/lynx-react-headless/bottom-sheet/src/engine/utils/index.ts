// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.
// Modified by SEED Design: internalized and adapted to the SEED workspace, and move the drag math
// to the headless-core sheet drag session.
import { PresenceState } from "@lynx-js/lynx-ui-presence";

export {
  getMainAxisLayoutSize,
  getMainAxisSize,
  getFitSizeRange,
  getMaxSnapSize,
  getSheetTransform,
  isFitSnapPoint,
  isHorizontalSide,
  needsViewportSize,
  resolveFitSize,
  resolveSheetSide,
  toPxJS,
} from "./direction";
export type { FitSizeRange, SheetResolvedSide } from "./direction";
export { resetDeprecatedSheetPropWarnings, warnDeprecatedSheetProps } from "./deprecated-props";

export const resolveBusyState = (state: PresenceState) => {
  switch (state) {
    case PresenceState.Entering:
    case PresenceState.DelayedEntering:
    case PresenceState.Leaving:
      return true;
    default:
      return false;
  }
};
