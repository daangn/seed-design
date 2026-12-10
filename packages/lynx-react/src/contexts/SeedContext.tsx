import {
  createContext,
  useContext,
  useMemo,
  type ReactElement,
  type ReactNode,
} from "@lynx-js/react";
import {
  PreferredMotionContext,
  type PreferredMotion,
} from "@seed-design/lynx-react-scale-feedback";
import { PressDelayContext } from "@seed-design/lynx-react-use-press-tap";
import {
  SafeAreaContext,
  useStableSafeAreaInsets,
  WindowSafeAreaContext,
  type SafeAreaInsets,
} from "@seed-design/lynx-react-use-safe-area";

import { readDeprecatedGlobalProp } from "../utils/deprecated-global-props";
import type { ColorMode } from "../utils/get-seed-class-name";
import { resolveGlassEffect, type ResolvedGlassEffect } from "../utils/glass-effect";
import { useHostGlobalProps } from "../utils/use-host-global-props";
import { ColorModeProvider, useColorMode } from "./ColorModeContext";

/**
 * iOS Liquid Glass styling for Chip and FloatingActionButton.
 * Shape and default tint (current root background color) are determined by each component.
 */
export interface SeedGlassEffect {
  /** @default "regular" */
  style?: "regular" | "clear";
  /**
   * When `true`, the glass layer renders touch feedback directly and disables the component's
   * pressed background.
   * @default false
   */
  interactive?: boolean;
}

/** Host-provided values for SEED. All fields are optional and in logical px. */
export interface SeedContextValue {
  /**
   * Host-preferred color scheme used when root `colorMode` is `"system"`.
   * Represents the host preference itself rather than the resolved color mode.
   */
  preferredColorScheme?: "light" | "dark";
  /** Host-preferred motion level. `"reduced"` disables decorative motion such as Scale Feedback. */
  preferredMotion?: PreferredMotion;
  /**
   * Delays press activation inside `scroll-view` and `list` by this duration (ms), similar to iOS
   * `delaysContentTouches`. Releasing earlier plays a short press; moving more than 10px cancels
   * the press. Presses outside scroll containers start immediately. Recommended value is `150`.
   * Inherits from an outer `SeedProvider` when omitted; `0` or unset starts immediately.
   */
  pressDelay?: number;
  /** Safe area insets for the subtree. When omitted, `useSafeArea` uses its fallback path. */
  safeAreaInsets?: SafeAreaInsets;
  /**
   * Window-level safe area insets independent of LynxView position, used by layers rendered into a
   * native overlay `container`. Inherits from an outer provider when omitted, falling back to the
   * nearest `safeAreaInsets`.
   */
  windowSafeAreaInsets?: SafeAreaInsets;
  /**
   * `true` when the host can render Liquid Glass. SEED follows this flag and only renders glass
   * when both `supportsLiquidGlass` and `glassEffect` are enabled. Inherits when omitted; defaults
   * to `false`.
   */
  supportsLiquidGlass?: boolean;
  /**
   * Enables Liquid Glass for Chip and FloatingActionButton in the subtree. Component-level
   * `glassEffect` overrides this value. `true` is equivalent to `{}` and `false` disables an
   * inherited effect. `useSeedContext()` returns `{ style, interactive }` or `undefined`.
   */
  glassEffect?: boolean | SeedGlassEffect;
}

interface SeedHostValue {
  preferredColorScheme?: SeedContextValue["preferredColorScheme"];
  preferredMotion?: SeedContextValue["preferredMotion"];
  pressDelay?: number;
  supportsLiquidGlass?: boolean;
  glassEffect?: ResolvedGlassEffect;
}

const SeedContext = createContext<SeedHostValue>({});

export interface SeedProviderProps extends SeedContextValue {
  /**
   * App color mode used by `useSeedClassName()` on `<page>` and Liquid Glass tint.
   * Use `ColorModeProvider` to override a subtree only. Inherits when omitted; defaults to `"system"`.
   */
  colorMode?: ColorMode;
  children?: ReactNode;
}

/**
 * Provides host-level values to SEED components at the app root.
 * Omitted fields inherit from an outer `SeedProvider`.
 *
 * @example
 * ```tsx
 * function Root() {
 *   // Default `globalPropsMode: "reactive"` re-renders on host updates; use `useGlobalProps()` for `"event"`.
 *   const g = lynx.__globalProps as HostGlobalProps;
 *   return (
 *     <SeedProvider
 *       preferredColorScheme={g.theme === "dark" ? "dark" : "light"}
 *       preferredMotion={g.motion === "reduced" ? "reduced" : "default"}
 *       safeAreaInsets={toSafeAreaInsets(g)}
 *       windowSafeAreaInsets={toWindowSafeAreaInsets(g)}
 *     >
 *       <Page />
 *     </SeedProvider>
 *   );
 * }
 * ```
 */
export function SeedProvider({
  colorMode,
  preferredColorScheme,
  preferredMotion,
  pressDelay,
  safeAreaInsets,
  windowSafeAreaInsets,
  supportsLiquidGlass,
  glassEffect,
  children,
}: SeedProviderProps): ReactElement {
  const parent = useContext(SeedContext);
  const parentSafeAreaInsets = useContext(SafeAreaContext);
  const parentColorMode = useColorMode();
  const stableSafeAreaInsets = useStableSafeAreaInsets(safeAreaInsets);
  const parentWindowSafeAreaInsets = useContext(WindowSafeAreaContext);
  const stableWindowSafeAreaInsets = useStableSafeAreaInsets(windowSafeAreaInsets);

  const resolvedColorScheme = preferredColorScheme ?? parent.preferredColorScheme;
  const resolvedMotion = preferredMotion ?? parent.preferredMotion;
  const resolvedPressDelay = pressDelay ?? parent.pressDelay;
  const resolvedSupportsLiquidGlass = supportsLiquidGlass ?? parent.supportsLiquidGlass;
  // Depend on normalized primitives so inline object literals do not invalidate context memoization.
  const glass = resolveGlassEffect(glassEffect, parent.glassEffect);
  const glassStyle = glass?.style;
  const glassInteractive = glass?.interactive;

  const value = useMemo<SeedHostValue>(
    () => ({
      preferredColorScheme: resolvedColorScheme,
      preferredMotion: resolvedMotion,
      pressDelay: resolvedPressDelay,
      supportsLiquidGlass: resolvedSupportsLiquidGlass,
      glassEffect:
        glassStyle === undefined
          ? undefined
          : { style: glassStyle, interactive: glassInteractive ?? false },
    }),
    [
      resolvedColorScheme,
      resolvedMotion,
      resolvedPressDelay,
      resolvedSupportsLiquidGlass,
      glassStyle,
      glassInteractive,
    ],
  );

  // Each concern owns its own context; omitted values forward the parent value to keep the tree shape stable.
  return (
    <SeedContext.Provider value={value}>
      <PreferredMotionContext.Provider value={resolvedMotion}>
        <PressDelayContext.Provider value={resolvedPressDelay}>
          <SafeAreaContext.Provider value={stableSafeAreaInsets ?? parentSafeAreaInsets}>
            <WindowSafeAreaContext.Provider
              value={stableWindowSafeAreaInsets ?? parentWindowSafeAreaInsets}
            >
              <ColorModeProvider colorMode={colorMode ?? parentColorMode}>
                {children}
              </ColorModeProvider>
            </WindowSafeAreaContext.Provider>
          </SafeAreaContext.Provider>
        </PressDelayContext.Provider>
      </PreferredMotionContext.Provider>
    </SeedContext.Provider>
  );
}

function toColorScheme(value: unknown): "light" | "dark" | undefined {
  if (typeof value !== "string") return undefined;
  return value.toLowerCase() === "dark" ? "dark" : "light";
}

function toMotion(value: unknown): PreferredMotion | undefined {
  if (value === undefined) return undefined;
  return value === "reduced" ? "reduced" : "default";
}

/**
 * Returns the values provided to `SeedProvider` without derived computation.
 *
 * When a provider or field is omitted, `preferredColorScheme` and `preferredMotion` fall back to
 * deprecated global props (`theme`, `motion`). Safe area insets do not fall back to global props.
 */
export function useSeedContext(): SeedContextValue {
  const host = useContext(SeedContext);
  const safeAreaInsets = useContext(SafeAreaContext);
  const windowSafeAreaInsets = useContext(WindowSafeAreaContext);
  // Subscribe via `useHostGlobalProps` so deprecated fallbacks react to `globalPropsMode` updates.
  const globalProps = useHostGlobalProps();

  const preferredColorScheme =
    host.preferredColorScheme ?? toColorScheme(readDeprecatedGlobalProp(globalProps, "theme"));

  const preferredMotion =
    host.preferredMotion ?? toMotion(readDeprecatedGlobalProp(globalProps, "motion"));

  return useMemo(
    () => ({
      preferredColorScheme,
      preferredMotion,
      pressDelay: host.pressDelay,
      safeAreaInsets,
      windowSafeAreaInsets,
      supportsLiquidGlass: host.supportsLiquidGlass,
      glassEffect: host.glassEffect,
    }),
    [
      preferredColorScheme,
      preferredMotion,
      host.pressDelay,
      safeAreaInsets,
      windowSafeAreaInsets,
      host.supportsLiquidGlass,
      host.glassEffect,
    ],
  );
}
