import type { ReactElement } from "@lynx-js/react";
// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.
// Modified by SEED Design: adapt style typing, finish canceled drags, and keep the position across
// layer-size style updates, and share the gesture owner, release options and ranged fit sizes with
// its children.

import { runOnMainThread, useEffect, useMainThreadRef, useMemo, useRef } from "@lynx-js/react";

import { useMemoizedFn } from "@lynx-js/lynx-ui-common";

import { SheetDragContext, useSheetContext } from "../context";
import type { SheetGestureOwner } from "../context";
import { useSnap, useSnapTouches } from "../hooks";
import type { SheetContentProps, SheetSnapPoint, SheetTransition } from "../types";
import { getDefaultRubberBand, isFitSnapPoint, needsViewportSize } from "../utils";

const DEFAULT_SNAP_POINTS: SheetSnapPoint[] = ["fit"];
const DEFAULT_TRANSITION: SheetTransition = {
  type: "spring",
  stiffness: 200,
  damping: 60,
};

export function SheetContent(props: SheetContentProps): ReactElement {
  const {
    snapAnimation = DEFAULT_TRANSITION,
    children,
    enterAnimation,
    exitAnimation,
    className,
    style,
    innerClassName,
    innerStyle,
    ...rest
  } = props;

  const {
    sheetProgress,
    registerMethods,
    snapPoints = DEFAULT_SNAP_POINTS,
    initialSnap = 0,
    side,
    enableRTL,
    resolvedSide,
    rubberBand,
    dragDisabled = false,
    dismissThreshold = 0.15,
    handleOnly,
    enableDragToClose = true,
    flingEnabled = true,
    resolveRelease,
    onPositionChange,
    screenHeight,
    screenWidth,
    layerSize,
    onSnapChange,
    onActiveSnapChange,
    fadeFromIndex,
    onShowChange,
    claimedGestureAngles,
    presenceStateMTRef,
    onUnmount,
    onOpen,
    onClose,
    show: showFromContext,
  } = useSheetContext();
  const isHorizontal = resolvedSide === "left" || resolvedSide === "right";
  const isTop = resolvedSide === "top";
  // % snap point는 레이어 크기 없이 계산할 수 없으므로, 크기를 받기 전 진입은 fit처럼 대기시킨다.
  const waitForViewport =
    (isHorizontal ? screenWidth : screenHeight) === undefined && snapPoints.some(needsViewportSize);
  const effectiveRubberBand = rubberBand ?? getDefaultRubberBand(resolvedSide);

  // 컨트롤러가 반영한 상태를 외부 변경으로 다시 처리하면 진입·닫기 애니메이션이 중복 실행된다.
  const isInternalChangeRef = useRef(false);

  const handleBeforeDismiss = useMemoizedFn(() => {
    isInternalChangeRef.current = true;
    onShowChange?.(false);
  });

  const handleDismissed = useMemoizedFn(() => {
    onClose?.();
  });

  const handleEntered = useMemoizedFn(() => {
    onOpen?.();
  });

  const handleResurrected = useMemoizedFn(() => {
    isInternalChangeRef.current = true;
    onShowChange?.(true);
  });

  const {
    setSheetMTRef,
    snapTo,
    expand,
    collapse,
    close,
    show: showSheet,
    yRef,
    viewportSize,
    snapOffsets,
    snapPointValues,
    minOffset,
    sheetSizeMTRef,
    maxOffset,
    getResolvedSnapOffsets,
    getResolvedSnapPointValues,
    handleSheetLayoutChangeMT,
    restoreSheetTransformMT,
    resolvePendingSnapMT,
    setContentMTRef,
    maxSnapSize,
    onDragStartMT,
    onDragEndSnapMT,
    onDragEndCloseMT,
    snapIndexMTRef,
    fitSizeLimits,
  } = useSnap({
    snapPoints,
    initialSnap,
    snapAnimation,
    side,
    enableRTL,
    screenHeight,
    screenWidth,
    waitForViewport,
    fadeFromIndex,
    onSnapChange,
    onActiveSnapChange,
    onDismiss: handleDismissed,
    onBeforeDismiss: handleBeforeDismiss,
    onEntered: handleEntered,
    enterAnimation,
    exitAnimation,
    rubberBand: effectiveRubberBand,
    sheetProgress,
    onPositionChange,
    presenceStateMTRef,
    onUnmount,
    onResurrected: handleResurrected,
  });

  const gestureOwnerMTRef = useMainThreadRef<SheetGestureOwner>("none");
  const { handleTouchStartMT, handleTouchMoveMT, handleTouchEndMT, handleTouchCancelMT } =
    useSnapTouches({
      side,
      enableRTL,
      dragDisabled,
      rubberBand: effectiveRubberBand,
      flingEnabled,
      resolveRelease,
      flingDeceleration: 2000,
      flingMinVelocity: 200,
      dismissThreshold,
      enableDragToClose,
      yRef,
      viewportSize,
      snapOffsets,
      snapPointValues,
      minOffset,
      maxOffset,
      sheetSizeMTRef,
      getResolvedSnapOffsets,
      getResolvedSnapPointValues,
      claimedGestureAngles,
      snapIndexMTRef,
      gestureOwnerMTRef,
      onDragStartMT,
      onDragEndSnapMT,
      onDragEndCloseMT,
    });

  // 레이어 크기를 받은 렌더에서 새 snap 값으로 대기 중인 진입을 실행한다.
  const resolvePendingSnap = useMemoizedFn(() => {
    runOnMainThread(resolvePendingSnapMT)();
  });
  useEffect(() => {
    if (!waitForViewport) resolvePendingSnap();
  }, [waitForViewport, resolvePendingSnap]);

  // controlled 모드의 첫 show=true에서도 진입을 실행하도록 이전 값을 false로 시작한다.
  const prevShowRef = useRef(false);

  useEffect(() => {
    if (prevShowRef.current !== showFromContext) {
      if (isInternalChangeRef.current) {
        isInternalChangeRef.current = false;
      } else {
        if (showFromContext) {
          showSheet();
        } else {
          close();
        }
      }
      prevShowRef.current = showFromContext;
    }
  }, [showFromContext, showSheet, close]);

  useEffect(() => {
    registerMethods({
      snapTo,
      expand,
      collapse,
      close,
      show: showSheet,
    });
    return () => {
      registerMethods(null);
    };
  }, [registerMethods, snapTo, expand, collapse, close, showSheet]);

  const contextValue = useMemo(
    () => ({
      gestureOwnerMTRef,
      dragHandlers: {
        handleTouchStartMT,
        handleTouchMoveMT,
        handleTouchEndMT,
        handleTouchCancelMT,
      },
    }),
    [
      gestureOwnerMTRef,
      handleTouchStartMT,
      handleTouchMoveMT,
      handleTouchEndMT,
      handleTouchCancelMT,
    ],
  );
  const hasFitSnapPoint = snapPoints.some(isFitSnapPoint);
  // 측정 전에는 기존 viewport 단위를 쓴다. 화면 전체 LynxView에서는 두 값이 같다.
  const layerWidth = layerSize.width === undefined ? "100vw" : `${layerSize.width}px`;
  const layerHeight = layerSize.height === undefined ? "100vh" : `${layerSize.height}px`;
  const scaledLayerWidth = layerSize.width === undefined ? "150vw" : `${layerSize.width * 1.5}px`;
  const scaledLayerHeight =
    layerSize.height === undefined ? "150vh" : `${layerSize.height * 1.5}px`;

  // 바깥 view의 인라인 style이 바뀌면 Lynx는 기존 인라인 style을 모두 지우고 다시 쓴다.
  // main thread가 적용한 위치가 `translate(0px, 0px)`로 돌아가지 않도록 commit 뒤에 다시 적용한다.
  const restoreSheetTransform = useMemoizedFn(() => {
    runOnMainThread(restoreSheetTransformMT)();
  });
  useEffect(() => {
    restoreSheetTransform();
  }, [layerWidth, layerHeight, scaledLayerWidth, scaledLayerHeight, style, restoreSheetTransform]);

  const horizontalContent = (
    <view
      {...rest}
      className={innerClassName}
      style={{
        position: "absolute",
        top: 0,
        bottom: 0,
        ...(resolvedSide === "left" ? { right: 0 } : { left: 0 }),
        height: "100%",
        ...(innerStyle as React.CSSProperties),
        ...(hasFitSnapPoint ? {} : { width: `${maxSnapSize}px` }),
        ...(fitSizeLimits.min === undefined ? {} : { minWidth: `${fitSizeLimits.min}px` }),
        ...(fitSizeLimits.max === undefined ? {} : { maxWidth: `${fitSizeLimits.max}px` }),
      }}
      event-through={false}
      // 세로 시트의 바깥 view와 같은 이유로 Android에서 플랫폼 터치를 소비한다. 이 view는 transform이 없어
      // flatten될 수 있고, Lynx 4.1 미만은 native-interaction-enabled만으로 flatten을 막지 않는다.
      // 이 패키지의 JSX 타입에서 `view`가 SVG 요소로 잡혀 `flatten`을 spread로 넘긴다.
      native-interaction-enabled={true}
      {...{ flatten: false }}
      main-thread:ref={setContentMTRef}
      main-thread:bindtouchstart={handleOnly ? undefined : handleTouchStartMT}
      main-thread:bindtouchmove={handleOnly ? undefined : handleTouchMoveMT}
      main-thread:bindtouchend={handleOnly ? undefined : handleTouchEndMT}
      main-thread:bindtouchcancel={handleOnly ? undefined : handleTouchCancelMT}
      main-thread:bindlayoutchange={handleSheetLayoutChangeMT}
    >
      <SheetDragContext.Provider value={contextValue}>{children}</SheetDragContext.Provider>
    </view>
  );

  if (isHorizontal) {
    return (
      <view
        className={className}
        style={{
          position: "absolute",
          top: 0,
          ...(resolvedSide === "left" ? { right: "100%" } : { left: "100%" }),
          width: scaledLayerWidth,
          height: layerHeight,
          overflow: "hidden",
          transform: "translate(0px, 0px)",
          ...(style as React.CSSProperties),
        }}
        main-thread:ref={setSheetMTRef}
        implicit-animation="false"
        event-through={true}
      >
        {horizontalContent}
      </view>
    );
  }

  return (
    <view
      className={className}
      style={{
        position: "absolute",
        left: 0,
        ...(isTop
          ? {
              bottom: "100%",
              display: "flex",
              flexDirection: "column",
              justifyContent: "flex-end",
            }
          : {
              top: "100%",
            }),
        width: layerWidth,
        height: scaledLayerHeight,
        overflow: "hidden",
        transform: "translate(0px, 0px)",
        ...(style as React.CSSProperties),
      }}
      main-thread:ref={setSheetMTRef}
      implicit-animation="false"
      event-through={false}
      // Android view는 기본으로 플랫폼 터치를 소비하지 않아, 시트를 끄는 동안 아래의 native 스크롤 영역도 함께
      // 스크롤된다. iOS는 기본값이 true다.
      native-interaction-enabled={true}
      main-thread:bindtouchstart={handleOnly ? undefined : handleTouchStartMT}
      main-thread:bindtouchmove={handleOnly ? undefined : handleTouchMoveMT}
      main-thread:bindtouchend={handleOnly ? undefined : handleTouchEndMT}
      main-thread:bindtouchcancel={handleOnly ? undefined : handleTouchCancelMT}
    >
      <view
        {...rest}
        className={innerClassName}
        style={{
          width: "100%",
          ...(innerStyle as React.CSSProperties),
          ...(hasFitSnapPoint ? {} : { height: `${maxSnapSize}px` }),
          // 범위가 있는 fit 지점은 내용 영역도 그 범위로 제한해, 넘치는 내용은 스크롤되고 작은 내용은 시트를 채운다.
          ...(fitSizeLimits.min === undefined ? {} : { minHeight: `${fitSizeLimits.min}px` }),
          ...(fitSizeLimits.max === undefined ? {} : { maxHeight: `${fitSizeLimits.max}px` }),
        }}
        main-thread:ref={setContentMTRef}
        main-thread:bindlayoutchange={handleSheetLayoutChangeMT}
      >
        <SheetDragContext.Provider value={contextValue}>{children}</SheetDragContext.Provider>
      </view>
    </view>
  );
}
