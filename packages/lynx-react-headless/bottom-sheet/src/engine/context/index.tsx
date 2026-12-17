// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.
// Modified by SEED Design: internalized and adapted to the SEED workspace.

import { createContext, useContext } from "@lynx-js/react";
import type { MainThreadRef, Context } from "@lynx-js/react";

import { noop } from "@lynx-js/lynx-ui-common";
import type { PresenceState } from "@lynx-js/lynx-ui-presence";
import type { MotionValue } from "@lynx-js/motion/mini";
import type { MainThread } from "@lynx-js/types";

import type {
  SheetReleaseDecision,
  SheetReleaseInfo,
  SheetSide,
  SheetSnapPoint,
  SheetTransition,
} from "../types";
import type { SheetResolvedSide } from "../utils";

export interface SheetMethods {
  snapTo: (
    index: number,
    opts?: {
      animate?: boolean;
      snapAnimation?: SheetTransition;
      isEntry?: boolean;
    },
  ) => void;
  expand: (opts?: { animate?: boolean; snapAnimation?: SheetTransition }) => void;
  collapse: (opts?: { animate?: boolean; snapAnimation?: SheetTransition }) => void;
  close: (opts?: { animate?: boolean; snapAnimation?: SheetTransition }) => void;
  show: (opts?: { animate?: boolean; snapAnimation?: SheetTransition }) => void;
}

/** Positioner 레이어를 측정한 크기(px)다. 측정 전이나 레이어가 mount되지 않은 동안 축 값이 비어 있다. */
export interface SheetLayerSize {
  width?: number;
  height?: number;
}

export interface SheetContextValue {
  show: boolean;
  forceMount: boolean;
  mounted: boolean;
  onUnmount: () => void;
  setUncontrolledShow: (prop: boolean) => void;
  onOpen?: () => void;
  onClose?: () => void;
  onShowChange?: (show: boolean) => void;
  sheetProgress: MainThreadRef<MotionValue<number>>;
  registerMethods: (methods: SheetMethods | null) => void;
  snapPoints?: SheetSnapPoint[];
  initialSnap?: number;
  onSnapChange?: (index: number, value: number) => void;
  onActiveSnapChange?: (index: number, value: number) => void;
  fadeFromIndex?: number;
  side: SheetSide;
  enableRTL: boolean;
  resolvedSide: SheetResolvedSide;
  /** 사용자가 넘긴 값, 없으면 측정한 레이어 크기다. */
  screenHeight?: number;
  screenWidth?: number;
  layerSize: SheetLayerSize;
  /** SheetView가 레이어의 한 축 측정값을 알린다. `undefined`이면 그 축의 값을 지운다. */
  setLayerSize: (axis: keyof SheetLayerSize, size: number | undefined) => void;
  dragDisabled?: boolean;
  closeThreshold?: number;
  handleOnly?: boolean;
  enableDragToClose?: boolean;
  snapToSequentialPoint?: boolean;
  resolveRelease?: (info: SheetReleaseInfo) => SheetReleaseDecision;
  onPositionChange?: (position: number) => void;
  presenceStateMTRef?: MainThreadRef<PresenceState>;
}

/**
 * Tracks who owns the current gesture; descendants (scroll lists, no-drag regions) set it during
 * touch bubbling before the sheet handler runs, and reset it to `none` when the gesture ends.
 * - `none`: unclaimed; the sheet decides normally.
 * - `block`: no-drag region; the sheet never drags.
 * - `pending`: a scroll list is still deciding; a fully open sheet waits.
 * - `child`: a scroll list owns the gesture; a fully open vertical sheet ignores it.
 * - `sheet`: a descendant handed the gesture to the sheet.
 */
export type SheetGestureOwner = "none" | "block" | "pending" | "child" | "sheet";

export interface SheetDragContextValue {
  /** Only defined inside `SheetContent`. */
  gestureOwnerMTRef?: MainThreadRef<SheetGestureOwner>;
  /** No touch handler is attached to sheet content, so descendants must stop propagation to outer sheets. */
  handleOnly?: boolean;
  dragHandlers: {
    handleTouchStartMT: (e: MainThread.TouchEvent) => void;
    handleTouchMoveMT: (e: MainThread.TouchEvent) => void;
    handleTouchEndMT: (e: MainThread.TouchEvent) => void;
    handleTouchCancelMT: (e: MainThread.TouchEvent) => void;
  };
}

// @ts-expect-error TS2345: upstream 기본값에는 sheetProgress가 없으며 실제 MotionValue ref는 SheetRoot의 Provider에서 제공한다.
export const SheetContext: Context<SheetContextValue> = createContext<SheetContextValue>({
  show: false,
  forceMount: false,
  mounted: false,
  side: "bottom",
  enableRTL: false,
  resolvedSide: "bottom",
  layerSize: {},
  setLayerSize: noop,
  onUnmount: noop,
  setUncontrolledShow: noop,
  registerMethods: noop,
});

/** SheetView가 쓰는 mount 상태다. `show`는 넣지 않는다. */
export type SheetLayerStateValue = Pick<SheetContextValue, "mounted" | "forceMount">;

/** Backdrop·레이어 view가 쓰는 값이다. SheetRoot가 사는 동안 바뀌지 않는다. */
export type SheetControlsValue = Pick<
  SheetContextValue,
  | "sheetProgress"
  | "setUncontrolledShow"
  | "onShowChange"
  | "presenceStateMTRef"
  | "enableRTL"
  | "setLayerSize"
>;

// 전체 context를 구독하면 `show`·레이어 크기가 바뀔 때마다 쓰지 않는 부품도 따로 commit한다.
export const SheetLayerStateContext: Context<SheetLayerStateValue> =
  createContext<SheetLayerStateValue>({ mounted: false, forceMount: false });

// @ts-expect-error TS2345: 실제 sheetProgress는 SheetRoot의 Provider에서 제공한다.
export const SheetControlsContext: Context<SheetControlsValue> = createContext<SheetControlsValue>({
  enableRTL: false,
  setLayerSize: noop,
  setUncontrolledShow: noop,
});

export function useSheetLayerState(): SheetLayerStateValue {
  return useContext(SheetLayerStateContext);
}

export function useSheetControls(): SheetControlsValue {
  return useContext(SheetControlsContext);
}

export function useSheetContext() {
  const context = useContext(SheetContext);
  if (!context) {
    throw new Error("SheetRoot should be placed at the root of the component tree");
  }
  return context;
}

export const SheetDragContext: Context<SheetDragContextValue> =
  // @ts-expect-error TS2345: upstream의 빈 기본값을 유지한다. 필수 dragHandlers는 SheetContent의 Provider에서 제공한다.
  createContext<SheetDragContextValue>({});

export function useSheetDragContext() {
  return useContext(SheetDragContext);
}
