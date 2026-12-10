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

import { calculateScaleFeedback, isReducedMotion } from "./calculate-scale-feedback.js";
import { warnDeprecatedMotionGlobalProp } from "./deprecated-global-props.js";
import { PreferredMotionContext } from "./PreferredMotionContext.js";
import { ScaleFeedbackDelayContext } from "./ScaleFeedbackDelayContext.js";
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

// Matches the distance at which Lynx iOS recognizes a pan gesture (LynxTouchHandler's 10px swipe threshold).
const DELAYED_PRESS_CANCEL_DISTANCE = 10;

interface ElementPAPI {
  __GetParent?: (element: unknown) => unknown;
  __GetTag: (element: unknown) => string;
}

/** Whether the element sits inside a `scroll-view` or `list`, like iOS `delaysContentTouches`. */
function isInScrollContainer(element: MainThread.Element | null): boolean {
  "main thread";

  if (!element) return false;
  // The MainThread.Element wrapper does not expose its parent, so walk the raw element's ancestors
  // with Element PAPI. Read them from globalThis so the worklet transform does not capture them
  // as free identifiers in the closure.
  const { __GetParent, __GetTag } = globalThis as unknown as ElementPAPI;
  if (typeof __GetParent !== "function") return false;
  let node = __GetParent((element as MainThread.Element & { element?: unknown }).element);

  while (node) {
    const tag = __GetTag(node);
    if (tag === "scroll-view" || tag === "list") return true;
    node = __GetParent(node);
  }

  return false;
}

/** A press delayed inside a scroll container. `timer` is null once the scale has started. */
interface DelayedPress {
  x: number;
  y: number;
  scale: number;
  timer: ReturnType<typeof setTimeout> | null;
}

/** Scales down and back for a tap released before the delay, as iOS delivers it on release. */
function runScaleFeedbackPulse(
  targetRef: RefObject<ScaleFeedbackElement | null>,
  animationRef: RefObject<MainThread.Animation | null>,
  scale: number,
) {
  "main thread";

  const target = targetRef.current;
  if (!target) return;

  animationRef.current?.cancel();

  animationRef.current = target.animate(
    [
      { transform: "scale(1)", offset: 0 },
      { transform: `scale(${scale})`, offset: 0.5 },
      { transform: "scale(1)", offset: 1 },
    ],
    {
      duration: feedbackScaleDuration * 2,
      easing: feedbackScaleTimingFunction,
      fill: "forwards",
    },
  );
}

/** Clears the delayed press. Returns true when its scale had not started yet. */
function clearDelayedPress(pressRef: RefObject<DelayedPress | null>): boolean {
  "main thread";

  const press = pressRef.current;
  pressRef.current = null;
  if (press?.timer == null) return false;
  clearTimeout(press.timer);
  return true;
}

function resetScaleFeedback(
  pressRef: RefObject<DelayedPress | null>,
  targetRef: RefObject<ScaleFeedbackElement | null>,
  animationRef: RefObject<MainThread.Animation | null>,
) {
  "main thread";

  clearDelayedPress(pressRef);
  runScaleFeedback(targetRef, animationRef, 1, 0);
}

function toScaleFeedbackDelay(value: number | undefined): number {
  return value !== undefined && Number.isFinite(value) && value > 0 ? value : 0;
}

function readDeprecatedReducedMotion(motion: unknown): boolean {
  if (motion !== undefined) warnDeprecatedMotionGlobalProp();
  return isReducedMotion(motion);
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
 * `scaleFeedbackDelay` on `SeedProvider` works like iOS `delaysContentTouches`:
 * inside a `scroll-view` or `list`, the scale starts only after the touch is
 * held for that many milliseconds and is cancelled when the touch moves, so a
 * scroll does not flash the feedback. A tap released before the delay plays a
 * short press instead. Outside scroll containers the scale starts immediately.
 * Touch callbacks always run immediately.
 */
export function useScaleFeedback(options: UseScaleFeedbackOptions = {}): UseScaleFeedbackReturn {
  const { disabled = false, onTouchStart, onTouchEnd, onTouchCancel } = options;
  const preferredMotion = useContext(PreferredMotionContext);
  const delay = toScaleFeedbackDelay(useContext(ScaleFeedbackDelayContext));
  const globalProps = useHostGlobalProps() as SeedMotionGlobalProps | undefined;

  const reducedMotion =
    preferredMotion !== undefined
      ? preferredMotion === "reduced"
      : readDeprecatedReducedMotion(globalProps?.motion);

  const targetRef = useMainThreadRef<ScaleFeedbackElement | null>(null);
  const animationRef = useMainThreadRef<MainThread.Animation>(null);
  const scaleRef = useMainThreadRef<number | null>(null);
  const delayedPressRef = useMainThreadRef<DelayedPress | null>(null);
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

  const handleTouchStart = useCallback(
    (event: MainThread.TouchEvent) => {
      "main thread";

      clearDelayedPress(delayedPressRef);

      if (!disabled && !reducedMotion) {
        const scale = scaleRef.current ?? readScaleFeedbackScale(targetRef.current);

        if (scale !== null) {
          scaleRef.current = scale;

          // The target is the trigger itself or inside it, so both belong to the same scroll area.
          if (delay > 0 && isInScrollContainer(targetRef.current)) {
            const press: DelayedPress = {
              x: event.detail.x,
              y: event.detail.y,
              scale,
              timer: null,
            };

            press.timer = setTimeout(() => {
              press.timer = null;
              runScaleFeedback(targetRef, animationRef, scale, feedbackScaleDuration);
            }, delay);

            delayedPressRef.current = press;
          } else {
            runScaleFeedback(targetRef, animationRef, scale, feedbackScaleDuration);
          }
        }
      }

      if (onTouchStart) runOnBackground(onTouchStart)();
    },
    [
      disabled,
      reducedMotion,
      delay,
      scaleRef,
      targetRef,
      animationRef,
      delayedPressRef,
      onTouchStart,
    ],
  );

  const handleTouchMove = useCallback(
    (event: MainThread.TouchEvent) => {
      "main thread";

      const press = delayedPressRef.current;
      if (!press) return;
      const dx = event.detail.x - press.x;
      const dy = event.detail.y - press.y;

      if (dx * dx + dy * dy <= DELAYED_PRESS_CANCEL_DISTANCE * DELAYED_PRESS_CANCEL_DISTANCE) {
        return;
      }

      if (!clearDelayedPress(delayedPressRef)) {
        runScaleFeedback(targetRef, animationRef, 1, feedbackScaleDuration);
      }
    },
    [delayedPressRef, targetRef, animationRef],
  );

  const handleTouchEnd = useCallback(() => {
    "main thread";

    const press = delayedPressRef.current;

    if (clearDelayedPress(delayedPressRef)) {
      runScaleFeedbackPulse(targetRef, animationRef, press!.scale);
    } else {
      runScaleFeedback(targetRef, animationRef, 1, feedbackScaleDuration);
    }

    if (onTouchEnd) runOnBackground(onTouchEnd)();
  }, [delayedPressRef, targetRef, animationRef, onTouchEnd]);

  const handleTouchCancel = useCallback(() => {
    "main thread";

    if (!clearDelayedPress(delayedPressRef)) {
      runScaleFeedback(targetRef, animationRef, 1, feedbackScaleDuration);
    }

    if (onTouchCancel) runOnBackground(onTouchCancel)();
  }, [delayedPressRef, targetRef, animationRef, onTouchCancel]);

  useEffect(() => {
    if (!hasMountedRef.current) {
      hasMountedRef.current = true;
      return;
    }

    if (!disabled && !reducedMotion) return;

    runOnMainThread(resetScaleFeedback)(delayedPressRef, targetRef, animationRef);
  }, [disabled, reducedMotion]);

  const scaleFeedbackTriggerProps = useMemo<ScaleFeedbackTriggerProps>(
    () => ({
      "main-thread:bindtouchstart": handleTouchStart,
      // Without a delay, skip binding touchmove so the main-thread handler does not run on every move.
      ...(delay > 0 ? { "main-thread:bindtouchmove": handleTouchMove } : {}),
      "main-thread:bindtouchend": handleTouchEnd,
      "main-thread:bindtouchcancel": handleTouchCancel,
    }),
    [delay, handleTouchStart, handleTouchMove, handleTouchEnd, handleTouchCancel],
  );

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
    () => ({ scaleFeedbackTriggerProps, scaleFeedbackTargetProps }),
    [scaleFeedbackTriggerProps, scaleFeedbackTargetProps],
  );
}
