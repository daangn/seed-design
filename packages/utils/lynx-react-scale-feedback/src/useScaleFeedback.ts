import {
  runOnMainThread,
  runOnBackground,
  useCallback,
  useContext,
  useEffect,
  useMainThreadRef,
  useMemo,
  useRef,
} from "@lynx-js/react";
import type { RefObject } from "@lynx-js/react";
import type { IntrinsicElements, MainThread, ViewProps } from "@lynx-js/types";
import {
  feedbackScaleDuration,
  feedbackScaleTimingFunction,
} from "@seed-design/lynx-css/scale-feedback";
import { useMainThreadPress } from "@seed-design/lynx-react-use-press-tap";

import { calculateScaleFeedback, isReducedMotion } from "./calculate-scale-feedback.js";
import { warnDeprecatedMotionGlobalProp } from "./deprecated-global-props.js";
import { PreferredMotionContext } from "./PreferredMotionContext.js";
import { useHostGlobalProps } from "./use-host-global-props.js";

type LynxViewProps = IntrinsicElements["view"] & ViewProps;

type MainThreadLayoutChangeHandler = NonNullable<LynxViewProps["main-thread:bindlayoutchange"]>;
type MainThreadTouchHandler = NonNullable<LynxViewProps["main-thread:bindtouchstart"]>;

interface SeedMotionGlobalProps {
  motion?: unknown;
}

interface ScaleFeedbackElement extends MainThread.Element {
  getComputedStyleProperty(styleName: string): string;
}

export interface UseScaleFeedbackOptions {
  /** Disables Scale Feedback while the target is not interactive. */
  disabled?: boolean;
  /** Runs on the Background Thread immediately after Main Thread touchstart. */
  onTouchStart?: () => void;
  /** Runs on the Background Thread immediately after Main Thread touchend. */
  onTouchEnd?: () => void;
  /** Runs on the Background Thread immediately after Main Thread touchcancel. */
  onTouchCancel?: () => void;
}

export interface ScaleFeedbackTriggerProps {
  "main-thread:bindtouchstart": MainThreadTouchHandler;
  /** Present only while `SeedProvider` sets `scaleFeedbackDelay`; cancels the delayed press on movement. */
  "main-thread:bindtouchmove"?: MainThreadTouchHandler;
  "main-thread:bindtouchend": MainThreadTouchHandler;
  "main-thread:bindtouchcancel": MainThreadTouchHandler;
}

/** The target's transform is owned by Scale Feedback; use a separate layer for other transforms. */
export interface ScaleFeedbackTargetProps {
  flatten: false;
  style: { transformOrigin: string };
  "main-thread:ref": NonNullable<LynxViewProps["main-thread:ref"]>;
  "main-thread:bindlayoutchange": MainThreadLayoutChangeHandler;
}

export interface UseScaleFeedbackReturn {
  /** Spread onto the element that receives touch events. */
  scaleFeedbackTriggerProps: ScaleFeedbackTriggerProps;
  /** Spread onto the element that is measured and scaled. */
  scaleFeedbackTargetProps: ScaleFeedbackTargetProps;
}

function runScaleFeedback(
  targetRef: RefObject<ScaleFeedbackElement | null>,
  animationRef: RefObject<MainThread.Animation | null>,
  scale: number,
  duration: number,
) {
  "main thread";

  const target = targetRef.current;
  if (!target) return;

  let currentTransform = "scale(1)";

  try {
    currentTransform = target.getComputedStyleProperty("transform") || currentTransform;
  } catch {
    // Some non-native runtimes expose the method but cannot evaluate it.
  }

  animationRef.current?.cancel();

  animationRef.current = target.animate(
    [{ transform: currentTransform }, { transform: `scale(${scale})` }],
    {
      duration,
      easing: feedbackScaleTimingFunction,
      fill: "forwards",
    },
  );
}

function readScaleFeedbackScale(target: ScaleFeedbackElement | null): number | null {
  "main thread";

  if (!target) return null;

  let width = 0;
  let height = 0;

  try {
    // Retry at touchstart when no valid layout measurement is cached,
    // including targets that initially reported a 0x0 layout.
    width = Number.parseFloat(target.getComputedStyleProperty("width"));
    height = Number.parseFloat(target.getComputedStyleProperty("height"));
  } catch {
    return null;
  }

  if (width <= 0 || height <= 0 || Number.isNaN(width) || Number.isNaN(height)) return null;

  return calculateScaleFeedback(width, height);
}

// Declared statically: setting it from layoutchange on Android can leave a multi-line textarea
// on the same page at its min-height until the user types.
const targetStyle = { transformOrigin: "center center" };

function readDeprecatedReducedMotion(motion: unknown): boolean {
  if (motion !== undefined) warnDeprecatedMotionGlobalProp();
  return isReducedMotion(motion);
}

export interface UseScaleFeedbackTargetOptions {
  /** Restores the scale immediately and ignores press changes while the target is not interactive. */
  disabled?: boolean;
}

export interface UseScaleFeedbackTargetReturn {
  /** Spread onto the element that is measured and scaled. */
  scaleFeedbackTargetProps: ScaleFeedbackTargetProps;
  /**
   * Main Thread reaction to a press decision. Pass it as `mainThreadOnPressedChange` to the hook that
   * decides the press, so Scale Feedback and the pressed state follow the same decision.
   */
  mainThreadOnPressedChange: (pressed: boolean) => void;
}

/**
 * Scale Feedback target without its own touch handling. The hook that decides the press drives it
 * through `mainThreadOnPressedChange`; omit the target props to render without Scale Feedback.
 */
export function useScaleFeedbackTarget(
  options: UseScaleFeedbackTargetOptions = {},
): UseScaleFeedbackTargetReturn {
  const { disabled = false } = options;
  const preferredMotion = useContext(PreferredMotionContext);
  const globalProps = useHostGlobalProps() as SeedMotionGlobalProps | undefined;

  const reducedMotion =
    preferredMotion !== undefined
      ? preferredMotion === "reduced"
      : readDeprecatedReducedMotion(globalProps?.motion);

  const targetRef = useMainThreadRef<ScaleFeedbackElement | null>(null);
  const animationRef = useMainThreadRef<MainThread.Animation>(null);
  const scaleRef = useMainThreadRef<number | null>(null);
  const suppressed = disabled || reducedMotion;
  const generationCounterRef = useRef(0);
  const generation = useMemo(() => ++generationCounterRef.current, [suppressed]);
  // A pending press timer keeps the callback from its touchstart. Callbacks created before the
  // latest suppression must stay silent even after suppression ends.
  const suppressedGenerationRef = useMainThreadRef(0);
  const hasMountedRef = useRef(false);

  const handleLayoutChange = useCallback(
    (event: MainThread.LayoutChangeEvent) => {
      "main thread";

      targetRef.current = event.currentTarget as ScaleFeedbackElement;
      const width = event.detail?.width ?? event.params?.width ?? 0;
      const height = event.detail?.height ?? event.params?.height ?? 0;

      if (width > 0 && height > 0) {
        scaleRef.current = calculateScaleFeedback(width, height);
      } else {
        scaleRef.current = null;
      }
    },
    [targetRef, scaleRef],
  );

  const mainThreadOnPressedChange = useCallback(
    (pressed: boolean) => {
      "main thread";

      if (suppressed || generation < suppressedGenerationRef.current) return;

      if (!pressed) {
        runScaleFeedback(targetRef, animationRef, 1, feedbackScaleDuration);
        return;
      }

      const scale = scaleRef.current ?? readScaleFeedbackScale(targetRef.current);
      if (scale === null) return;
      scaleRef.current = scale;
      runScaleFeedback(targetRef, animationRef, scale, feedbackScaleDuration);
    },
    [suppressed, generation, suppressedGenerationRef, targetRef, animationRef, scaleRef],
  );

  const suppress = useCallback(
    (suppressedGeneration: number) => {
      "main thread";

      suppressedGenerationRef.current = suppressedGeneration;
      runScaleFeedback(targetRef, animationRef, 1, 0);
    },
    [suppressedGenerationRef, targetRef, animationRef],
  );

  useEffect(() => {
    if (!hasMountedRef.current) {
      hasMountedRef.current = true;
      return;
    }

    if (suppressed) runOnMainThread(suppress)(generation);
  }, [suppressed]);

  const scaleFeedbackTargetProps = useMemo<ScaleFeedbackTargetProps>(
    () => ({
      flatten: false,
      style: targetStyle,
      "main-thread:ref": targetRef,
      "main-thread:bindlayoutchange": handleLayoutChange,
    }),
    [targetRef, handleLayoutChange],
  );

  return useMemo(
    () => ({ scaleFeedbackTargetProps, mainThreadOnPressedChange }),
    [scaleFeedbackTargetProps, mainThreadOnPressedChange],
  );
}

function useMainThreadCallback(callback: (() => void) | undefined) {
  return useMemo<MainThreadTouchHandler | undefined>(
    () =>
      callback
        ? () => {
            "main thread";
            runOnBackground(callback)();
          }
        : undefined,
    [callback],
  );
}

/**
 * Applies SEED Scale Feedback on the Lynx Main Thread.
 *
 * Spread `scaleFeedbackTriggerProps` onto the element that receives touch
 * events and `scaleFeedbackTargetProps` onto the element that should scale.
 * Applying both objects to one element creates Self Scale; applying them to
 * separate elements creates Content Scale.
 *
 * The target's transform is owned by this hook. Use a separate content layer
 * when the element already uses translate, rotate, or another transform.
 *
 * Supported on Lynx Engine 3.6 and later. `preferredMotion: "reduced"` on
 * `SeedProvider` disables scaling. Without it, the deprecated
 * `GlobalProps.motion` fallback is used; only the exact `"reduced"` value
 * disables scaling.
 *
 * The press follows `useMainThreadPress` from `@seed-design/lynx-react-use-press-tap`:
 * with `scaleFeedbackDelay` on `SeedProvider`, a press inside a `scroll-view` or
 * `list` starts after the delay, movement cancels it, and a tap released earlier
 * plays a short press. Touch callbacks always run immediately.
 */
export function useScaleFeedback(options: UseScaleFeedbackOptions = {}): UseScaleFeedbackReturn {
  const { disabled = false, onTouchStart, onTouchEnd, onTouchCancel } = options;

  const { scaleFeedbackTargetProps, mainThreadOnPressedChange } = useScaleFeedbackTarget({
    disabled,
  });

  const scaleFeedbackTriggerProps = useMainThreadPress({
    disabled,
    mainThreadOnPressedChange,
    mainThreadOnTouchStart: useMainThreadCallback(onTouchStart),
    mainThreadOnTouchEnd: useMainThreadCallback(onTouchEnd),
    mainThreadOnTouchCancel: useMainThreadCallback(onTouchCancel),
  });

  return useMemo(
    () => ({ scaleFeedbackTriggerProps, scaleFeedbackTargetProps }),
    [scaleFeedbackTriggerProps, scaleFeedbackTargetProps],
  );
}
