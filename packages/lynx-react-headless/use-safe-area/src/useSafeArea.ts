import { createContext, useContext, useMemo, type Context } from "@lynx-js/react";

import { warnDeprecatedGlobalProp } from "./deprecated-global-props.js";
import { SafeAreaContext, type SafeAreaInsets } from "./SafeAreaProvider.jsx";
import { useHostGlobalProps } from "./use-host-global-props.js";

type SafeAreaEdge = "top" | "right" | "bottom" | "left";

/** 특정 호스트 앱이 넣어 주던 global props. 다음 메이저 버전에서 이 값을 읽는 동작을 제거한다. */
interface SeedSafeAreaGlobalProps {
  safeAreaInsetTop?: number;
  safeAreaInsetRight?: number;
  safeAreaInsetBottom?: number;
  safeAreaInsetLeft?: number;
}

function normalizeSafeAreaValue(value: number | undefined) {
  if (typeof value !== "number" || !Number.isFinite(value) || value < 0) return undefined;

  return `${value}px`;
}

// TODO(next major): global props 읽기와 `env()` fallback을 제거하고 Provider 값만 쓴다.
function resolveDeprecatedSafeAreaInset(
  edge: SafeAreaEdge,
  key: string,
  value: number | undefined,
) {
  const normalized = normalizeSafeAreaValue(value);
  if (normalized === undefined) return `env(safe-area-inset-${edge})`;

  warnDeprecatedGlobalProp(key);
  return normalized;
}

/** Never provided, so reading it subscribes to nothing. */
const UnsubscribedContext: Context<SafeAreaInsets | undefined> = createContext<
  SafeAreaInsets | undefined
>(undefined);

export interface UseSafeAreaReturn {
  safeAreaInsetTop: string;
  safeAreaInsetRight: string;
  safeAreaInsetBottom: string;
  safeAreaInsetLeft: string;
}

/**
 * @internal `enabled`가 `true`일 때만 safe area를 구독하는 `useSafeArea`다. `"safeArea"`를 지정했을 때만
 * inset이 필요한 style prop이 쓴다. `enabled`는 렌더마다 바뀌어도 된다.
 *
 * `false`이면 반환값(`env()` 문자열)을 쓰지 않는다. 한 번 `true`가 된 뒤에는 `false`로 돌아가도
 * unmount될 때까지 inset 변경에 다시 렌더한다.
 */
export function useSafeAreaWhen(enabled: boolean): UseSafeAreaReturn {
  // Swapping the context keeps the hook order fixed while `enabled` changes.
  const insets = useContext(enabled ? SafeAreaContext : UnsubscribedContext);
  const globalProps = useHostGlobalProps(enabled && !insets) as SeedSafeAreaGlobalProps | undefined;
  const safeAreaInsetTop = globalProps?.safeAreaInsetTop;
  const safeAreaInsetRight = globalProps?.safeAreaInsetRight;
  const safeAreaInsetBottom = globalProps?.safeAreaInsetBottom;
  const safeAreaInsetLeft = globalProps?.safeAreaInsetLeft;

  return useMemo(() => {
    if (insets) {
      return {
        safeAreaInsetTop: `${insets.top}px`,
        safeAreaInsetRight: `${insets.right}px`,
        safeAreaInsetBottom: `${insets.bottom}px`,
        safeAreaInsetLeft: `${insets.left}px`,
      };
    }

    return {
      safeAreaInsetTop: resolveDeprecatedSafeAreaInset("top", "safeAreaInsetTop", safeAreaInsetTop),
      safeAreaInsetRight: resolveDeprecatedSafeAreaInset(
        "right",
        "safeAreaInsetRight",
        safeAreaInsetRight,
      ),
      safeAreaInsetBottom: resolveDeprecatedSafeAreaInset(
        "bottom",
        "safeAreaInsetBottom",
        safeAreaInsetBottom,
      ),
      safeAreaInsetLeft: resolveDeprecatedSafeAreaInset(
        "left",
        "safeAreaInsetLeft",
        safeAreaInsetLeft,
      ),
    };
  }, [insets, safeAreaInsetTop, safeAreaInsetRight, safeAreaInsetBottom, safeAreaInsetLeft]);
}

/**
 * Lynx 앱에서 top/right/bottom/left safe area inset 값을 반환합니다.
 *
 * 가장 가까운 `SafeAreaProvider`(또는 `SeedProvider`의 `safeAreaInsets`) 값을 `px` 문자열로 반환합니다.
 * Provider가 없으면 deprecated 경로로 global props의 `safeAreaInset*` 값을 쓰고, 그 값도 없으면
 * Lynx CSS `env(safe-area-inset-*)`를 반환합니다. `0`은 유효한 값으로 보고 `"0px"`를 반환합니다.
 */
export function useSafeArea(): UseSafeAreaReturn {
  return useSafeAreaWhen(true);
}
