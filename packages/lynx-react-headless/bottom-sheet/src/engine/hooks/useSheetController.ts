// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.
// Modified by SEED Design: own progress transitions, cancel superseded operations, report snap
// targets when they start, and record when the sheet opens for the drag session.

import { runOnBackground, useMainThreadRef } from "@lynx-js/react";
import type { MainThreadRef } from "@lynx-js/react";

import { PresenceState } from "@lynx-js/lynx-ui-presence";
import type { MotionValue } from "@lynx-js/motion/mini";

import { useSheetPresence } from "./useSheetPresence";
import type { SheetTransition } from "../types";

export interface SheetControllerOptions {
  onEntered?: () => void;
  onDismiss?: () => void;
  onUnmount?: () => void;
  onBeforeDismiss?: () => void;
  onResurrected?: () => void;
  presenceStateMTRef?: MainThreadRef<PresenceState>;
}

export interface SheetControllerAnimationDeps {
  yRef: MainThreadRef<MotionValue<number>>;
  animateToMT: (value: number, cb?: () => void, config?: SheetTransition) => void;
  getTargetForSnap: (index: number) => number;
  getResolvedSnapPointValues: () => number[];
  onSnapChangeMT: (index: number, value: number) => void;
  onActiveSnapChangeMT: (index: number, value: number) => void;
  enterAnimation: SheetTransition;
  exitAnimation: SheetTransition;
  initialSnap: number;
  beginSnapProgressMT: (target: number) => void;
  beginCloseProgressMT: () => void;
  beginDragProgressMT: () => void;
}

export function useSheetController(
  options: SheetControllerOptions,
  deps: SheetControllerAnimationDeps,
) {
  const {
    onEntered,
    onDismiss,
    onUnmount,
    onBeforeDismiss,
    onResurrected,
    presenceStateMTRef: presenceStateMTRefProp,
  } = options;

  const {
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
  } = deps;

  const { presenceStateMTRef, enter, entered, leave, left } = useSheetPresence(
    {
      onEntered,
      onDismiss,
      onUnmount,
      onBeforeDismiss,
    },
    presenceStateMTRefProp,
  );

  // fit 스냅은 레이아웃 측정 뒤에 결정되므로, 측정 전 요청의 애니메이션 옵션도 함께 보관한다.
  const pendingSnapMTRef = useMainThreadRef<{
    index: number;
    isEntry: boolean;
    animationConfig?: SheetTransition;
    animate?: boolean;
  } | null>(null);
  const transitionIdMTRef = useMainThreadRef(0);
  // 완료 전에도 진행 중인 snap의 index를 알아야 크기가 바뀐 fit 지점으로 다시 snap할 수 있다.
  const snapIndexMTRef = useMainThreadRef(initialSnap);
  // 마지막으로 알린 snap 목표다. 열림 진입마다 -1로 비워 같은 index여도 다시 알린다.
  const activeSnapIndexMTRef = useMainThreadRef(-1);
  // The drag session's `openedAt`: main thread `Date.now()` when the sheet starts opening, or when a
  // sheet with two or more snap points snaps to its highest one. It must share the clock of the drag
  // input times.
  const openedAtMTRef = useMainThreadRef<number | null>(null);

  function completeSnapTransition(index: number, value: number) {
    "main thread";
    if (presenceStateMTRef.current === PresenceState.Entering) {
      onSnapChangeMT(index, value);
      entered();
    } else if (presenceStateMTRef.current === PresenceState.Entered) {
      onSnapChangeMT(index, value);
    }
    // 닫기가 시작된 뒤에는 이전 스냅 완료로 열림 상태나 스냅 콜백을 다시 반영하지 않는다.
  }

  function snapToMT(
    index: number,
    opts?: {
      animate?: boolean;
      animationConfig?: SheetTransition;
      isEntry?: boolean;
    },
  ) {
    "main thread";
    const transitionId = ++transitionIdMTRef.current;
    pendingSnapMTRef.current = null;
    snapIndexMTRef.current = index;
    const target = getTargetForSnap(index);
    const values = getResolvedSnapPointValues();

    if (target === -1) {
      pendingSnapMTRef.current = {
        index,
        isEntry: opts?.isEntry ?? false,
        animationConfig: opts?.animationConfig,
        animate: opts?.animate,
      };
      return;
    }

    const opening = opts?.isEntry === true || presenceStateMTRef.current === PresenceState.Left;
    if (presenceStateMTRef.current === PresenceState.Left) {
      activeSnapIndexMTRef.current = -1;
      enter();
    }

    yRef.current.stop();
    beginSnapProgressMT(target);
    const defaultConfig = opts?.isEntry ? enterAnimation : undefined;

    const clampedIndex = Math.max(0, Math.min(index, values.length - 1));
    if (opening || (values.length > 1 && values[clampedIndex] === Math.max(...values))) {
      openedAtMTRef.current = Date.now();
    }
    // 같은 목표로 다시 snap하면(같은 지점으로 놓은 drag, fit 재측정) 알리지 않는다.
    if (activeSnapIndexMTRef.current !== clampedIndex) {
      activeSnapIndexMTRef.current = clampedIndex;
      onActiveSnapChangeMT(clampedIndex, values[clampedIndex]);
    }

    if (opts?.animate === false) {
      yRef.current.jump(target);
      completeSnapTransition(index, values[clampedIndex]);
    } else {
      animateToMT(
        target,
        () => {
          "main thread";
          if (transitionIdMTRef.current === transitionId) {
            completeSnapTransition(index, values[clampedIndex]);
          }
        },
        opts?.animationConfig ?? defaultConfig,
      );
    }
  }

  function showMT(opts?: { animate?: boolean; animationConfig?: SheetTransition }) {
    "main thread";
    if (
      presenceStateMTRef.current === PresenceState.Entering ||
      presenceStateMTRef.current === PresenceState.Entered
    ) {
      return;
    }

    enter();
    activeSnapIndexMTRef.current = -1;
    snapToMT(initialSnap, {
      animate: opts?.animate,
      animationConfig: opts?.animationConfig,
      isEntry: true,
    });
  }

  function closeMT(opts?: { animate?: boolean; animationConfig?: SheetTransition }) {
    "main thread";
    // 측정 전에 닫아도 대기 중인 fit 진입이 나중에 시트를 다시 열지 않게 한다.
    pendingSnapMTRef.current = null;
    if (
      presenceStateMTRef.current === PresenceState.Leaving ||
      presenceStateMTRef.current === PresenceState.Left
    ) {
      return;
    }

    const transitionId = ++transitionIdMTRef.current;
    yRef.current.stop();
    beginCloseProgressMT();
    leave();
    const target = 0;

    if (opts?.animate === false) {
      yRef.current.jump(target);
      left();
    } else {
      const config = opts?.animationConfig ?? exitAnimation;
      animateToMT(
        target,
        () => {
          "main thread";
          if (
            transitionIdMTRef.current === transitionId &&
            presenceStateMTRef.current === PresenceState.Leaving
          ) {
            left();
          }
        },
        config,
      );
    }
  }

  function resurrectMT() {
    "main thread";
    if (presenceStateMTRef.current !== PresenceState.Leaving) {
      return;
    }

    yRef.current.stop();
    enter();

    if (onResurrected) {
      runOnBackground(onResurrected)();
    }
  }

  /** 대기 중인 snap을 실행했으면 true를 반환한다. */
  function resolvePendingSnapMT() {
    "main thread";
    const pending = pendingSnapMTRef.current;
    if (!pending) return false;

    pendingSnapMTRef.current = null;
    snapToMT(pending.index, {
      isEntry: pending.isEntry,
      animationConfig: pending.animationConfig,
      animate: pending.animate,
    });
    return true;
  }

  function onDragStartMT() {
    "main thread";
    ++transitionIdMTRef.current;
    pendingSnapMTRef.current = null;
    if (presenceStateMTRef.current === PresenceState.Leaving) {
      resurrectMT();
    } else {
      yRef.current.stop();
    }
    beginDragProgressMT();
  }

  function onDragEndSnapMT(index: number, opts?: { animationConfig?: SheetTransition }) {
    "main thread";
    snapToMT(index, opts);
  }

  function onDragEndCloseMT(opts?: { animationConfig?: SheetTransition }) {
    "main thread";
    const transitionId = ++transitionIdMTRef.current;
    pendingSnapMTRef.current = null;
    yRef.current.stop();
    beginCloseProgressMT();
    if (
      presenceStateMTRef.current !== PresenceState.Leaving &&
      presenceStateMTRef.current !== PresenceState.Left
    ) {
      leave();
    }

    const target = 0;
    animateToMT(
      target,
      () => {
        "main thread";
        if (
          transitionIdMTRef.current === transitionId &&
          presenceStateMTRef.current === PresenceState.Leaving
        ) {
          left();
        }
      },
      opts?.animationConfig ?? exitAnimation,
    );
  }

  return {
    presenceStateMTRef,
    snapIndexMTRef,
    openedAtMTRef,
    showMT,
    closeMT,
    snapToMT,
    onDragStartMT,
    onDragEndSnapMT,
    onDragEndCloseMT,
    resurrectMT,
    resolvePendingSnapMT,
  };
}
