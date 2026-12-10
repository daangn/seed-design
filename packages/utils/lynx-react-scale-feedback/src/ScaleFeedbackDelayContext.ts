import { createContext, type Context } from "@lynx-js/react";

/**
 * @internal Context that `SeedProvider` in `@seed-design/lynx-react` fills with `scaleFeedbackDelay` (ms).
 * Apps pass the value through `SeedProvider`.
 */
export const ScaleFeedbackDelayContext: Context<number | undefined> = createContext<
  number | undefined
>(undefined);
