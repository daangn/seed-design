import { runOnBackground, useEffect, useMemo, useState } from "@lynx-js/react";
import { useMemoizedFn } from "@lynx-js/lynx-ui-common";
import type { BaseTouchEvent, EventHandler, IntrinsicElements, Target } from "@lynx-js/types";

type MainThreadBindtap = IntrinsicElements["view"]["main-thread:bindtap"];
type MainThreadTouchHandler = NonNullable<IntrinsicElements["view"]["main-thread:bindtouchstart"]>;

type TouchHandler = EventHandler<BaseTouchEvent<Target>>;
type PressStateHandler = TouchHandler & (() => void);

export interface UsePressTapOptions {
  disabled?: boolean;
  /**
   * When `false`, touch events do not update `pressed` state so elements without press feedback
   * avoid rerendering on every touch. Tap handling is unchanged.
   * @default true
   */
  trackPressed?: boolean;
  onTap?: TouchHandler;
  mainThreadOnTap?: MainThreadBindtap;
  /**
   * Consumer's `main-thread:bindtouchstart`. Returns a composed handler that runs this handler
   * and dispatches the pressed-state update to the background thread. Native runs both
   * background and main-thread handlers for the same event, whereas
   * `@lynx-js/react/testing-library` overwrites a single key, so composing them keeps pressed
   * state consistent across both environments.
   */
  mainThreadOnTouchStart?: MainThreadTouchHandler;
  /** Consumer's `main-thread:bindtouchend`. Composed the same way as `mainThreadOnTouchStart`. */
  mainThreadOnTouchEnd?: MainThreadTouchHandler;
  /** Consumer's `main-thread:bindtouchcancel`. Composed the same way as `mainThreadOnTouchStart`. */
  mainThreadOnTouchCancel?: MainThreadTouchHandler;
}

export interface UsePressTapReturn {
  pressed: boolean;
  bindtap: TouchHandler;
  bindtouchstart: PressStateHandler;
  bindtouchend: PressStateHandler;
  bindtouchcancel: PressStateHandler;
  "main-thread:bindtap"?: MainThreadBindtap;
  "main-thread:bindtouchstart"?: MainThreadTouchHandler;
  "main-thread:bindtouchend"?: MainThreadTouchHandler;
  "main-thread:bindtouchcancel"?: MainThreadTouchHandler;
}

/**
 * Hook that provides press/tap interaction state for Lynx elements.
 *
 * - Tracks `pressed` state via touch events.
 * - When `disabled` is true, the element cannot become active and no tap fires.
 * - If the element becomes disabled during a press, the active state is cleared.
 * - `main-thread:bindtap` is included only when `mainThreadOnTap` is provided. It stays bound while
 *   disabled and skips the consumer handler, because ReactLynx re-registers a removed Main Thread
 *   handler as an empty worklet instead of unbinding it.
 * - `main-thread:bindtouch*` is included only when the matching consumer handler is provided.
 *   It runs the consumer handler first, then forwards the press state update to Background.
 */
export function usePressTap(options: UsePressTapOptions = {}): UsePressTapReturn {
  const {
    disabled = false,
    trackPressed = true,
    onTap,
    mainThreadOnTap,
    mainThreadOnTouchStart,
    mainThreadOnTouchEnd,
    mainThreadOnTouchCancel,
  } = options;

  const [pressed, setPressed] = useState(false);

  useEffect(() => {
    if (disabled) setPressed(false);
  }, [disabled]);

  const press = useMemoizedFn(() => {
    "background only";
    if (disabled || !trackPressed) return;
    setPressed(true);
  });

  const reset = useMemoizedFn(() => {
    "background only";
    setPressed(false);
  });

  const handleTap = useMemoizedFn((...args: Parameters<TouchHandler>) => {
    "background only";
    if (disabled) return;
    setPressed(false);
    onTap?.(...args);
  });

  const mainThreadTap = useMemo<MainThreadBindtap>(
    () =>
      mainThreadOnTap
        ? (event) => {
            "main thread";
            if (disabled) return;
            mainThreadOnTap(event);
          }
        : undefined,
    [disabled, mainThreadOnTap],
  );

  const mainThreadTouchStart = useMemo<MainThreadTouchHandler | undefined>(
    () =>
      mainThreadOnTouchStart
        ? (event) => {
            "main thread";
            mainThreadOnTouchStart(event);
            runOnBackground(press)();
          }
        : undefined,
    [mainThreadOnTouchStart, press],
  );

  const mainThreadTouchEnd = useMemo<MainThreadTouchHandler | undefined>(
    () =>
      mainThreadOnTouchEnd
        ? (event) => {
            "main thread";
            mainThreadOnTouchEnd(event);
            runOnBackground(reset)();
          }
        : undefined,
    [mainThreadOnTouchEnd, reset],
  );

  const mainThreadTouchCancel = useMemo<MainThreadTouchHandler | undefined>(
    () =>
      mainThreadOnTouchCancel
        ? (event) => {
            "main thread";
            mainThreadOnTouchCancel(event);
            runOnBackground(reset)();
          }
        : undefined,
    [mainThreadOnTouchCancel, reset],
  );

  return useMemo<UsePressTapReturn>(
    () => ({
      pressed: !disabled && trackPressed && pressed,
      bindtap: handleTap,
      bindtouchstart: press,
      bindtouchend: reset,
      bindtouchcancel: reset,
      ...(mainThreadTap ? { "main-thread:bindtap": mainThreadTap } : {}),
      ...(mainThreadTouchStart ? { "main-thread:bindtouchstart": mainThreadTouchStart } : {}),
      ...(mainThreadTouchEnd ? { "main-thread:bindtouchend": mainThreadTouchEnd } : {}),
      ...(mainThreadTouchCancel ? { "main-thread:bindtouchcancel": mainThreadTouchCancel } : {}),
    }),
    [
      disabled,
      trackPressed,
      pressed,
      handleTap,
      press,
      reset,
      mainThreadTap,
      mainThreadTouchStart,
      mainThreadTouchEnd,
      mainThreadTouchCancel,
    ],
  );
}
