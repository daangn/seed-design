import { createContext, type Context } from "@lynx-js/react";

/**
 * @internal `@seed-design/lynx-react`의 `SeedProvider`가 `scaleFeedbackDelay`(ms)를 넣는 context다.
 * 앱은 `SeedProvider`로 값을 넘긴다.
 */
export const ScaleFeedbackDelayContext: Context<number | undefined> = createContext<
  number | undefined
>(undefined);
