import type { NodesRef, PlatformType } from "@lynx-js/types";

import type { KeyboardAvoidingNativeDriver } from "./engine.js";
import { KEYBOARD_AVOIDANCE_EPSILON_PX, type VerticalRect } from "./geometry.js";
import { KEYBOARD_CLOSE_TIMING } from "./motion.js";

/** spacer가 한 번에 사라지면 scroll-view가 줄어든 최대 offset으로 바로 clamp되어 Content가 튄다. */
const SPACER_CLOSE_TRANSITION = `height ${KEYBOARD_CLOSE_TIMING}`;
/** `transition` key를 유지해야 다음 닫힘 때 전환으로 다시 바뀐다. */
const SPACER_INSTANT_TRANSITION = "height 0s";

export type KeyboardAvoidingPlatform = Extract<PlatformType, "Android" | "iOS">;

export interface RawKeyboardState {
  visible: boolean;
  height: number;
}

export interface KeyboardOcclusion {
  visible: boolean;
  topInScreenPx: number;
}

export interface ScrollMetrics {
  offsetY: number;
  maxOffsetY: number;
}

export interface RawScrollInfo {
  scrollY?: number;
  scrollRange?: number;
  maxScrollOffset?: number;
  scrollTop?: number;
  scrollHeight?: number;
}

interface SystemInfoLike {
  pixelWidth?: number;
  pixelHeight?: number;
  pixelRatio?: number;
  platform?: string;
}

export interface ScreenSize {
  width: number;
  height: number;
}

/** `boundingClientRect`의 `relativeTo: "screen"` 결과 중 화면 크기를 판단하는 데 쓰는 값이다. */
export interface RootScreenRect extends VerticalRect {
  right?: number;
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value);
}

function normalizeNonNegative(value: number): number {
  return Math.max(0, value);
}

function normalizeRect(value: unknown): VerticalRect | null {
  if (typeof value !== "object" || value === null) return null;

  const rect = value as { top?: unknown; bottom?: unknown };
  if (!isFiniteNumber(rect.top) || !isFiniteNumber(rect.bottom)) return null;

  return {
    top: rect.top,
    bottom: Math.max(rect.top, rect.bottom),
  };
}

export function normalizeScrollMetrics(
  raw: RawScrollInfo,
  platform: KeyboardAvoidingPlatform,
  viewportHeight: number,
): ScrollMetrics | null {
  const offsetY = isFiniteNumber(raw.scrollY)
    ? raw.scrollY
    : isFiniteNumber(raw.scrollTop)
      ? raw.scrollTop
      : null;

  if (offsetY === null) return null;

  const normalizedViewportHeight = normalizeNonNegative(viewportHeight);
  let maxOffsetY: number | null = null;

  if (isFiniteNumber(raw.maxScrollOffset)) {
    maxOffsetY = raw.maxScrollOffset;
  } else if (isFiniteNumber(raw.scrollRange)) {
    maxOffsetY = platform === "iOS" ? raw.scrollRange - normalizedViewportHeight : raw.scrollRange;
  } else if (isFiniteNumber(raw.scrollHeight)) {
    maxOffsetY =
      platform === "iOS" ? raw.scrollHeight - normalizedViewportHeight : raw.scrollHeight;
  }

  if (maxOffsetY === null) return null;

  return {
    offsetY: normalizeNonNegative(offsetY),
    maxOffsetY: normalizeNonNegative(maxOffsetY),
  };
}

/**
 * iOS 키보드가 붙는 화면의 높이다. `SystemInfo`는 실행 중에 바뀌지 않아, 접히는 기기를 펼치거나 회전하면
 * 지금 화면과 다른 크기를 가리킨다. Lynx view가 그 크기를 벗어나면 Lynx view가 닿은 화면 아래쪽을 쓴다.
 */
export function resolveIOSScreenHeight(
  systemScreen: ScreenSize,
  rootRect: RootScreenRect | null,
  epsilon = KEYBOARD_AVOIDANCE_EPSILON_PX,
): number {
  if (
    rootRect !== null &&
    ((rootRect.right !== undefined && rootRect.right > systemScreen.width + epsilon) ||
      rootRect.bottom > systemScreen.height + epsilon)
  ) {
    return rootRect.bottom;
  }

  return systemScreen.height;
}

export function resolveKeyboardOcclusionTop(
  state: RawKeyboardState,
  platform: KeyboardAvoidingPlatform,
  systemScreen: ScreenSize,
  rootRect: RootScreenRect | null,
): number | null {
  if (!state.visible || !isFiniteNumber(state.height) || state.height <= 0) return null;

  if (platform === "Android") {
    return rootRect ? rootRect.bottom - state.height : null;
  }

  const screenHeight = resolveIOSScreenHeight(systemScreen, rootRect);
  return isFiniteNumber(screenHeight) && screenHeight > 0 ? screenHeight - state.height : null;
}

export function getKeyboardAvoidingPlatform(): KeyboardAvoidingPlatform | null {
  const info: unknown = Reflect.get(globalThis, "SystemInfo");
  if (typeof info !== "object" || info === null || !("platform" in info)) return null;

  return info.platform === "Android" || info.platform === "iOS" ? info.platform : null;
}

function getSystemInfo(): {
  platform: KeyboardAvoidingPlatform;
  screen: ScreenSize;
} | null {
  const value = (globalThis as typeof globalThis & { SystemInfo?: SystemInfoLike }).SystemInfo;
  if (value?.platform !== "Android" && value?.platform !== "iOS") return null;
  if (!isFiniteNumber(value.pixelHeight) || !isFiniteNumber(value.pixelRatio)) return null;
  if (value.pixelHeight <= 0 || value.pixelRatio <= 0) return null;

  return {
    platform: value.platform,
    screen: {
      width: isFiniteNumber(value.pixelWidth) ? value.pixelWidth / value.pixelRatio : Infinity,
      height: value.pixelHeight / value.pixelRatio,
    },
  };
}

function normalizeRootScreenRect(value: unknown): RootScreenRect | null {
  const rect = normalizeRect(value);
  if (rect === null) return null;

  const { right } = value as { right?: unknown };
  return isFiniteNumber(right) ? { ...rect, right } : rect;
}

function measureNode(node: NodesRef): Promise<VerticalRect | null> {
  "background only";

  return new Promise((resolve) => {
    try {
      node
        .invoke({
          method: "boundingClientRect",
          params: {
            relativeTo: "screen",
            androidEnableTransformProps: true,
          },
          success: (value) => resolve(normalizeRect(value)),
          fail: () => resolve(null),
        })
        .exec();
    } catch {
      resolve(null);
    }
  });
}

function measureRoot(): Promise<RootScreenRect | null> {
  "background only";

  return new Promise((resolve) => {
    try {
      lynx
        .createSelectorQuery()
        .selectRoot()
        .invoke({
          method: "boundingClientRect",
          params: {
            relativeTo: "screen",
            androidEnableTransformProps: true,
          },
          success: (value) => resolve(normalizeRootScreenRect(value)),
          fail: () => resolve(null),
        })
        .exec();
    } catch {
      resolve(null);
    }
  });
}

function getScrollMetrics(
  node: NodesRef,
  platform: KeyboardAvoidingPlatform,
  viewportHeight: number,
): Promise<ScrollMetrics | null> {
  "background only";

  return new Promise((resolve) => {
    try {
      node
        .invoke({
          method: "getScrollInfo",
          success: (value) => {
            if (typeof value !== "object" || value === null) {
              resolve(null);
              return;
            }

            resolve(normalizeScrollMetrics(value as RawScrollInfo, platform, viewportHeight));
          },
          fail: () => resolve(null),
        })
        .exec();
    } catch {
      resolve(null);
    }
  });
}

export const lynxKeyboardAvoidingNativeDriver: KeyboardAvoidingNativeDriver<NodesRef> = {
  measure: measureNode,
  async resolveKeyboardOcclusion(state) {
    "background only";

    const systemInfo = getSystemInfo();
    if (!systemInfo || !state.visible) return null;

    const rootRect = await measureRoot();
    const topInScreenPx = resolveKeyboardOcclusionTop(
      state,
      systemInfo.platform,
      systemInfo.screen,
      rootRect,
    );

    return topInScreenPx === null
      ? null
      : {
          visible: true,
          topInScreenPx,
        };
  },
  setSpacerHeight(node, height, animated) {
    "background only";

    // 동기 실행 실패는 engine까지 전달한다. engine이 transaction을 중단하되
    // 적용 상태를 확정하지 않아 다음 invalidation에서 재시도할 수 있다.
    node
      .setNativeProps({
        transition: animated ? SPACER_CLOSE_TRANSITION : SPACER_INSTANT_TRANSITION,
        height: `${normalizeNonNegative(height)}px`,
      })
      .exec();
  },
  waitForLayout() {
    "background only";

    return new Promise((resolve) => {
      requestAnimationFrame(() => resolve());
    });
  },
  async getScrollMetrics(node, viewportHeight) {
    "background only";

    const systemInfo = getSystemInfo();
    if (!systemInfo) return null;

    return getScrollMetrics(node, systemInfo.platform, viewportHeight);
  },
  scrollTo(node, offset, smooth) {
    "background only";

    // 동기 실행 실패는 engine의 transaction 경계에서 fail-soft 처리한다.
    node
      .invoke({
        method: "scrollTo",
        params: {
          offset: normalizeNonNegative(offset),
          smooth,
        },
      })
      .exec();
  },
};
