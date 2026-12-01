// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.
// Modified by SEED Design: internalized and adapted to the SEED workspace, report canceled gestures,
// and wait for a child that owns the gesture.
import { useMainThreadRef } from "@lynx-js/react";
import type { MainThreadRef } from "@lynx-js/react";

import type { MainThread } from "@lynx-js/types";

import type { SheetGestureOwner } from "../context";
import type { SheetSide } from "../types";
import { getDefaultClaimedGestureAngles, resolveSheetSide } from "../utils";

const GESTURE_THRESHOLD = 8;

export interface UseDragOptions {
  side?: SheetSide;
  enableRTL?: boolean;
  claimedGestureAngles?: [number, number][];
  /** 자식이 이 제스처의 주인을 정하는 ref다. `pending`·`child`인 동안 claim하지 않는다. */
  gestureOwnerMTRef?: MainThreadRef<SheetGestureOwner>;
  onStartMT?: (e: MainThread.TouchEvent) => void;
  onFirstMoveMT?: (e: MainThread.TouchEvent) => void;
  onMoveMT: (e: MainThread.TouchEvent) => void;
  /** `canceled`는 touchcancel로 끝났을 때 true다. */
  onEndMT: (e: MainThread.TouchEvent, canceled: boolean) => void;
}

function isAngleInRanges(angle: number, ranges: [number, number][]) {
  "main thread";
  return ranges.some(([start, end]) => {
    if (start <= end) {
      return angle >= start && angle <= end;
    }
    return angle >= start || angle <= end;
  });
}

export function useDrag({
  side = "bottom",
  enableRTL = false,
  claimedGestureAngles = getDefaultClaimedGestureAngles(resolveSheetSide(side, enableRTL)),
  gestureOwnerMTRef,
  onStartMT,
  onFirstMoveMT,
  onMoveMT,
  onEndMT,
}: UseDragOptions) {
  const gestureLockedMTRef = useMainThreadRef<boolean>(false);
  const isMainAxisLockedMTRef = useMainThreadRef<boolean>(false);
  const touchStartMTRef = useMainThreadRef<{ x: number; y: number }>({
    x: 0,
    y: 0,
  });

  function handleTouchStartMT(event: MainThread.TouchEvent) {
    "main thread";
    touchStartMTRef.current = {
      x: event.detail.x,
      y: event.detail.y,
    };
    gestureLockedMTRef.current = false;
    isMainAxisLockedMTRef.current = false;
    onStartMT?.(event);
  }

  function handleTouchMoveMT(event: MainThread.TouchEvent) {
    "main thread";

    if (isMainAxisLockedMTRef.current) {
      return;
    }
    // 자식의 touchmove가 버블로 먼저 와서 주인을 정한다. 정해지기 전이나 자식이 가진 제스처는 거리와 관계없이 받지 않는다.
    const owner = gestureOwnerMTRef?.current;
    if (!gestureLockedMTRef.current && (owner === "pending" || owner === "child")) {
      return;
    }

    const deltaX = event.detail.x - touchStartMTRef.current.x;
    const deltaY = event.detail.y - touchStartMTRef.current.y;
    const displacement = Math.sqrt(deltaX * deltaX + deltaY * deltaY);

    if (!gestureLockedMTRef.current && displacement > GESTURE_THRESHOLD) {
      const angle = (Math.atan2(deltaY, deltaX) * 180) / Math.PI;

      if (isAngleInRanges(angle, claimedGestureAngles)) {
        gestureLockedMTRef.current = true;
        onFirstMoveMT?.(event);
      } else {
        isMainAxisLockedMTRef.current = true;
        gestureLockedMTRef.current = true;
        return;
      }
    }

    if (gestureLockedMTRef.current && !isMainAxisLockedMTRef.current) {
      onMoveMT(event);
    }
  }

  function finishGestureMT(event: MainThread.TouchEvent, canceled: boolean) {
    "main thread";
    if (!isMainAxisLockedMTRef.current) {
      onEndMT(event, canceled);
    }
    gestureLockedMTRef.current = false;
    isMainAxisLockedMTRef.current = false;
    if (gestureOwnerMTRef) gestureOwnerMTRef.current = "none";
  }

  function handleTouchEndMT(event: MainThread.TouchEvent) {
    "main thread";
    finishGestureMT(event, false);
  }

  function handleTouchCancelMT(event: MainThread.TouchEvent) {
    "main thread";
    finishGestureMT(event, true);
  }

  return {
    handleTouchStartMT,
    handleTouchMoveMT,
    handleTouchEndMT,
    handleTouchCancelMT,
  };
}
