import {
  createContext,
  useContext,
  useMemo,
  type ReactElement,
  type ReactNode,
} from "@lynx-js/react";
import {
  PreferredMotionContext,
  ScaleFeedbackDelayContext,
  type PreferredMotion,
} from "@seed-design/lynx-react-scale-feedback";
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
   * iOS `delaysContentTouches`처럼 `scroll-view`·`list` 안의 Scale Feedback을 이 시간(ms)만큼 누르고 있을 때
   * 시작한다. 그 전에 손을 떼면 짧게 축소했다가 돌아오고, 10px 넘게 움직이면 축소하지 않는다. 시작한 뒤
   * 움직이면 되돌린다. 스크롤 영역 밖은 즉시 시작한다. 권장 값은 `150`이다. 눌림 색(`:active`)은 늦추지 않는다.
   * 생략하면 바깥 값을 이어받고, 없거나 `0`이면 즉시 시작한다.
   */
  scaleFeedbackDelay?: number;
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
  scaleFeedbackDelay?: number;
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
 *   // 기본 `globalPropsMode: "reactive"`는 host 값이 바뀌면 전체를 다시 렌더하므로 바로 읽는다.
 *   // `"event"`이면 `useGlobalProps()`로 읽는다.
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
  scaleFeedbackDelay,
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
  const resolvedScaleFeedbackDelay = scaleFeedbackDelay ?? parent.scaleFeedbackDelay;
  const resolvedSupportsLiquidGlass = supportsLiquidGlass ?? parent.supportsLiquidGlass;
  // 객체 literal이 렌더마다 새로 와도 context 값이 바뀌지 않도록 정규화한 primitive를 deps로 쓴다.
  const glass = resolveGlassEffect(glassEffect, parent.glassEffect);
  const glassStyle = glass?.style;
  const glassInteractive = glass?.interactive;
  const value = useMemo<SeedHostValue>(
    () => ({
      preferredColorScheme: resolvedColorScheme,
      preferredMotion: resolvedMotion,
      scaleFeedbackDelay: resolvedScaleFeedbackDelay,
      supportsLiquidGlass: resolvedSupportsLiquidGlass,
      glassEffect:
        glassStyle === undefined
          ? undefined
          : { style: glassStyle, interactive: glassInteractive ?? false },
    }),
    [
      resolvedColorScheme,
      resolvedMotion,
      resolvedScaleFeedbackDelay,
      resolvedSupportsLiquidGlass,
      glassStyle,
      glassInteractive,
    ],
  );

  // safe area·motion·color mode·scale feedback 지연의 원천은 각자의 context다. 값을 생략하면 바깥 값을 그대로 이어 트리 모양을 유지한다.
  return (
    <SeedContext.Provider value={value}>
      <PreferredMotionContext.Provider value={resolvedMotion}>
        <ScaleFeedbackDelayContext.Provider value={resolvedScaleFeedbackDelay}>
          <SafeAreaContext.Provider value={stableSafeAreaInsets ?? parentSafeAreaInsets}>
            <WindowSafeAreaContext.Provider
              value={stableWindowSafeAreaInsets ?? parentWindowSafeAreaInsets}
            >
              <ColorModeProvider colorMode={colorMode ?? parentColorMode}>
                {children}
              </ColorModeProvider>
            </WindowSafeAreaContext.Provider>
          </SafeAreaContext.Provider>
        </ScaleFeedbackDelayContext.Provider>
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
  // deprecated fallback도 host 값 변경에 반응하도록 `globalPropsMode`에 맞게 읽는다.
  const globalProps = useHostGlobalProps();

  const preferredColorScheme =
    host.preferredColorScheme ?? toColorScheme(readDeprecatedGlobalProp(globalProps, "theme"));
  const preferredMotion =
    host.preferredMotion ?? toMotion(readDeprecatedGlobalProp(globalProps, "motion"));

  return useMemo(
    () => ({
      preferredColorScheme,
      preferredMotion,
      scaleFeedbackDelay: host.scaleFeedbackDelay,
      safeAreaInsets,
      windowSafeAreaInsets,
      supportsLiquidGlass: host.supportsLiquidGlass,
      glassEffect: host.glassEffect,
    }),
    [
      preferredColorScheme,
      preferredMotion,
      host.scaleFeedbackDelay,
      safeAreaInsets,
      windowSafeAreaInsets,
      host.supportsLiquidGlass,
      host.glassEffect,
    ],
  );
}
