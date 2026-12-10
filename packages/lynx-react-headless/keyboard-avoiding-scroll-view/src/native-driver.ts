import type { NodesRef, PlatformType } from "@lynx-js/types";

import type { KeyboardAvoidingNativeDriver } from "./engine.js";
import type { VerticalRect } from "./geometry.js";
import { KEYBOARD_CLOSE_TIMING } from "./motion.js";

/**
 * If the spacer disappears at once, scroll-view clamps immediately to the reduced max offset and
 * Content jumps.
 */
const SPACER_CLOSE_TRANSITION = `height ${KEYBOARD_CLOSE_TIMING}`;
/** The `transition` key must stay so it switches back to a transition on the next close. */
const SPACER_INSTANT_TRANSITION = "height 0s";

/** @internal */
export type KeyboardAvoidingPlatform = Extract<PlatformType, "Android" | "iOS">;

/** @internal */
export interface RawKeyboardState {
  visible: boolean;
  height: number;
}

/** @internal */
export interface KeyboardOcclusion {
  visible: boolean;
  topInScreenPx: number;
}

/** @internal */
export interface ScrollMetrics {
  offsetY: number;
  maxOffsetY: number;
}

/** @internal */
export interface RawScrollInfo {
  scrollY?: number;
  scrollRange?: number;
  maxScrollOffset?: number;
  scrollTop?: number;
  scrollHeight?: number;
}

interface SystemInfoLike {
  pixelHeight?: number;
  pixelRatio?: number;
  platform?: string;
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

/** @internal */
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

/** @internal */
export function resolveKeyboardOcclusionTop(
  state: RawKeyboardState,
  platform: KeyboardAvoidingPlatform,
  screenHeight: number,
  rootRect: VerticalRect | null,
): number | null {
  if (!state.visible || !isFiniteNumber(state.height) || state.height <= 0) return null;

  if (platform === "Android") {
    return rootRect ? rootRect.bottom - state.height : null;
  }

  return isFiniteNumber(screenHeight) && screenHeight > 0 ? screenHeight - state.height : null;
}

/** @internal */
export function getKeyboardAvoidingPlatform(): KeyboardAvoidingPlatform | null {
  const info: unknown = Reflect.get(globalThis, "SystemInfo");
  if (typeof info !== "object" || info === null || !("platform" in info)) return null;

  return info.platform === "Android" || info.platform === "iOS" ? info.platform : null;
}

function getSystemInfo(): {
  platform: KeyboardAvoidingPlatform;
  screenHeight: number;
} | null {
  const value = (globalThis as typeof globalThis & { SystemInfo?: SystemInfoLike }).SystemInfo;
  if (value?.platform !== "Android" && value?.platform !== "iOS") return null;
  if (!isFiniteNumber(value.pixelHeight) || !isFiniteNumber(value.pixelRatio)) return null;
  if (value.pixelHeight <= 0 || value.pixelRatio <= 0) return null;

  return {
    platform: value.platform,
    screenHeight: value.pixelHeight / value.pixelRatio,
  };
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

function measureRoot(): Promise<VerticalRect | null> {
  "background only";

  try {
    return measureNode(lynx.createSelectorQuery().selectRoot());
  } catch {
    return Promise.resolve(null);
  }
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

/** @internal */
export const lynxKeyboardAvoidingNativeDriver: KeyboardAvoidingNativeDriver<NodesRef> = {
  measure: measureNode,
  async resolveKeyboardOcclusion(state) {
    "background only";

    const systemInfo = getSystemInfo();
    if (!systemInfo || !state.visible) return null;

    const rootRect = systemInfo.platform === "Android" ? await measureRoot() : null;

    const topInScreenPx = resolveKeyboardOcclusionTop(
      state,
      systemInfo.platform,
      systemInfo.screenHeight,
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

    // Synchronous execution failures propagate to the engine. The engine aborts the transaction
    // without committing the applied state, so it can retry on the next invalidation.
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

    // Synchronous execution failures fail soft at the engine's transaction boundary.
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
