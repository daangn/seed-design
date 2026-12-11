// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.
// Modified by SEED Design: keep backdrop progress continuous across layout changes and restore
// the sheet position after background style updates, fade the backdrop from a snap point, resolve
// ranged fit snap points, report snap targets when they start, and use the headless-core sheet
// offset helpers.
import {
  runOnBackground,
  runOnMainThread,
  useEffect,
  useMainThreadRef,
  useMemo,
} from "@lynx-js/react";
import type { MainThreadRef } from "@lynx-js/react";

import { noop, useMemoizedFn } from "@lynx-js/lynx-ui-common";
import { PresenceState } from "@lynx-js/lynx-ui-presence";
import { animate, useMotionValueRef, useMotionValueRefEvent } from "@lynx-js/motion/mini";
import type { MotionValue } from "@lynx-js/motion/mini";
import type { MainThread } from "@lynx-js/types";

import { clampSheetOffset, findNearestSheetSnap } from "@seed-design/headless-core" with {
  runtime: "shared",
};

import { useSheetController } from "./useSheetController";
import {
  getSheetProgress,
  toFadeSpace,
  type FadeRange,
  type ProgressMapping,
} from "../utils/progress";
import type { SheetSide, SheetSnapPoint, SheetTransition } from "../types";
import {
  getDefaultRubberBand,
  getFitSizeRange,
  getMainAxisLayoutSize,
  getMainAxisSize,
  getMaxSnapSize,
  getSheetTransform,
  isFitSnapPoint,
  isHorizontalSide,
  resolveFitSize,
  resolveSheetSide,
  toPxJS,
} from "../utils";

export interface SnappingOptions {
  animate?: boolean;
  animationConfig?: SheetTransition;
  isEntry?: boolean;
}

export interface SnapOptions {
  snapPoints: SheetSnapPoint[];
  initialSnap?: number;
  snapAnimation?: SheetTransition;
  side?: SheetSide;
  enableRTL?: boolean;
  screenHeight?: number;
  screenWidth?: number;
  /** true인 동안 snap 요청을 보관했다가 `resolvePendingSnapMT`에서 실행한다. */
  waitForViewport?: boolean;
  rubberBand?: boolean | number | { coeff?: number; max?: number };
  /** 이 snap 지점 이상에서 배경 농도를 1, 그 아래 snap 지점 이하에서 0으로 둔다. 없으면 열린 크기를 기준으로 한다. */
  fadeFromIndex?: number;
  onSnapChange?: (index: number, value: number) => void;
  onActiveSnapChange?: (index: number, value: number) => void;
  onDismiss?: () => void;
  enterAnimation?: SheetTransition;
  exitAnimation?: SheetTransition;
  onBeforeDismiss?: () => void;
  onEntered?: () => void;
  sheetProgress?: MainThreadRef<MotionValue<number>>;
  /** main thread 함수다. 시트 위치가 바뀔 때마다 그 위치(열린 크기, px)로 부른다. */
  onPositionChange?: (position: number) => void;
  onUnmount?: () => void;
  onResurrected?: () => void;
  presenceStateMTRef?: MainThreadRef<PresenceState>;
}

export function useSnap({
  snapPoints = [],
  initialSnap = 0,
  snapAnimation = { type: "spring", stiffness: 200, damping: 60 },
  side = "bottom",
  enableRTL = false,
  screenHeight: userScreenHeight,
  screenWidth: userScreenWidth,
  waitForViewport = false,
  rubberBand,
  fadeFromIndex,
  onSnapChange = noop,
  onActiveSnapChange = noop,
  onDismiss,
  enterAnimation = {
    type: "spring",
    stiffness: 300,
    damping: 30,
    mass: 1,
  },
  exitAnimation = {
    type: "spring",
    stiffness: 300,
    damping: 30,
    mass: 1,
  },
  onBeforeDismiss,
  onEntered,
  sheetProgress,
  onPositionChange,
  onUnmount,
  onResurrected,
  presenceStateMTRef: presenceStateMTRefProp,
}: SnapOptions) {
  const resolvedSide = resolveSheetSide(side, enableRTL);
  const effectiveRubberBand = rubberBand ?? getDefaultRubberBand(resolvedSide);
  const allowOverDrag = effectiveRubberBand !== false;
  const sheetMTRef = useMainThreadRef<MainThread.Element | null>(null);
  const contentMTRef = useMainThreadRef<MainThread.Element | null>(null);
  const yRef = useMotionValueRef<number>(0);
  const sheetSizeMTRef = useMainThreadRef<number>(0);
  const contentSizeMTRef = useMainThreadRef<number>(0);
  const fitSizeMTRef = useMainThreadRef<number>(0);
  const currentSnapIndex = useMainThreadRef<number>(initialSnap);
  const progressMappingMTRef = useMainThreadRef<ProgressMapping>({
    kind: "transition",
    fromPosition: 0,
    fromProgress: 0,
    toPosition: 0,
    toProgress: 0,
  });

  // TODO(next major): global props 직접 읽기를 제거한다. styled `BottomSheet.Root`는 `SeedProvider` 값을 prop으로 넘긴다.
  const screenHeight: number =
    userScreenHeight ??
    // @ts-expect-error TS2339: 호스트가 제공하는 screenHeight가 ReactLynx GlobalProps 타입에는 선언되어 있지 않다.
    lynx.__globalProps?.screenHeight ??
    500;
  const screenWidth: number =
    userScreenWidth ??
    // @ts-expect-error TS2339: 호스트가 제공하는 screenWidth가 ReactLynx GlobalProps 타입에는 선언되어 있지 않다.
    lynx.__globalProps?.screenWidth ??
    375;
  const viewportSize = getMainAxisSize(resolvedSide, {
    screenHeight,
    screenWidth,
  });

  const resolvedSnapPointMTRef = useMainThreadRef<number[]>([]);
  const resolvedSnapOffsetsMTRef = useMainThreadRef<number[]>([]);
  const hasFitSnapPoint = useMemo(() => snapPoints.some(isFitSnapPoint), [snapPoints]);
  // snapTo(index)의 의미를 유지하려면 계산된 스냅 지점도 전달받은 순서를 보존해야 한다.
  const { snapPointValues, snapOffsets, fitSizeRanges, fitSizeLimits } = useMemo(() => {
    const values = snapPoints.map((p) => toPxJS(p, viewportSize));
    const offsets = values.map((p) => (p === -1 ? -1 : p));
    const ranges = snapPoints.map((p) => getFitSizeRange(p, viewportSize));
    // 내용 영역은 모든 fit 지점이 담을 수 있는 크기여야 한다. 범위 없는 fit이 하나라도 있으면 상한을 두지 않는다.
    const fitRanges = snapPoints
      .filter(isFitSnapPoint)
      .map((p) => getFitSizeRange(p, viewportSize));
    const limits: { min?: number; max?: number } = {};
    if (fitRanges.some((range) => range !== undefined)) {
      const min = Math.max(...fitRanges.map((range) => range?.min ?? 0));
      if (min > 0) limits.min = min;
      if (fitRanges.every((range) => range?.max !== undefined)) {
        limits.max = Math.max(
          ...fitRanges.map((range) => Math.max(range?.max ?? 0, range?.min ?? 0)),
        );
      }
    }
    return {
      snapPointValues: values,
      snapOffsets: offsets,
      fitSizeRanges: ranges,
      fitSizeLimits: limits,
    };
  }, [snapPoints, viewportSize]);

  const validOffsets = snapOffsets.filter((o) => o !== -1);
  const minOffset = validOffsets.length > 0 ? Math.min(...validOffsets) : 0;
  const maxOffset = validOffsets.length > 0 ? Math.max(...validOffsets) : 0;
  const maxSnapSize = getMaxSnapSize(snapPointValues);

  function getResolvedSnapOffsets() {
    "main thread";
    return resolvedSnapOffsetsMTRef.current.length > 0
      ? resolvedSnapOffsetsMTRef.current
      : snapOffsets;
  }

  function getResolvedSnapPointValues() {
    "main thread";
    return resolvedSnapPointMTRef.current.length > 0
      ? resolvedSnapPointMTRef.current
      : snapPointValues;
  }

  function getOpenedSizeMT() {
    "main thread";
    const offsets = getResolvedSnapOffsets();
    return Math.max(sheetSizeMTRef.current, ...offsets, 0);
  }

  /**
   * `fadeFromIndex` 지점과 그 아래 가장 가까운 snap 지점 사이의 위치 구간이다. 지정하지 않았거나 fit 지점을
   * 아직 측정하지 못했으면 없다. snap 지점은 크기 순서가 아닐 수 있어 아래 지점은 위치로 고른다.
   */
  function getFadeRangeMT(): FadeRange | undefined {
    "main thread";
    if (fadeFromIndex === undefined) return undefined;
    const offsets = getResolvedSnapOffsets();
    if (offsets.length === 0) return undefined;
    const upper = offsets[Math.max(0, Math.min(fadeFromIndex, offsets.length - 1))];
    if (upper <= 0) return undefined;
    let lower = 0;
    for (const offset of offsets) {
      if (offset > lower && offset < upper) lower = offset;
    }
    return { lower, upper };
  }

  function beginSnapProgressMT(target: number) {
    "main thread";
    const fade = getFadeRangeMT();
    const opened = fade ? fade.upper - fade.lower : getOpenedSizeMT();
    const fadeTarget = toFadeSpace(target, fade);
    const targetProgress = opened > 0 ? Math.max(0, Math.min(1, fadeTarget / opened)) : 0;
    progressMappingMTRef.current = {
      kind: "transition",
      fromPosition: toFadeSpace(yRef.current.get(), fade),
      fromProgress: sheetProgress?.current?.get() ?? 0,
      toPosition: fadeTarget,
      toProgress: targetProgress,
      fadeRange: fade,
    };
    // 같은 위치로 명시적 snap을 요청해도 현재 크기에 따른 목표 농도를 반영한다.
    if (target === yRef.current.get()) sheetProgress?.current?.set(targetProgress);
  }

  function beginCloseProgressMT() {
    "main thread";
    const fade = getFadeRangeMT();
    progressMappingMTRef.current = {
      kind: "transition",
      fromPosition: toFadeSpace(yRef.current.get(), fade),
      fromProgress: sheetProgress?.current?.get() ?? 0,
      toPosition: 0,
      toProgress: 0,
      fadeRange: fade,
    };
    if (yRef.current.get() === 0) sheetProgress?.current?.set(0);
  }

  function beginDragProgressMT() {
    "main thread";
    const fade = getFadeRangeMT();
    const position = toFadeSpace(Math.max(0, yRef.current.get()), fade);
    const progress = sheetProgress?.current?.get() ?? 0;
    const opened = fade ? fade.upper - fade.lower : Math.max(position, getOpenedSizeMT());
    progressMappingMTRef.current = {
      kind: "drag",
      fromPosition: position,
      fromProgress: progress,
      toPosition: opened,
      toProgress: opened === position ? progress : 1,
      fadeRange: fade,
    };
  }

  function getClampedValueMT(targetY: number) {
    "main thread";
    const offsets = getResolvedSnapOffsets();
    const maxSnap = offsets.length > 0 ? Math.max(...offsets) : 0;
    // 내용이 짧아도 지정된 최대 스냅 지점까지 이동할 수 있어야 한다.
    return clampSheetOffset(targetY, Math.max(sheetSizeMTRef.current, maxSnap));
  }

  function setSheetMTRef(el: MainThread.Element) {
    "main thread";
    sheetMTRef.current = el;
  }

  function setContentMTRef(el: MainThread.Element) {
    "main thread";
    contentMTRef.current = el;
  }

  function updateContentSizeMT(size: number) {
    "main thread";
    contentSizeMTRef.current = size;
    const el = contentMTRef.current;
    if (!el) return;
    if (isHorizontalSide(resolvedSide)) {
      el.setStyleProperties({
        width: `${size}px`,
      });
    } else {
      el.setStyleProperties({
        height: `${size}px`,
      });
    }
  }

  /** 시트 view에 위치를 적용하고 실제로 적용한 위치를 돌려준다. 시트 view가 없으면 `undefined`다. */
  function applySheetTransformMT(v: number) {
    "main thread";
    const el = sheetMTRef.current;
    if (!el) return undefined;
    const offsets = getResolvedSnapOffsets();
    const maxSnap = offsets.length > 0 ? Math.max(...offsets) : 0;
    const opened = Math.max(sheetSizeMTRef.current, maxSnap);
    const transformValue =
      isHorizontalSide(resolvedSide) && !allowOverDrag ? Math.min(v, opened) : v;
    el.setStyleProperties({
      transform: getSheetTransform(resolvedSide, transformValue),
      transition: "none",
    });
    return transformValue;
  }

  useMotionValueRefEvent(yRef, "change", (v) => {
    "main thread";
    const applied = applySheetTransformMT(v);
    if (applied === undefined) return;
    sheetProgress?.current?.set(getSheetProgress(v, progressMappingMTRef.current));
    // 가로 시트는 열린 크기를 넘는 위치를 잘라 그리므로, 화면과 같은 값을 넘긴다.
    onPositionChange?.(applied);
  });

  /** background가 시트 view의 인라인 style을 다시 쓴 뒤 현재 위치를 되살린다. */
  function restoreSheetTransformMT() {
    "main thread";
    if (yRef.current) applySheetTransformMT(yRef.current.get());
  }

  function onSnapChangeMT(index: number, value: number) {
    "main thread";
    if (currentSnapIndex.current !== index) {
      currentSnapIndex.current = index;
      runOnBackground(onSnapChange)(index, value);
    }
  }

  function onActiveSnapChangeMT(index: number, value: number) {
    "main thread";
    runOnBackground(onActiveSnapChange)(index, value);
  }

  function animateToMT(value: number, cb: () => void = noop, config?: SheetTransition) {
    "main thread";
    const finalConfig = config ?? snapAnimation;
    if (finalConfig.type === "spring") {
      animate(yRef.current, value, {
        type: "spring",
        stiffness: finalConfig.stiffness ?? 200,
        damping: finalConfig.damping ?? 60,
        mass: finalConfig.mass ?? 1,
      }).then(cb);
    } else {
      animate(yRef.current, value, {
        duration: (finalConfig.duration ?? 400) / 1000,
        ease: finalConfig.ease ?? ((t) => t),
      }).then(cb);
    }
  }

  function nearestSnapMT(value: number) {
    "main thread";
    const offsets = getResolvedSnapOffsets();
    const maxSnap = offsets.length > 0 ? Math.max(...offsets) : 0;
    return findNearestSheetSnap(value, offsets, Math.max(sheetSizeMTRef.current, maxSnap));
  }

  function getTargetForSnap(index: number) {
    "main thread";
    if (waitForViewport) return -1;
    const offsets = getResolvedSnapOffsets();
    if (offsets.length === 0) return -1;
    const i = Math.max(0, Math.min(index, offsets.length - 1));
    if (offsets[i] === -1) return -1;
    return getClampedValueMT(offsets[i]);
  }

  const controller = useSheetController(
    {
      onEntered,
      onDismiss,
      onUnmount,
      onBeforeDismiss,
      onResurrected,
      presenceStateMTRef: presenceStateMTRefProp,
    },
    {
      yRef,
      animateToMT,
      getTargetForSnap,
      getResolvedSnapPointValues,
      onSnapChangeMT,
      onActiveSnapChangeMT,
      enterAnimation,
      exitAnimation,
      initialSnap,
      beginSnapProgressMT,
      beginCloseProgressMT,
      beginDragProgressMT,
    },
  );

  /** 내용이 작아 같은 위치가 된 snap 지점 중 하나를 골랐으면, 현재 목표가 같은 위치일 때 현재 목표를 유지한다. */
  function keepCurrentSnapOnTieMT(index: number) {
    "main thread";
    const offsets = getResolvedSnapOffsets();
    const current = controller.snapIndexMTRef.current;
    if (index === -1 || current < 0 || current >= offsets.length) return index;
    return offsets[current] === offsets[index] ? current : index;
  }

  function expandMT(opts?: SnappingOptions) {
    "main thread";
    const offsets = getResolvedSnapOffsets();
    const valid = offsets.filter((o) => o !== -1);
    if (valid.length === 0) return;
    const maxVal = Math.max(...valid);
    const idx = keepCurrentSnapOnTieMT(offsets.indexOf(maxVal));
    if (idx !== -1) {
      controller.snapToMT(idx, opts);
    }
  }

  function collapseMT(opts?: SnappingOptions) {
    "main thread";
    const offsets = getResolvedSnapOffsets();
    const valid = offsets.filter((o) => o !== -1);
    if (valid.length === 0) return;
    const minVal = Math.min(...valid);
    const idx = keepCurrentSnapOnTieMT(offsets.indexOf(minVal));
    if (idx !== -1) {
      controller.snapToMT(idx, opts);
    }
  }

  const snapTo = useMemoizedFn((index: number, opts?: SnappingOptions) => {
    runOnMainThread(controller.snapToMT)(index, opts);
  });

  const expand = useMemoizedFn(
    (opts?: { animate?: boolean; animationConfig?: SheetTransition }) => {
      runOnMainThread(expandMT)(opts);
    },
  );

  const collapse = useMemoizedFn(
    (opts?: { animate?: boolean; animationConfig?: SheetTransition }) => {
      runOnMainThread(collapseMT)(opts);
    },
  );

  const close = useMemoizedFn((opts?: { animate?: boolean; animationConfig?: SheetTransition }) => {
    runOnMainThread(controller.closeMT)(opts);
  });

  const show = useMemoizedFn((opts?: SnappingOptions) => {
    runOnMainThread(controller.showMT)(opts);
  });

  /** 측정한 내용 크기로 fit 지점을 풀어 snap 지점의 위치를 정한다. */
  function resolveFitSnapPointsMT(fitSize: number) {
    "main thread";
    // upstream의 Main Thread 배열 캡처 우회: 로컬 별칭을 통해 map을 호출한다. 별칭 제거 시 map 호출 오류가 보고되어 유지한다.
    const innerSnapPointValues = snapPointValues;
    const innerSnapOffsets = snapOffsets;
    const innerFitSizeRanges = fitSizeRanges;
    resolvedSnapPointMTRef.current = innerSnapPointValues.map((v, i) =>
      v === -1 ? resolveFitSize(fitSize, innerFitSizeRanges[i]) : v,
    );
    resolvedSnapOffsetsMTRef.current = innerSnapOffsets.map((o, i) =>
      o === -1 ? resolveFitSize(fitSize, innerFitSizeRanges[i]) : o,
    );
  }

  /** snap 지점의 위치가 바뀌어 fade 구간이 달라졌으면, 멈춰 있거나 snap 중인 시트의 배경 농도 매핑을 다시 만든다. */
  function refreshFadeProgressMT() {
    "main thread";
    if (fadeFromIndex === undefined) return;
    const presence = controller.presenceStateMTRef.current;
    if (presence !== PresenceState.Entering && presence !== PresenceState.Entered) return;
    const mapping = progressMappingMTRef.current;
    if (mapping.kind === "drag") return;
    const fade = getFadeRangeMT();
    if (fade?.lower === mapping.fadeRange?.lower && fade?.upper === mapping.fadeRange?.upper)
      return;
    const target = getTargetForSnap(controller.snapIndexMTRef.current);
    if (target >= 0) beginSnapProgressMT(target);
  }

  /**
   * snap 지점이나 viewport가 바뀌면 저장해 둔 fit 결과를 새 값으로 다시 푼다. 내용 크기가 min·max에 걸려 있으면
   * viewport가 바뀌어도 layoutchange가 오지 않으므로 여기서 맞춘다.
   */
  function syncResolvedSnapPointsMT() {
    "main thread";
    if (!hasFitSnapPoint) {
      resolvedSnapPointMTRef.current = [];
      resolvedSnapOffsetsMTRef.current = [];
      return;
    }
    if (fitSizeMTRef.current <= 0) return;
    resolveFitSnapPointsMT(fitSizeMTRef.current);
    refreshFadeProgressMT();
  }

  // 같은 렌더에서 SheetContent가 대기 중인 진입을 풀기 전에 실행되도록, 그 effect보다 먼저 선언한다.
  useEffect(() => {
    runOnMainThread(syncResolvedSnapPointsMT)();
  }, [snapPointValues, snapOffsets, fitSizeRanges, hasFitSnapPoint]);

  function handleSheetLayoutChangeMT(e: {
    detail?: { height?: number; width?: number };
    params?: { height?: number; width?: number };
  }) {
    "main thread";

    const layoutSize = getMainAxisLayoutSize(resolvedSide, e);
    sheetSizeMTRef.current = layoutSize;

    if (hasFitSnapPoint) {
      if (fitSizeMTRef.current === 0 && layoutSize <= 0) return;
      const previousFitSize = fitSizeMTRef.current;
      const fitSize = layoutSize > 0 ? layoutSize : previousFitSize;
      fitSizeMTRef.current = fitSize;
      resolveFitSnapPointsMT(fitSize);
      if (controller.resolvePendingSnapMT()) return;
      // 첫 layout은 자식 배치 전이라 padding만 잡힐 수 있다. 진입 중이거나 열린 fit 지점은 바뀐 크기로 다시 snap한다.
      const presence = controller.presenceStateMTRef.current;
      const index = Math.max(
        0,
        Math.min(controller.snapIndexMTRef.current, snapPointValues.length - 1),
      );
      if (
        fitSize !== previousFitSize &&
        (presence === PresenceState.Entering || presence === PresenceState.Entered) &&
        progressMappingMTRef.current.kind !== "drag" &&
        snapPointValues[index] === -1
      ) {
        controller.snapToMT(index, { isEntry: presence === PresenceState.Entering });
      } else {
        refreshFadeProgressMT();
      }
    } else if (contentSizeMTRef.current !== maxSnapSize) {
      updateContentSizeMT(maxSnapSize);
    }
  }

  return {
    setSheetMTRef,
    setContentMTRef,
    snapTo,
    expand,
    collapse,
    close,
    show,
    snapToMT: controller.snapToMT,
    expandMT,
    collapseMT,
    closeMT: controller.closeMT,
    showMT: controller.showMT,
    yRef,
    side,
    enableRTL,
    screenHeight,
    screenWidth,
    viewportSize,
    snapOffsets,
    snapPointValues,
    minOffset,
    maxOffset,
    maxSnapSize,
    getClampedValueMT,
    animateToMT,
    nearestSnapMT,
    onSnapChangeMT,
    sheetHeightMTRef: sheetSizeMTRef,
    sheetSizeMTRef,
    getResolvedSnapOffsets,
    getResolvedSnapPointValues,
    handleSheetLayoutChangeMT,
    restoreSheetTransformMT,
    resolvePendingSnapMT: controller.resolvePendingSnapMT,
    presenceStateMTRef: controller.presenceStateMTRef,
    onDragStartMT: controller.onDragStartMT,
    onDragEndSnapMT: controller.onDragEndSnapMT,
    onDragEndCloseMT: controller.onDragEndCloseMT,
    snapIndexMTRef: controller.snapIndexMTRef,
    fitSizeLimits,
  };
}
