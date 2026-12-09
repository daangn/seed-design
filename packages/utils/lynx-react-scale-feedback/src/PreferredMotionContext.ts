import { createContext, type Context } from "@lynx-js/react";

/** Motion intensity preferred by the host. `"reduced"` disables Scale Feedback. */
export type PreferredMotion = "default" | "reduced";

/**
 * @internal Context that `SeedProvider` from `@seed-design/lynx-react` fills with
 * `preferredMotion`. Apps pass the value through `SeedProvider`.
 */
export const PreferredMotionContext: Context<PreferredMotion | undefined> = createContext<
  PreferredMotion | undefined
>(undefined);
