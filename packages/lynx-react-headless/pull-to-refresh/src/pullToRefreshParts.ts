import { pullToRefreshPrimitive } from "@seed-design/headless-core";
import { createLynxParts } from "@seed-design/lynx-react-create-parts";

/** @internal */
export const pullToRefreshParts = /*#__PURE__*/ (() =>
  createLynxParts(pullToRefreshPrimitive, {}))();
