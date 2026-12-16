import { tabsPrimitive } from "@seed-design/headless-core";
import { createLynxParts } from "@seed-design/lynx-react-create-parts";

// Internal module; not exported from the package entry point.

/**
 * `useTabs` attaches its instance to the stable `valueStore` instead of the public return object,
 * so a Provider value built from the `useTabs` result still resolves it.
 * @internal
 */
export const tabsParts = /*#__PURE__*/ (() => createLynxParts(tabsPrimitive, {}))();

/** @internal */
export const subscribeNothing = () => () => {};
