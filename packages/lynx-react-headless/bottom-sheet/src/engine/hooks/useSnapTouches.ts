// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.
// Modified by SEED Design: internalized and adapted to the SEED workspace, let the consumer decide a
// release, and keep the dragged snap point when another one has the same position.
import { useMainThreadRef } from "@lynx-js/react";
import type { MainThreadRef } from "@lynx-js/react";

import type { MotionValue } from "@lynx-js/motion/mini";
import type { MainThread } from "@lynx-js/types";

import {
  clamp,
  findNearestSnap,
  getDefaultRubberBand,
  getMainAxisTouchCoordinate,
  getNextMainAxisOffset,
  resolveSheetSide,
  rubberEffect,
} from "../utils";
import { useDrag } from "./useDrag";
import type { SnappingOptions } from "./useSnap";
import type { SheetGestureOwner } from "../context";
import type { SheetReleaseDecision, SheetReleaseInfo, SheetSide } from "../types";

export interface SnapTouchOptions {
  side?: SheetSide;
  enableRTL?: boolean;
  dragDisabled?: boolean;
  rubberBand?: boolean | number | { coeff?: number; max?: number };
  flingEnabled?: boolean;
  flingDeceleration?: number;
  flingMinVelocity?: number;
  dismissThreshold?: number;
  enableDragToClose?: boolean;
  claimedGestureAngles?: [number, number][];
  resolveRelease?: (info: SheetReleaseInfo) => SheetReleaseDecision;
  /** 진행 중이거나 마지막으로 요청한 snap 목표 index다. */
  snapIndexMTRef: MainThreadRef<number>;
  gestureOwnerMTRef?: MainThreadRef<SheetGestureOwner>;
  yRef: MainThreadRef<MotionValue<number>>;
  viewportSize: number;
  snapOffsets: number[];
  snapPointValues: number[];
  minOffset: number;
  maxOffset: number;
  sheetSizeMTRef: MainThreadRef<number>;
  getResolvedSnapOffsets: () => number[];
  getResolvedSnapPointValues: () => number[];
  onDragStartMT: () => void;
  onDragEndSnapMT: (
    index: number,
    opts?: { animationConfig?: SnappingOptions["animationConfig"] },
  ) => void;
  onDragEndCloseMT: (opts?: { animationConfig?: SnappingOptions["animationConfig"] }) => void;
}

export function useSnapTouches({
  side = "bottom",
  enableRTL = false,
  dragDisabled = false,
  rubberBand,
  flingEnabled = true,
  flingDeceleration = 2000,
  flingMinVelocity = 200,
  dismissThreshold = 0.15,
  enableDragToClose = true,
  yRef,
  viewportSize,
  sheetSizeMTRef,
  getResolvedSnapOffsets,
  claimedGestureAngles,
  resolveRelease,
  snapIndexMTRef,
  gestureOwnerMTRef,
  onDragStartMT,
  onDragEndSnapMT,
  onDragEndCloseMT,
}: SnapTouchOptions) {
  const resolvedSide = resolveSheetSide(side, enableRTL);
  const effectiveRubberBand = rubberBand ?? getDefaultRubberBand(resolvedSide);
  const startTouchMainAxisRef = useMainThreadRef<number>(0);
  const startOffsetRef = useMainThreadRef<number>(0);
  const isDraggingMTRef = useMainThreadRef<boolean>(false);
  const dragStartIndexMTRef = useMainThreadRef<number>(0);

  function handleTouchStartMT(e: MainThread.TouchEvent) {
    "main thread";
    if (dragDisabled) return;
    const offsets = getResolvedSnapOffsets();
    if (offsets.length === 0) return;

    // 시트 드래그인지 확정되기 전에는 터치 시작만으로 진행 중인 애니메이션을 멈추지 않는다.
    startTouchMainAxisRef.current = getMainAxisTouchCoordinate(resolvedSide, e.detail);
    startOffsetRef.current = yRef.current.get();
  }

  function handleFirstMoveMT() {
    "main thread";
    if (dragDisabled) return;
    const offsets = getResolvedSnapOffsets();
    if (offsets.length === 0) return;

    isDraggingMTRef.current = true;
    dragStartIndexMTRef.current = snapIndexMTRef.current;

    onDragStartMT();
  }

  function handleTouchMoveMT(e: MainThread.TouchEvent) {
    "main thread";
    if (dragDisabled) return;
    const offsets = getResolvedSnapOffsets();
    if (offsets.length === 0) return;
    const delta =
      getMainAxisTouchCoordinate(resolvedSide, e.detail) - startTouchMainAxisRef.current;
    let next = getNextMainAxisOffset(resolvedSide, startOffsetRef.current, delta);

    const validOffsets = offsets.filter((o) => o !== -1);
    const min = validOffsets.length > 0 ? Math.min(...validOffsets) : 0;
    const maxSnap = validOffsets.length > 0 ? Math.max(...validOffsets) : 0;
    const max = clamp(maxSnap, Math.max(sheetSizeMTRef.current, maxSnap));

    // 내용 높이보다 스냅 지점이 클 수 있으므로 러버밴드 범위는 최대 스냅 offset을 기준으로 한다.
    const {
      enabled,
      coeff,
      max: rubberMax,
    } = getRubberBandConfig(effectiveRubberBand, viewportSize, max);

    if (next > max) {
      next = enabled ? max + rubberEffect(next - max, rubberMax, coeff) : max;
    }
    if (next < min && !enableDragToClose) {
      next = enabled ? min + rubberEffect(next - min, rubberMax, coeff) : min;
    }

    yRef.current.set(next);
  }

  /** 내용이 작아 같은 위치가 된 snap 지점 중 하나를 골랐으면 드래그를 시작한 목표를 유지한다. */
  function keepStartSnapOnTieMT(index: number) {
    "main thread";
    const offsets = getResolvedSnapOffsets();
    const start = dragStartIndexMTRef.current;
    if (start < 0 || start >= offsets.length) return index;
    return offsets[start] === offsets[index] ? start : index;
  }

  function handleTouchEndMT(_e: MainThread.TouchEvent, canceled: boolean) {
    "main thread";
    if (!isDraggingMTRef.current) return;
    isDraggingMTRef.current = false;

    if (dragDisabled) return;
    const offsets = getResolvedSnapOffsets();
    if (offsets.length === 0) return;
    const current = yRef.current.get();
    const velocity = yRef.current.getVelocity();

    const decision = resolveRelease?.({
      index: dragStartIndexMTRef.current,
      offset: current,
      delta: current - startOffsetRef.current,
      velocity,
      canceled,
    });
    if (decision) {
      if ("close" in decision) onDragEndCloseMT();
      else onDragEndSnapMT(decision.snap);
      return;
    }

    const validOffsets = offsets.filter((o) => o !== -1);
    const min = validOffsets.length > 0 ? Math.min(...validOffsets) : 0;
    const closed = 0;
    const dismissLine = Math.max(min - dismissThreshold * viewportSize, closed);

    if (enableDragToClose && current <= dismissLine) {
      onDragEndCloseMT();
      return;
    }

    const { index } = findNearestSnap(
      current,
      offsets,
      Math.max(sheetSizeMTRef.current, Math.max(...validOffsets, 0)),
    );
    if (flingEnabled && Math.abs(velocity) >= flingMinVelocity) {
      const travel = (Math.abs(velocity) * Math.abs(velocity)) / (2 * flingDeceleration);
      let projected = current + Math.sign(velocity) * travel;
      const min2 = 0;
      const maxSnap = validOffsets.length > 0 ? Math.max(...validOffsets) : 0;
      const max2 = clamp(maxSnap, Math.max(sheetSizeMTRef.current, maxSnap));

      if (projected < min2) projected = min2;
      if (projected > max2) projected = max2;

      const candidates = enableDragToClose ? [...offsets, closed] : offsets;

      const n = findNearestSnap(projected, candidates, Math.max(sheetSizeMTRef.current, maxSnap));
      if (n.value === closed) {
        onDragEndCloseMT();
      } else {
        onDragEndSnapMT(keepStartSnapOnTieMT(n.index));
      }
    } else {
      onDragEndSnapMT(keepStartSnapOnTieMT(index));
    }
  }

  const {
    handleTouchStartMT: handleTouchStartW,
    handleTouchMoveMT: handleTouchMoveW,
    handleTouchEndMT: handleTouchEndW,
    handleTouchCancelMT: handleTouchCancelW,
  } = useDrag({
    side,
    enableRTL,
    claimedGestureAngles,
    gestureOwnerMTRef,
    onStartMT: handleTouchStartMT,
    onFirstMoveMT: handleFirstMoveMT,
    onMoveMT: handleTouchMoveMT,
    onEndMT: handleTouchEndMT,
  });

  return {
    handleTouchStartMT: handleTouchStartW,
    handleTouchMoveMT: handleTouchMoveW,
    handleTouchEndMT: handleTouchEndW,
    handleTouchCancelMT: handleTouchCancelW,
  };
}

function getRubberBandConfig(
  rubberBand: SnapTouchOptions["rubberBand"],
  viewportSize: number,
  sheetSize: number,
) {
  "main thread";
  const enabled = rubberBand !== false;
  if (!enabled) {
    return { enabled, coeff: 0, max: 0 };
  }

  const coeff =
    typeof rubberBand === "number"
      ? rubberBand
      : typeof rubberBand === "object"
        ? (rubberBand.coeff ?? 0.5)
        : 0.5;

  const defaultMax = Math.max(0, Math.min(80, viewportSize - sheetSize));

  const max = typeof rubberBand === "object" ? (rubberBand.max ?? defaultMax) : defaultMax;

  return { enabled, coeff, max };
}
