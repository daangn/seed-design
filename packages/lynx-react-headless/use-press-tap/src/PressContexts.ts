import { createContext, type Context } from "@lynx-js/react";

/**
 * @internal Press delay (ms) inside scroll containers. `SeedProvider` provides it from
 * `scaleFeedbackDelay`.
 */
export const PressDelayContext: Context<number | undefined> = createContext<number | undefined>(
  undefined,
);

/**
 * @internal `true` inside a SEED scroll container. When absent, the press falls back to walking the
 * element tree for a native `scroll-view` or `list` ancestor.
 */
export const ScrollContainerContext: Context<boolean | undefined> = createContext<
  boolean | undefined
>(undefined);
