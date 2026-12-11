// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.
// Modified by SEED Design: internalized and adapted to the SEED workspace, let the consumer decide a
// release, keep the dragged snap point when another one has the same position, wait for a child
// that owns the gesture, report canceled gestures, and move the drag math to the headless-core
// sheet drag session.
import { useMainThreadRef } from "@lynx-js/react";
import type { MainThreadRef } from "@lynx-js/react";

import type { MotionValue } from "@lynx-js/motion/mini";
import type { MainThread } from "@lynx-js/types";
import { createSheetDrag, stepSheetDrag } from "@seed-design/headless-core" with {
  runtime: "shared",
};
import type { SheetDragConfig, SheetDragInput, SheetDragSession } from "@seed-design/headless-core";

import { getDefaultClaimedGestureAngles, getDefaultRubberBand, resolveSheetSide } from "../utils";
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
  /** 자식이 이 제스처의 주인을 정하는 ref다. `pending`·`child`인 동안 claim하지 않는다. */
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
  const claimedAngles = claimedGestureAngles ?? getDefaultClaimedGestureAngles(resolvedSide);
  const session = useMainThreadRef<SheetDragSession | null>(null);

  function drag(): SheetDragSession {
    "main thread";
    if (!session.current) session.current = createSheetDrag();
    return session.current;
  }

  function config(): SheetDragConfig {
    "main thread";
    return {
      side: resolvedSide,
      claimedAngles,
      disabled: dragDisabled,
      snapOffsets: getResolvedSnapOffsets(),
      snapIndex: snapIndexMTRef.current,
      sheetSize: sheetSizeMTRef.current,
      viewportSize,
      rubberBand: effectiveRubberBand,
      enableDragToClose,
      dismissThreshold,
      flingEnabled,
      flingDeceleration,
      flingMinVelocity,
      resolveRelease,
    };
  }

  function send(input: SheetDragInput) {
    "main thread";

    for (const effect of stepSheetDrag(drag(), config(), input)) {
      switch (effect.type) {
        case "dragStart":
          onDragStartMT();
          break;
        case "offset":
          yRef.current.set(effect.offset);
          break;
        case "snap":
          onDragEndSnapMT(effect.index);
          break;
        case "close":
          onDragEndCloseMT();
          break;
      }
    }
  }

  function handleTouchStartMT(event: MainThread.TouchEvent) {
    "main thread";
    // Starting a touch does not stop a running animation until the touch drags the sheet.
    send({ type: "start", x: event.detail.x, y: event.detail.y, offset: yRef.current.get() });
  }

  function handleTouchMoveMT(event: MainThread.TouchEvent) {
    "main thread";
    // A child's touchmove bubbles here first and decides the owner.
    const owner = gestureOwnerMTRef?.current ?? "none";
    send({ type: "move", x: event.detail.x, y: event.detail.y, owner });
  }

  function finish(canceled: boolean) {
    "main thread";
    send({
      type: "end",
      offset: yRef.current.get(),
      velocity: yRef.current.getVelocity(),
      canceled,
    });

    if (gestureOwnerMTRef) gestureOwnerMTRef.current = "none";
  }

  function handleTouchEndMT() {
    "main thread";
    finish(false);
  }

  function handleTouchCancelMT() {
    "main thread";
    finish(true);
  }

  return {
    handleTouchStartMT,
    handleTouchMoveMT,
    handleTouchEndMT,
    handleTouchCancelMT,
  };
}
