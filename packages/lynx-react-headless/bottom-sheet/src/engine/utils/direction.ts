// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.
// Modified by SEED Design: internalized and adapted to the SEED workspace, and resolve ranged fit
// snap points.
import type { MainThread } from "@lynx-js/types";

import type { SheetSide, SheetSnapPoint } from "../types";

export type SheetResolvedSide = "top" | "bottom" | "left" | "right";

/** `'fit'`과 `{ fit: true }`를 모두 fit 지점으로 본다. */
export function isFitSnapPoint(value: SheetSnapPoint): boolean {
  return typeof value === "object" || String(value).trim() === "fit";
}

/** 비율 값이 있어 화면 크기를 알아야 계산할 수 있는지 확인한다. 범위가 있는 fit의 `min`·`max`도 포함한다. */
export function needsViewportSize(value: SheetSnapPoint): boolean {
  if (typeof value === "object") {
    return [value.min, value.max].some((v) => v !== undefined && String(v).trim().endsWith("%"));
  }
  return String(value).trim().endsWith("%");
}

/** 범위가 있는 fit 지점의 px 범위. 범위가 없는 fit과 fit이 아닌 지점은 `undefined`다. */
export interface FitSizeRange {
  min: number;
  max?: number;
}

export function getFitSizeRange(
  value: SheetSnapPoint,
  viewportSize: number,
): FitSizeRange | undefined {
  if (typeof value !== "object") return undefined;
  return {
    min: value.min === undefined ? 0 : toPxJS(value.min, viewportSize),
    ...(value.max === undefined ? {} : { max: toPxJS(value.max, viewportSize) }),
  };
}

/** 측정한 내용 크기를 fit 지점의 범위로 맞춘다. */
export function resolveFitSize(fitSize: number, range: FitSizeRange | undefined): number {
  "main thread";
  if (!range) return fitSize;
  const atLeastMin = Math.max(fitSize, range.min);
  return range.max === undefined
    ? atLeastMin
    : Math.min(atLeastMin, Math.max(range.max, range.min));
}

export function toPxJS(value: SheetSnapPoint, viewportSize: number): number {
  if (typeof value === "number") return value;
  if (typeof value === "object") return -1;
  const s = String(value).trim();
  if (s === "fit") return -1;
  const m = /^\d+(?:\.\d+)?%$/.exec(s);
  if (m) {
    return (Number.parseFloat(m[0]) / 100) * viewportSize;
  }
  const px = /^\d+(?:\.\d+)?px$/.exec(s);
  if (px) {
    return Number.parseFloat(px[0]);
  }
  const num = /^\d+(?:\.\d+)?$/.exec(s);
  if (num) {
    return Number.parseFloat(num[0]);
  }
  throw new Error(`[Sheet] Invalid snap point: ${value}`);
}

const DEFAULT_VERTICAL_CLAIMED_GESTURE_ANGLES: [number, number][] = [
  [-134, -46],
  [46, 134],
];

const DEFAULT_HORIZONTAL_CLAIMED_GESTURE_ANGLES: [number, number][] = [
  [-45, 45],
  [135, -135],
];

export function getDefaultClaimedGestureAngles(side: SheetResolvedSide): [number, number][] {
  return side === "top" || side === "bottom"
    ? DEFAULT_VERTICAL_CLAIMED_GESTURE_ANGLES
    : DEFAULT_HORIZONTAL_CLAIMED_GESTURE_ANGLES;
}

export function resolveSheetSide(side: SheetSide, enableRTL = false): SheetResolvedSide {
  if (side === "start") {
    return enableRTL ? "right" : "left";
  }
  if (side === "end") {
    return enableRTL ? "left" : "right";
  }
  return side;
}

export function isHorizontalSide(side: SheetResolvedSide) {
  "main thread";
  return side === "left" || side === "right";
}

export function getDefaultRubberBand(side: SheetResolvedSide) {
  return side !== "left" && side !== "right";
}

export function getMainAxisSize(
  side: SheetResolvedSide,
  dimensions: { screenHeight: number; screenWidth: number },
) {
  return side === "left" || side === "right" ? dimensions.screenWidth : dimensions.screenHeight;
}

export function getMainAxisLayoutSize(
  side: SheetResolvedSide,
  event: {
    detail?: { height?: number; width?: number };
    params?: { height?: number; width?: number };
  },
) {
  "main thread";
  return isHorizontalSide(side)
    ? (event.detail?.width ?? event.params?.width ?? 0)
    : (event.detail?.height ?? event.params?.height ?? 0);
}

export function getMaxSnapSize(snapPoints: number[], fitSize = 0) {
  let max = fitSize;
  for (const snapPoint of snapPoints) {
    const value = snapPoint === -1 ? fitSize : snapPoint;
    if (value > max) {
      max = value;
    }
  }
  return max;
}

export function getMainAxisTouchCoordinate(
  side: SheetResolvedSide,
  detail: Pick<MainThread.TouchEvent["detail"], "x" | "y">,
) {
  "main thread";
  return isHorizontalSide(side) ? detail.x : detail.y;
}

export function getNextMainAxisOffset(side: SheetResolvedSide, startOffset: number, delta: number) {
  "main thread";
  if (side === "top" || side === "left") {
    return startOffset + delta;
  }
  return startOffset - delta;
}

export function getSheetTransform(side: SheetResolvedSide, value: number) {
  "main thread";
  if (side === "bottom") {
    return `translate(0px, ${-value}px)`;
  }
  if (side === "top") {
    return `translate(0px, ${value}px)`;
  }
  if (side === "left") {
    return `translate(${value}px, 0px)`;
  }
  return `translate(${-value}px, 0px)`;
}
