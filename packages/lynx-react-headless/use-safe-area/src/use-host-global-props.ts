import { useSyncExternalStore } from "@lynx-js/react";
import type { GlobalProps } from "@lynx-js/types";

declare const __GLOBAL_PROPS_MODE__: "reactive" | "event" | undefined;

const GLOBAL_PROPS_CHANGED = "onGlobalPropsChanged";

const getGlobalProps = (): GlobalProps | undefined => lynx.__globalProps;
const getNothing = () => undefined;
const subscribeNothing = () => () => {};

function subscribeGlobalProps(onChange: () => void) {
  const emitter = lynx.getJSModule("GlobalEventEmitter");

  emitter.addListener(GLOBAL_PROPS_CHANGED, onChange);
  return () => emitter.removeListener(GLOBAL_PROPS_CHANGED, onChange);
}

function useGlobalPropsEvent(enabled: boolean) {
  return useSyncExternalStore(
    enabled ? subscribeGlobalProps : subscribeNothing,
    enabled ? getGlobalProps : getNothing,
  );
}

/**
 * Reads global props according to `globalPropsMode`. Returns `undefined` without subscribing while
 * `enabled` is `false`.
 *
 * `__GLOBAL_PROPS_MODE__` is a constant replaced at app build time, so the chosen function never
 * changes within a bundle. In `"event"` mode, this subscribes to changes; `useGlobalProps()` can't
 * be used because it always subscribes. In `"reactive"` mode, the whole page re-renders when the
 * host changes a value, so this reads `lynx.__globalProps` directly.
 */
export const useHostGlobalProps: (enabled: boolean) => GlobalProps | undefined =
  typeof __GLOBAL_PROPS_MODE__ !== "undefined" && __GLOBAL_PROPS_MODE__ === "event"
    ? useGlobalPropsEvent
    : (enabled) => (enabled ? getGlobalProps() : undefined);
