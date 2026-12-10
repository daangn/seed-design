import type { Context } from "@lynx-js/react";
import { PressDelayContext } from "@seed-design/lynx-react-use-press-tap";

/**
 * @internal Press delay (ms) that `SeedProvider` sets from `scaleFeedbackDelay`. Apps pass the value
 * through `SeedProvider`.
 */
export const ScaleFeedbackDelayContext: Context<number | undefined> = PressDelayContext;
