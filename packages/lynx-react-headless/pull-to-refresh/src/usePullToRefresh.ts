import * as React from "@lynx-js/react";
import {
  runOnBackground,
  runOnMainThread,
  useMainThreadRef,
  type MainThreadRef,
} from "@lynx-js/react";
import { NativeGesture, useGesture } from "@lynx-js/gesture-runtime";
import type { IntrinsicElements, MainThread } from "@lynx-js/types";
import {
  createPullSession,
  PULL_RETURN_DURATION,
  pullReturnAt,
  pullVisual,
  stepPull,
} from "@seed-design/headless-core" with { runtime: "shared" };
import type { PullEffect, PullInput, PullSession, PullState } from "@seed-design/headless-core";
import { pullToRefreshParts } from "./pullToRefreshParts";

export type PullToRefreshState = "idle" | "pulling" | "ready" | "loading";

export interface PullToRefreshContext {
  y0: number;
  y: number;
  displacement: number;
  displacementRatio: number;
}

export interface MainThreadProgress {
  value: number;
  onChange?: (value: number) => void;
}

export interface UsePullToRefreshProps {
  /** 새로고침 준비 기준(px). @default 88 */
  threshold?: number;
  /** 저항 적용 전 손가락 이동에 곱할 변위 배율. @default 0.75 */
  displacementMultiplier?: number;
  onPtrPullStart?: (context: PullToRefreshContext) => void;
  onPtrPullMove?: (context: PullToRefreshContext) => void;
  /** 취소·disabled 중단이면 리셋한 context를 받습니다. */
  onPtrPullEnd?: (context: PullToRefreshContext) => void;
  onPtrReady?: () => void;
  onPtrRefresh?: () => Promise<void>;
  disabled?: boolean;
}

export interface PullToRefreshIndicatorRenderProps {
  minValue: number;
  maxValue: number;
  value: number | undefined;
  mainThreadProgress: MainThreadRef<MainThreadProgress>;
}

/** Uses only `detail.scrollTop`, which scroll-view and list scroll events both send. */
type ScrollEvent =
  | Parameters<NonNullable<IntrinsicElements["scroll-view"]["bindscroll"]>>[0]
  | Parameters<NonNullable<IntrinsicElements["list"]["bindscroll"]>>[0]
  | Parameters<NonNullable<IntrinsicElements["list"]["bindscrolltoupper"]>>[0];

type LayoutEvent = Parameters<
  NonNullable<IntrinsicElements["view"]["main-thread:bindlayoutchange"]>
>[0];

export interface UsePullToRefreshContext {
  state: PullToRefreshState;
  threshold: number;
  contentRef: MainThreadRef<MainThread.Element | null>;
  indicatorRef: MainThreadRef<MainThread.Element | null>;
  indicatorSize: MainThreadRef<number>;
  prevented: MainThreadRef<boolean>;
  mainThreadProgress: MainThreadRef<MainThreadProgress>;
  gesture: NativeGesture;
  resetContact: () => void;
  /** scroll-view Content용입니다. 경계 이탈을 `scrollTo`로 되돌립니다. */
  handleScroll: (event: ScrollEvent) => void;
  /** list Content용입니다. list에는 `scrollTo`가 없어(Android) `scrollToPosition`으로 되돌립니다. */
  handleListScroll: (event: ScrollEvent) => void;
  handleIndicatorLayout: (event: LayoutEvent) => void;
}

/** @internal */
export function usePullToRefresh(props: UsePullToRefreshProps): UsePullToRefreshContext {
  const {
    threshold = 88,
    displacementMultiplier = 0.75,
    disabled = false,
    onPtrPullStart,
    onPtrPullMove,
    onPtrPullEnd,
    onPtrReady,
    onPtrRefresh,
  } = props;

  const currentCallbacks = {
    onPtrPullStart,
    onPtrPullMove,
    onPtrPullEnd,
    onPtrReady,
    onPtrRefresh,
  };

  const callbacks = React.useRef(currentCallbacks);
  callbacks.current = currentCallbacks;
  const { api, state } = pullToRefreshParts.useRoot({ disabled });

  const syncPhase = React.useCallback(
    (phase: PullState) => {
      "background only";
      api.syncPhase(phase);
    },
    [api],
  );

  const session = useMainThreadRef<PullSession | null>(null);
  const contentRef = useMainThreadRef<MainThread.Element>(null);
  const indicatorRef = useMainThreadRef<MainThread.Element>(null);
  const indicatorSize = useMainThreadRef(0);
  const prevented = useMainThreadRef(false);
  const visual = useMainThreadRef({ displacement: 0, frame: 0, from: 0, target: 0, start: 0 });
  const mainThreadProgress = useMainThreadRef<MainThreadProgress>({ value: 0 });

  const currentConfig = {
    threshold,
    displacementMultiplier,
    indicatorSize: 0,
    disabled,
    hasRefresh: !!onPtrRefresh,
    hasPullStart: !!onPtrPullStart,
    hasPullMove: !!onPtrPullMove,
    hasPullEnd: !!onPtrPullEnd,
    hasReady: !!onPtrReady,
  };

  const config = useMainThreadRef(currentConfig);
  const gesture = useGesture(NativeGesture);

  function pull(): PullSession {
    "main thread";
    if (!session.current) session.current = createPullSession();
    return session.current;
  }

  function apply(displacement: number) {
    "main thread";
    visual.current.displacement = displacement;
    const offsets = pullVisual(displacement, config.current);
    contentRef.current?.setStyleProperty("transform", `translateY(${offsets.content}px)`);
    indicatorRef.current?.setStyleProperty("transform", `translateY(${offsets.indicator}px)`);
  }

  function applyRatio() {
    "main thread";
    const ratio = pull().context.displacementRatio;
    indicatorRef.current?.setStyleProperty("opacity", `${ratio}`);
    mainThreadProgress.current.value = ratio * 100;
    mainThreadProgress.current.onChange?.(ratio * 100);
  }

  function stopAnimation() {
    "main thread";
    if (visual.current.frame) cancelAnimationFrame(visual.current.frame);
    visual.current.frame = 0;
  }

  function frame() {
    "main thread";
    const animation = visual.current;
    const elapsed = Date.now() - animation.start;
    apply(pullReturnAt(animation.from, animation.target, elapsed));

    if (elapsed >= PULL_RETURN_DURATION) animation.frame = 0;
    else animation.frame = requestAnimationFrame(frame);
  }

  function animate() {
    "main thread";
    stopAnimation();
    visual.current.from = visual.current.displacement;
    visual.current.target = pull().context.displacement;
    visual.current.start = Date.now();
    if (visual.current.from === visual.current.target) return;
    visual.current.frame = requestAnimationFrame(frame);
  }

  const refresh = React.useCallback(async () => {
    "background only";

    try {
      await callbacks.current.onPtrRefresh?.();
    } catch {
      /* A failed refresh uses the same return transition. */
    } finally {
      runOnMainThread(send)({ type: "settle" });
    }
  }, []);

  const notify = React.useCallback((effect: PullEffect) => {
    "background only";

    if (effect.type === "start") callbacks.current.onPtrPullStart?.(effect.context);
    else if (effect.type === "move") callbacks.current.onPtrPullMove?.(effect.context);
    else if (effect.type === "end") callbacks.current.onPtrPullEnd?.(effect.context);
    else if (effect.type === "ready") callbacks.current.onPtrReady?.();
  }, []);

  function send(input: PullInput, intercept?: (accepted: boolean) => void) {
    "main thread";

    for (const effect of stepPull(pull(), config.current, input)) {
      switch (effect.type) {
        case "intercept":
          intercept?.(effect.accepted);
          break;
        case "start":
          if (config.current.hasPullStart) runOnBackground(notify)(effect);
          break;
        case "move":
          if (config.current.hasPullMove) runOnBackground(notify)(effect);
          break;
        case "end":
          if (config.current.hasPullEnd) runOnBackground(notify)(effect);
          break;
        case "ready":
          if (config.current.hasReady) runOnBackground(notify)(effect);
          break;
        case "state":
          runOnBackground(syncPhase)(effect.state);
          break;
        case "render":
          if (effect.animate) {
            applyRatio();
            animate();
          } else {
            stopAnimation();
            applyRatio();
            apply(pull().context.displacement);
          }

          break;
        case "refresh":
          runOnBackground(refresh)();
          break;
      }
    }
  }

  // These run on every touch and scroll. They call `stepPull` directly instead of `send`, whose
  // `runOnBackground` targets change identity on every render and would re-send the handlers.
  function resetContact() {
    "main thread";
    prevented.current = false;
    stepPull(pull(), config.current, { type: "touchstart" });
  }

  function handleScroll(event: ScrollEvent) {
    "main thread";
    const input: PullInput = { type: "scroll", scrollTop: event.detail.scrollTop };

    for (const effect of stepPull(pull(), config.current, input)) {
      if (effect.type !== "resetScroll") continue;

      contentRef.current
        ?.invoke("scrollTo", { offset: 0, index: 0, smooth: false })
        .catch(() => {});
    }
  }

  function handleListScroll(event: ScrollEvent) {
    "main thread";
    const input: PullInput = { type: "scroll", scrollTop: event.detail.scrollTop };

    for (const effect of stepPull(pull(), config.current, input)) {
      if (effect.type !== "resetScroll") continue;

      contentRef.current
        ?.invoke("scrollToPosition", { position: 0, alignTo: "top", offset: 0, smooth: false })
        .catch(() => {});
    }
  }

  function handleIndicatorLayout(event: LayoutEvent) {
    "main thread";
    indicatorSize.current = event.detail.height;
    config.current.indicatorSize = event.detail.height;
    apply(visual.current.displacement);
  }

  gesture.onBegin((event) => {
    "main thread";

    send({
      type: "begin",
      x: event.params.clientX,
      y: event.params.clientY,
      touchmove: event.params.type === "touchmove",
    });
  });

  gesture.onUpdate((event, manager) => {
    "main thread";

    send(
      {
        type: "move",
        x: event.params.clientX,
        y: event.params.clientY,
        prevented: prevented.current,
      },
      (accepted) => manager.interceptGesture(accepted),
    );
  });

  gesture.onEnd(() => {
    "main thread";
    send({ type: "end" });
  });

  gesture.onTouchesCancel(() => {
    "main thread";
    send({ type: "cancel" });
  });

  function syncConfig(next: typeof currentConfig) {
    "main thread";
    next.indicatorSize = indicatorSize.current;
    config.current = next;
    if (next.disabled) send({ type: "cancel" });
  }

  React.useEffect(() => {
    runOnMainThread(syncConfig)(currentConfig);
  }, [
    threshold,
    displacementMultiplier,
    disabled,
    currentConfig.hasRefresh,
    currentConfig.hasPullStart,
    currentConfig.hasPullMove,
    currentConfig.hasPullEnd,
    currentConfig.hasReady,
  ]);

  React.useEffect(
    () => () => {
      runOnMainThread(stopAnimation)();
    },
    [],
  );

  const phase: PullToRefreshState = state.phase;

  return React.useMemo(
    () => ({
      state: phase,
      threshold,
      contentRef,
      indicatorRef,
      indicatorSize,
      prevented,
      mainThreadProgress,
      gesture,
      resetContact,
      handleScroll,
      handleListScroll,
      handleIndicatorLayout,
    }),
    [
      phase,
      threshold,
      contentRef,
      indicatorRef,
      indicatorSize,
      prevented,
      mainThreadProgress,
      gesture,
      resetContact,
      handleScroll,
      handleListScroll,
      handleIndicatorLayout,
    ],
  );
}
