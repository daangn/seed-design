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
 * 한 제스처를 누가 처리하는지다. 시트 안의 자식(스크롤 목록, 드래그 금지 영역)이 터치 버블에서 시트보다 먼저 정한다.
 * - `none`: 자식이 관여하지 않았다. 시트가 평소대로 판정한다.
 * - `block`: 드래그 금지 영역이다. 시트는 이 제스처를 받지 않는다.
 * - `pending`: 스크롤 목록이 아직 정하지 않았다. 완전히 열린 시트는 정해질 때까지 받지 않는다.
 * - `child`: 스크롤 목록이 가졌다. 완전히 열린 세로 시트는 이 제스처를 받지 않는다.
 * - `sheet`: 자식이 시트에 넘겼다. 시트가 평소대로 판정한다.
 * 제스처가 끝나면 `none`으로 돌린다.
 */
export type SheetGestureOwner = "none" | "block" | "pending" | "child" | "sheet";

export interface SheetDragContextValue {
  /** SheetContent 안에서만 있다. */
  gestureOwnerMTRef?: MainThreadRef<SheetGestureOwner>;
  /** 시트 내용에 touch 핸들러가 없다. 자식이 정한 제스처는 자식이 바깥 시트로 전파되지 않게 막는다. */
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
