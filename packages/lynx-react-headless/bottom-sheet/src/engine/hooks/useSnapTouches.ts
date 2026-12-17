// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.
// Modified by SEED Design: internalized and adapted to the SEED workspace, let the consumer decide a
// release, keep the dragged snap point when another one has the same position, wait for a child
// that owns the gesture, report canceled gestures, and drag via `@seed-design/domain/sheet-drag`
// that follows the web Drawer rules.
import { useMainThreadRef } from "@lynx-js/react";
import type { MainThreadRef } from "@lynx-js/react";

import type { MotionValue } from "@lynx-js/motion/mini";
import type { MainThread } from "@lynx-js/types";
import {
  SHEET_CLOSE_THRESHOLD,
  SHEET_SCROLL_LOCK_TIMEOUT,
  createSheetDrag,
  stepSheetDrag,
} from "@seed-design/domain/sheet-drag" with { runtime: "shared" };
import type {
  SheetDragConfig,
  SheetDragInput,
  SheetDragSession,
} from "@seed-design/domain/sheet-drag";

import { resolveSheetSide } from "../utils";
import type { SnappingOptions } from "./useSnap";
import type { SheetGestureOwner } from "../context";
import type { SheetReleaseDecision, SheetReleaseInfo, SheetSide } from "../types";

export interface SnapTouchOptions {
  side?: SheetSide;
  enableRTL?: boolean;
  dragDisabled?: boolean;
  closeThreshold?: number;
  /** Touch handler is attached only to the handle, so skip direction checks. */
  handleOnly?: boolean;
  enableDragToClose?: boolean;
  snapToSequentialPoint?: boolean;
  resolveRelease?: (info: SheetReleaseInfo) => SheetReleaseDecision;
  /** Active or last requested snap target index. */
  snapIndexMTRef: MainThreadRef<number>;
  /** Ref through which child gestures claim ownership. */
  gestureOwnerMTRef?: MainThreadRef<SheetGestureOwner>;
  /** Main-thread `Date.now()` when the sheet started opening or snapped to its highest point. */
  openedAtMTRef: MainThreadRef<number | null>;
  yRef: MainThreadRef<MotionValue<number>>;
  viewportSize: number;
  sheetSizeMTRef: MainThreadRef<number>;
  getResolvedSnapOffsets: () => number[];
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
  closeThreshold = SHEET_CLOSE_THRESHOLD,
  handleOnly = false,
  enableDragToClose = true,
  snapToSequentialPoint = false,
  yRef,
  viewportSize,
  sheetSizeMTRef,
  getResolvedSnapOffsets,
  resolveRelease,
  snapIndexMTRef,
  gestureOwnerMTRef,
  openedAtMTRef,
  onDragStartMT,
  onDragEndSnapMT,
  onDragEndCloseMT,
}: SnapTouchOptions) {
  const resolvedSide = resolveSheetSide(side, enableRTL);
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
      disabled: dragDisabled,
      snapOffsets: getResolvedSnapOffsets(),
      snapIndex: snapIndexMTRef.current,
      sheetSize: sheetSizeMTRef.current,
      viewportSize,
      closable: enableDragToClose,
      closeThreshold,
      sequential: snapToSequentialPoint,
      scrollLockTimeout: SHEET_SCROLL_LOCK_TIMEOUT,
      openedAt: openedAtMTRef.current,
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
    // Starting a touch does not stop a running animation until the touch drags the sheet, which then
    // moves from where it is drawn.
    const offset = yRef.current.get();
    send({
      type: "start",
      x: event.detail.x,
      y: event.detail.y,
      time: Date.now(),
      offset,
      drawnOffset: offset,
      pointer: "touch",
      handle: handleOnly,
    });
  }

  function handleTouchMoveMT(event: MainThread.TouchEvent) {
    "main thread";
    // A child's touchmove bubbles here first and decides the owner. A gesture a child of this sheet
    // has claimed stays in this sheet, so it never drags an outer sheet.
    const owner = gestureOwnerMTRef?.current ?? "none";
    if (owner !== "none") event.stopPropagation();
    send({ type: "move", x: event.detail.x, y: event.detail.y, time: Date.now(), owner });
  }

  function finish(canceled: boolean) {
    "main thread";
    send({ type: "end", time: Date.now(), canceled });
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
