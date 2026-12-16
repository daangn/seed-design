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
 * Chip·FloatingActionButton에 적용할 iOS Liquid Glass 표현.
 * 모양과 기본 tint(현재 상태의 root 배경색)는 컴포넌트가 정한다.
 */
export interface SeedGlassEffect {
  /** @default "regular" */
  style?: "regular" | "clear";
  /**
   * glass가 터치 반응을 직접 그린다. `true`이면 컴포넌트의 눌림 배경을 끈다.
   * @default false
   */
  interactive?: boolean;
}

/** 호스트 앱이 SEED에 넘기는 값. 모든 필드는 선택이며 논리 px 단위다. */
export interface SeedContextValue {
  /**
   * 호스트가 선호하는 색상 스킴. root `colorMode`가 `"system"`일 때 적용할 테마를 정한다.
   * root `colorMode`를 적용한 결과가 아니라 호스트 설정값이다.
   */
  preferredColorScheme?: "light" | "dark";
  /** 호스트가 선호하는 모션 강도. `"reduced"`이면 Scale Feedback 등 장식용 모션을 끈다. */
  preferredMotion?: PreferredMotion;
  /**
   * `scroll-view`·`list` 안에서 눌림 시작을 이 시간(ms)만큼 늦춘다. iOS `delaysContentTouches`와 비슷하다.
   * 그 전에 손을 떼면 짧은 눌림을 보여 주고, 10px 넘게 움직이면 눌림을 취소한다.
   * 스크롤 컨테이너 밖의 눌림은 바로 시작한다. 권장 값은 `150`이다.
   * 생략하면 바깥 `SeedProvider`의 값을 이어받고, `0`이거나 값이 없으면 바로 시작한다.
   */
  pressDelay?: number;
  /** 하위 트리의 safe area inset. 생략하면 `useSafeArea`가 기존 fallback 경로를 쓴다. */
  safeAreaInsets?: SafeAreaInsets;
  /**
   * LynxView 위치와 무관한 화면 전체(window) 기준 inset. `container`를 지정해 native overlay에 그리는 레이어가
   * 이 값을 쓴다. 생략하면 바깥 값을 이어받고, 없으면 그런 레이어도 가장 가까운 `safeAreaInsets`를 쓴다.
   */
  windowSafeAreaInsets?: SafeAreaInsets;
  /**
   * 호스트가 Liquid Glass를 그릴 수 있으면 `true`. 판단은 호스트가 하고 SEED는 이 값만 따른다.
   * `glassEffect`를 켠 트리나 컴포넌트도 이 값이 `true`일 때만 glass로 그린다. 생략하면 바깥 값을 이어받고, 없으면 `false`다.
   */
  supportsLiquidGlass?: boolean;
  /**
   * 하위 트리의 Chip·FloatingActionButton에 Liquid Glass를 적용한다. 컴포넌트의 `glassEffect`가 이 값을 덮어쓴다.
   * `true`는 `{}`와 같고, `false`는 바깥에서 이어받은 효과를 끈다. 생략하면 바깥 값을 이어받는다.
   * `useSeedContext()`는 이어받은 결과를 `{ style, interactive }` 또는 `undefined`로 돌려준다.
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
   * 앱의 색상 모드. root `<page>`의 `useSeedClassName()`과 Liquid Glass tint가 이 값으로 적용할 테마를 정한다.
   * 하위 트리만 덮어쓰려면 `ColorModeProvider`를 쓴다. 생략하면 바깥 값을 이어받고, 없으면 `"system"`이다.
   */
  colorMode?: ColorMode;
  children?: ReactNode;
}

/**
 * 호스트 앱의 값을 SEED 컴포넌트에 전달한다. 앱 root에 하나 둔다.
 *
 * 어떤 global props 키를 읽을지는 앱이 정하고, SEED는 여기 넘긴 값만 쓴다.
 * 생략한 필드는 바깥 `SeedProvider`의 값을 이어받는다.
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
 * `SeedProvider`가 받은 값을 그대로 돌려준다. 파생 계산은 하지 않는다.
 *
 * Provider가 없거나 필드를 생략하면, 다음 메이저 전까지 기존 global props(`theme`, `motion`)로
 * 그 필드를 채운다(deprecated). `safeAreaInsets`·`windowSafeAreaInsets`는 global props로 채우지 않는다.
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
