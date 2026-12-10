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
  beginPull,
  cancelPull,
  createPullEngine,
  ease,
  endPull,
  movePull,
  settlePull,
} from "./engine" with { runtime: "shared" };
import type { PullEffect, PullToRefreshContext, PullToRefreshState } from "./engine";

export interface MainThreadProgress {
  value: number;
  onChange?: (value: number) => void;
}

/**
 * Distance (px) the finger must move before the direction is decided, so jitter in the first few px
 * does not steal a horizontal swipe.
 */
const DIRECTION_SLOP = 10;

type ContactDecision = "pending" | "accepted" | "rejected";

export interface UsePullToRefreshProps {
  /** Refresh-ready threshold (px). @default 88 */
  threshold?: number;
  /** Displacement multiplier applied to finger movement before resistance. @default 0.75 */
  displacementMultiplier?: number;
  onPtrPullStart?: (context: PullToRefreshContext) => void;
  onPtrPullMove?: (context: PullToRefreshContext) => void;
  /** Receives the reset context when aborted by cancel or disabled. */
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
  /** For scroll-view Content. Reverts boundary overscroll with `scrollTo`. */
  handleScroll: (event: ScrollEvent) => void;
  /**
   * For list Content. List has no `scrollTo` (Android), so it reverts with `scrollToPosition`.
   */
  handleListScroll: (event: ScrollEvent) => void;
  handleIndicatorLayout: (event: LayoutEvent) => void;
}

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
  const [state, setState] = React.useState<PullToRefreshState>("idle");
  const engine = useMainThreadRef(createPullEngine());
  const contentRef = useMainThreadRef<MainThread.Element>(null);
  const indicatorRef = useMainThreadRef<MainThread.Element>(null);
  const indicatorSize = useMainThreadRef(0);
  const prevented = useMainThreadRef(false);
  const scrollTop = useMainThreadRef(0);

  /**
   * `touching` tells whether the native gesture began again within the same touch: it is cleared on
   * every touchstart and set on the first update. With iOS `enableMultiTouch`, the touchstart event
   * arrives after gesture begin, so setting it on begin would clear it right away.
   */
  const contact = useMainThreadRef<{
    x: number;
    y: number;
    decision: ContactDecision;
    touching: boolean;
  }>({
    x: 0,
    y: 0,
    decision: "rejected",
    touching: false,
  });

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

  function apply(displacement: number) {
    "main thread";
    visual.current.displacement = displacement;
    contentRef.current?.setStyleProperty("transform", `translateY(${displacement}px)`);

    indicatorRef.current?.setStyleProperty(
      "transform",
      `translateY(${Math.min(displacement - (indicatorSize.current || config.current.threshold), 0)}px)`,
    );
  }

  function applyRatio() {
    "main thread";
    const ratio = engine.current.context.displacementRatio;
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
    apply(animation.from + (animation.target - animation.from) * ease(elapsed / 300));

    if (elapsed >= 300) animation.frame = 0;
    else animation.frame = requestAnimationFrame(frame);
  }

  function animate() {
    "main thread";
    stopAnimation();
    visual.current.from = visual.current.displacement;
    visual.current.target = engine.current.context.displacement;
    visual.current.start = Date.now();
    if (visual.current.from === visual.current.target) return;
    visual.current.frame = requestAnimationFrame(frame);
  }

  function settle() {
    "main thread";
    if (engine.current.state !== "loading") return;
    settlePull(engine.current);
    runOnBackground(setState)("idle");
    applyRatio();
    animate();
  }

  const refresh = React.useCallback(async () => {
    "background only";

    try {
      await callbacks.current.onPtrRefresh?.();
    } catch {
      /* A failed refresh uses the same return transition. */
    } finally {
      runOnMainThread(settle)();
    }
  }, []);

  const notify = React.useCallback((effect: PullEffect) => {
    "background only";

    if (effect.type === "start") callbacks.current.onPtrPullStart?.(effect.context);
    else if (effect.type === "move") callbacks.current.onPtrPullMove?.(effect.context);
    else if (effect.type === "end") callbacks.current.onPtrPullEnd?.(effect.context);
    else if (effect.type === "ready") callbacks.current.onPtrReady?.();
  }, []);

  function emit(effects: PullEffect[], previous: PullToRefreshState) {
    "main thread";

    for (const effect of effects) {
      if (
        (effect.type === "start" && config.current.hasPullStart) ||
        (effect.type === "move" && config.current.hasPullMove) ||
        (effect.type === "end" && config.current.hasPullEnd) ||
        (effect.type === "ready" && config.current.hasReady)
      ) {
        runOnBackground(notify)(effect);
      }
    }

    if (previous !== engine.current.state) runOnBackground(setState)(engine.current.state);
    applyRatio();

    for (const effect of effects) {
      if (effect.type === "refresh") runOnBackground(refresh)();
    }
  }

  function resetContact() {
    "main thread";
    prevented.current = false;
    contact.current.touching = false;
  }

  /**
   * A contact that ends before the decision stays pending so the next begin in the same touch
   * continues the decision.
   */
  function releaseContact() {
    "main thread";
    if (contact.current.decision === "accepted") contact.current.decision = "rejected";
  }

  /** Returns false if native scrolling left the boundary during an accepted pull. */
  function trackScroll(event: ScrollEvent): boolean {
    "main thread";
    const nextScrollTop = event.detail.scrollTop;

    if (contact.current.decision === "accepted" && nextScrollTop > 0) {
      scrollTop.current = 0;
      return false;
    }

    scrollTop.current = nextScrollTop;
    return true;
  }

  function handleScroll(event: ScrollEvent) {
    "main thread";
    if (trackScroll(event)) return;
    contentRef.current?.invoke("scrollTo", { offset: 0, index: 0, smooth: false }).catch(() => {});
  }

  function handleListScroll(event: ScrollEvent) {
    "main thread";
    if (trackScroll(event)) return;

    contentRef.current
      ?.invoke("scrollToPosition", { position: 0, alignTo: "top", offset: 0, smooth: false })
      .catch(() => {});
  }

  function handleIndicatorLayout(event: LayoutEvent) {
    "main thread";
    indicatorSize.current = event.detail.height;
    config.current.indicatorSize = event.detail.height;
    apply(visual.current.displacement);
  }

  gesture.onBegin((event) => {
    "main thread";

    // A NativeGesture that ends mid-touch begins again on the next touchmove (observed on iOS).
    // Within the same touch, the original contact continues.
    if (event.params.type !== "touchmove" || !contact.current.touching) {
      contact.current = {
        x: event.params.clientX,
        y: event.params.clientY,
        decision: "pending",
        touching: false,
      };
    }

    beginPull(engine.current, contact.current.y);
  });

  gesture.onUpdate((event, manager) => {
    "main thread";
    const touch = contact.current;
    touch.touching = true;

    if (touch.decision === "pending") {
      const dx = event.params.clientX - touch.x;
      const dy = event.params.clientY - touch.y;
      if (Math.hypot(dx, dy) < DIRECTION_SLOP) return;

      const accepted =
        !config.current.disabled &&
        !prevented.current &&
        engine.current.state === "idle" &&
        scrollTop.current <= 0 &&
        dy > 0 &&
        Math.abs(dy) > Math.abs(dx);

      touch.decision = accepted ? "accepted" : "rejected";
      manager.interceptGesture(accepted);
    }

    if (touch.decision !== "accepted") return;
    stopAnimation();
    const previous = engine.current.state;

    const effects = movePull(
      engine.current,
      config.current,
      event.params.clientY,
      scrollTop.current,
      prevented.current,
    );

    emit(effects, previous);
    apply(engine.current.context.displacement);
  });

  gesture.onEnd(() => {
    "main thread";
    const previous = engine.current.state;
    const effects = endPull(engine.current, config.current);
    releaseContact();
    if (!effects.length) return;
    emit(effects, previous);
    animate();
  });

  gesture.onTouchesCancel(() => {
    "main thread";
    const previous = engine.current.state;
    const effects = cancelPull(engine.current);
    releaseContact();
    if (!effects.length) return;
    emit(effects, previous);
    animate();
  });

  function syncConfig(next: typeof currentConfig) {
    "main thread";
    next.indicatorSize = indicatorSize.current;
    config.current = next;
    if (!next.disabled) return;
    const previous = engine.current.state;
    const effects = cancelPull(engine.current);
    releaseContact();
    if (!effects.length) return;
    emit(effects, previous);
    animate();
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

  return React.useMemo(
    () => ({
      state,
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
      state,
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
