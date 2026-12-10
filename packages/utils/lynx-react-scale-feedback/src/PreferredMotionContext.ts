import { createContext, type Context } from "@lynx-js/react";

/** 호스트가 선호하는 모션 강도. `"reduced"`이면 Scale Feedback을 끈다. */
export type PreferredMotion = "default" | "reduced";

/**
 * @internal Context that `SeedProvider` from `@seed-design/lynx-react` fills with
 * `preferredMotion`. Apps pass the value through `SeedProvider`.
 */
export const PreferredMotionContext: Context<PreferredMotion | undefined> = createContext<
  PreferredMotion | undefined
>(undefined);
