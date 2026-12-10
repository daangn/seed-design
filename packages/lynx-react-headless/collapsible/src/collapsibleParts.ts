import { collapsiblePrimitive } from "@seed-design/headless-core";
import { createLynxParts } from "@seed-design/lynx-react-create-parts";

// Internal module; not exported from the package entry point.

// The trigger keeps its own `usePressTap` so the public `pressed` stays the Background press state.
/** @internal */
export const collapsibleParts = createLynxParts(collapsiblePrimitive, {});
