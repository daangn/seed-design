import {
  runOnBackground,
  runOnMainThread,
  useCallback,
  useContext,
  useEffect,
  useMainThreadRef,
  useMemo,
  useRef,
} from "@lynx-js/react";
import { useMemoizedFn } from "@lynx-js/lynx-ui-common";
import type { IntrinsicElements, MainThread } from "@lynx-js/types";
import {
  LONG_PRESS_DURATION,
  cancelPress,
  createPressDecision,
  endPress,
  movePress,
  startPress,
} from "./press-decision" with { runtime: "shared" };
import type { PressDecision, PressEnvironment } from "./press-decision";
import { PressDelayContext, ScrollContainerContext } from "./PressContexts";

type ViewProps = IntrinsicElements["view"];
type MainThreadTouchHandler = NonNullable<ViewProps["main-thread:bindtouchstart"]>;
type TapHandler = NonNullable<ViewProps["bindtap"]>;
type MainThreadTapHandler = NonNullable<ViewProps["main-thread:bindtap"]>;

export interface UseMainThreadPressOptions {
  /** Ignores touches and releases an active press. User touch handlers still run. */
  disabled?: boolean;
  /** Runs on the Background Thread only when `pressed` changes. */
  onPressedChange?: (pressed: boolean) => void;
  /** Runs on the Main Thread in the same event as the decision, e.g. Scale Feedback. */
  mainThreadOnPressedChange?: (pressed: boolean) => void;
  /**
   * Runs once on the Background Thread when a press stays shown for `longPressDuration`. The tap
   * that follows its release does not run `onTap` or `mainThreadOnTap`.
   */
  onLongPress?: () => void;
  /** Runs on the Main Thread when the long press is decided. */
  mainThreadOnLongPress?: () => void;
  /** @default 500 */
  longPressDuration?: number;
  /** Returned as `bindtap`. Skipped while disabled and after a long press. */
  onTap?: TapHandler;
  /** Returned as `main-thread:bindtap`. Skipped while disabled and after a long press. */
  mainThreadOnTap?: MainThreadTapHandler;
  /** Consumer handlers. Each runs before the press decision for the same event. */
  mainThreadOnTouchStart?: MainThreadTouchHandler;
  mainThreadOnTouchMove?: MainThreadTouchHandler;
  mainThreadOnTouchEnd?: MainThreadTouchHandler;
  mainThreadOnTouchCancel?: MainThreadTouchHandler;
}

export interface MainThreadPressProps {
  "main-thread:bindtouchstart": MainThreadTouchHandler;
  /**
   * Bound only with a press delay, a long press, or a consumer handler, so other movement never
   * runs a handler.
   */
  "main-thread:bindtouchmove"?: MainThreadTouchHandler;
  "main-thread:bindtouchend": MainThreadTouchHandler;
  "main-thread:bindtouchcancel": MainThreadTouchHandler;
  bindtap?: TapHandler;
  "main-thread:bindtap"?: MainThreadTapHandler;
}

interface ElementPAPI {
  __GetParent?: (element: unknown) => unknown;
  __GetTag: (element: unknown) => string;
}

function isInScrollContainer(element: MainThread.Element | null): boolean {
  "main thread";

  if (!element) return false;
  // MainThread.Element does not expose its parent, so walk the raw element with Element PAPI.
  // Read through globalThis so the worklet transform does not capture the globals as closure values.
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

function toPressDelay(value: number | undefined): number {
  return value !== undefined && Number.isFinite(value) && value > 0 ? value : 0;
}

/**
 * Decides when an element looks pressed, entirely on the Main Thread.
 *
 * Outside scroll containers the press starts on touchstart. Inside a `scroll-view` or `list`, with
 * a delay from `PressDelayContext`, it works like iOS `delaysContentTouches`: the press starts after
 * the delay, moving more than 10px cancels it, and a tap released earlier shows a short press.
 * `onPressedChange` crosses to the Background Thread only when `pressed` changes.
 *
 * With `onLongPress` or `mainThreadOnLongPress`, a press shown for `longPressDuration` becomes a
 * long press: the press stays shown until release and the following tap is skipped. Moving more
 * than 10px before that rules the long press out.
 */
export function useMainThreadPress(options: UseMainThreadPressOptions = {}): MainThreadPressProps {
  const {
    disabled = false,
    onPressedChange,
    mainThreadOnPressedChange,
    onLongPress,
    mainThreadOnLongPress,
    longPressDuration = LONG_PRESS_DURATION,
    onTap,
    mainThreadOnTap,
    mainThreadOnTouchStart,
    mainThreadOnTouchMove,
    mainThreadOnTouchEnd,
    mainThreadOnTouchCancel,
  } = options;

  const delay = toPressDelay(useContext(PressDelayContext));
  const scrollContainer = useContext(ScrollContainerContext);
  // Created on the Main Thread so the decision never shares an object with the Background init value.
  const decisionRef = useMainThreadRef<PressDecision | null>(null);
  const hasBackgroundListener = onPressedChange !== undefined;
  const handlesLongPress = onLongPress !== undefined || mainThreadOnLongPress !== undefined;

  // The Background tap check needs the long press even when only the Main Thread listens to it.
  const hasBackgroundLongPress =
    handlesLongPress && (onLongPress !== undefined || onTap !== undefined);

  const longPressedRef = useRef(false);

  const notifyBackground = useMemoizedFn((pressed: boolean) => {
    "background only";
    onPressedChange?.(pressed);
  });

  const notifyLongPress = useMemoizedFn(() => {
    "background only";
    longPressedRef.current = true;
    onLongPress?.();
  });

  const resetLongPress = useMemoizedFn(() => {
    "background only";
    longPressedRef.current = false;
  });

  // The long press is posted to the Background Thread before the release that produces the tap,
  // so the flag is already set when that tap arrives.
  const handleTap = useMemoizedFn((...args: Parameters<TapHandler>) => {
    "background only";

    if (longPressedRef.current) {
      longPressedRef.current = false;
      return;
    }

    if (disabled) return;
    onTap?.(...args);
  });

  const getDecision = useCallback((): PressDecision => {
    "main thread";

    if (!decisionRef.current) decisionRef.current = createPressDecision();
    return decisionRef.current;
  }, [decisionRef]);

  const createEnvironment = useCallback((): PressEnvironment => {
    "main thread";

    return {
      scheduler: {
        setTimeout: (callback, ms) => setTimeout(callback, ms),
        clearTimeout: (handle) => clearTimeout(handle as ReturnType<typeof setTimeout>),
      },
      onPressedChange: (pressed) => {
        mainThreadOnPressedChange?.(pressed);
        if (hasBackgroundListener) runOnBackground(notifyBackground)(pressed);
      },
      longPress: handlesLongPress
        ? {
            duration: longPressDuration,
            onLongPress: () => {
              mainThreadOnLongPress?.();
              if (hasBackgroundLongPress) runOnBackground(notifyLongPress)();
            },
          }
        : undefined,
    };
  }, [
    mainThreadOnPressedChange,
    hasBackgroundListener,
    notifyBackground,
    handlesLongPress,
    longPressDuration,
    mainThreadOnLongPress,
    hasBackgroundLongPress,
    notifyLongPress,
  ]);

  const handleTouchStart = useCallback(
    (event: MainThread.TouchEvent) => {
      "main thread";

      mainThreadOnTouchStart?.(event);
      const decision = getDecision();
      // A long press without a following tap leaves the Background flag set; clear it before this
      // touch can produce a tap.
      if (decision.longPressed && hasBackgroundLongPress) runOnBackground(resetLongPress)();
      decision.longPressed = false;
      if (disabled) return;

      const inScroll =
        delay > 0 &&
        (scrollContainer ?? isInScrollContainer(event.currentTarget as MainThread.Element));

      if (inScroll || handlesLongPress) {
        startPress(
          decision,
          createEnvironment(),
          event.detail.x,
          event.detail.y,
          inScroll ? delay : 0,
        );
      } else {
        startPress(decision, createEnvironment(), 0, 0, 0);
      }
    },
    [
      mainThreadOnTouchStart,
      disabled,
      delay,
      scrollContainer,
      getDecision,
      handlesLongPress,
      hasBackgroundLongPress,
      resetLongPress,
      createEnvironment,
    ],
  );

  const handleTouchMove = useCallback(
    (event: MainThread.TouchEvent) => {
      "main thread";

      mainThreadOnTouchMove?.(event);
      movePress(getDecision(), createEnvironment(), event.detail.x, event.detail.y);
    },
    [mainThreadOnTouchMove, getDecision, createEnvironment],
  );

  const handleTouchEnd = useCallback(
    (event: MainThread.TouchEvent) => {
      "main thread";

      mainThreadOnTouchEnd?.(event);
      endPress(getDecision(), createEnvironment());
    },
    [mainThreadOnTouchEnd, getDecision, createEnvironment],
  );

  const handleTouchCancel = useCallback(
    (event: MainThread.TouchEvent) => {
      "main thread";

      mainThreadOnTouchCancel?.(event);
      cancelPress(getDecision(), createEnvironment());
    },
    [mainThreadOnTouchCancel, getDecision, createEnvironment],
  );

  const handleMainThreadTap = useMemo<MainThreadTapHandler | undefined>(
    () =>
      mainThreadOnTap
        ? (event) => {
            "main thread";

            if (disabled || getDecision().longPressed) return;
            mainThreadOnTap(event);
          }
        : undefined,
    [mainThreadOnTap, disabled, getDecision],
  );

  const releaseOnMainThread = useCallback(() => {
    "main thread";

    cancelPress(getDecision(), createEnvironment());
  }, [getDecision, createEnvironment]);

  const hasMountedRef = useRef(false);

  useEffect(() => {
    if (!hasMountedRef.current) {
      hasMountedRef.current = true;
      return;
    }

    if (disabled) runOnMainThread(releaseOnMainThread)();
  }, [disabled]);

  return useMemo<MainThreadPressProps>(
    () => ({
      "main-thread:bindtouchstart": handleTouchStart,
      ...(delay > 0 || handlesLongPress || mainThreadOnTouchMove
        ? { "main-thread:bindtouchmove": handleTouchMove }
        : {}),
      "main-thread:bindtouchend": handleTouchEnd,
      "main-thread:bindtouchcancel": handleTouchCancel,
      ...(onTap ? { bindtap: handleTap } : {}),
      ...(handleMainThreadTap ? { "main-thread:bindtap": handleMainThreadTap } : {}),
    }),
    [
      delay,
      handlesLongPress,
      mainThreadOnTouchMove,
      onTap,
      handleTap,
      handleMainThreadTap,
      handleTouchStart,
      handleTouchMove,
      handleTouchEnd,
      handleTouchCancel,
    ],
  );
}
