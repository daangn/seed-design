// Shared module: main thread functions import it with `with { runtime: "shared" }`, so it must not
// use main-thread-only APIs or module-level state.

/**
 * Same distance as the Lynx iOS pan gesture threshold (LynxTouchHandler's 10px swipe threshold).
 * @internal
 */
export const PRESS_CANCEL_DISTANCE = 10;

/**
 * How long a tap released before the press delay stays pressed; one Scale Feedback duration.
 * @internal
 */
export const PRESS_PULSE_DURATION = 150;

/**
 * How long a press stays shown before it becomes a long press; the iOS context menu duration.
 * @internal
 */
export const LONG_PRESS_DURATION = 500;

/** @internal */
export interface PressScheduler {
  setTimeout: (callback: () => void, delay: number) => unknown;
  clearTimeout: (handle: unknown) => void;
}

/** @internal */
export interface PressEnvironment {
  scheduler: PressScheduler;
  /** Runs only when `pressed` changes. */
  onPressedChange: (pressed: boolean) => void;
  /** Present only when the element handles a long press. */
  longPress?: { duration: number; onLongPress: () => void };
}

/**
 * One touch's press decision, kept in a `MainThreadRef`.
 *
 * `timer` is the pending press delay while `pressed` is false, and the short-tap pulse while
 * `pressed` is true. `cancelOnMove` is set only for delayed presses, which live inside scroll
 * containers. `longPressTimer` runs while a held press is shown, and `longPressed` stays set from
 * the long press until the next touch starts, so the tap that follows the release can be skipped.
 * @internal
 */
export interface PressDecision {
  pressed: boolean;
  timer: unknown;
  longPressTimer: unknown;
  longPressed: boolean;
  cancelOnMove: boolean;
  x: number;
  y: number;
}

/** @internal */
export function createPressDecision(): PressDecision {
  return {
    pressed: false,
    timer: null,
    longPressTimer: null,
    longPressed: false,
    cancelOnMove: false,
    x: 0,
    y: 0,
  };
}

function setPressed(decision: PressDecision, env: PressEnvironment, pressed: boolean): void {
  if (decision.pressed === pressed) return;
  decision.pressed = pressed;
  env.onPressedChange(pressed);
}

function clearTimer(decision: PressDecision, env: PressEnvironment): void {
  if (decision.timer === null) return;
  env.scheduler.clearTimeout(decision.timer);
  decision.timer = null;
}

function clearLongPressTimer(decision: PressDecision, env: PressEnvironment): void {
  if (decision.longPressTimer === null) return;
  env.scheduler.clearTimeout(decision.longPressTimer);
  decision.longPressTimer = null;
}

function holdPress(decision: PressDecision, env: PressEnvironment): void {
  setPressed(decision, env, true);
  const longPress = env.longPress;
  if (!longPress) return;

  decision.longPressTimer = env.scheduler.setTimeout(() => {
    decision.longPressTimer = null;
    decision.longPressed = true;
    // The press stays shown until release, even if the finger moves afterwards.
    decision.cancelOnMove = false;
    longPress.onLongPress();
  }, longPress.duration);
}

/**
 * `delay` > 0 waits before pressing and lets movement cancel the press, like iOS scroll views.
 * @internal
 */
export function startPress(
  decision: PressDecision,
  env: PressEnvironment,
  x: number,
  y: number,
  delay: number,
): void {
  clearTimer(decision, env);
  clearLongPressTimer(decision, env);
  decision.longPressed = false;
  decision.x = x;
  decision.y = y;
  decision.cancelOnMove = delay > 0;

  if (delay <= 0) {
    holdPress(decision, env);
    return;
  }

  setPressed(decision, env, false);

  decision.timer = env.scheduler.setTimeout(() => {
    decision.timer = null;
    holdPress(decision, env);
  }, delay);
}

/** @internal */
export function movePress(
  decision: PressDecision,
  env: PressEnvironment,
  x: number,
  y: number,
): void {
  if (!decision.cancelOnMove && decision.longPressTimer === null) return;

  const dx = x - decision.x;
  const dy = y - decision.y;
  if (dx * dx + dy * dy <= PRESS_CANCEL_DISTANCE * PRESS_CANCEL_DISTANCE) return;

  if (decision.cancelOnMove) {
    cancelPress(decision, env);
    return;
  }

  // Outside scroll containers movement keeps the press shown but rules out a long press.
  clearLongPressTimer(decision, env);
}

/**
 * A release before the delay shows a short press, as iOS delivers such a tap on release.
 * @internal
 */
export function endPress(decision: PressDecision, env: PressEnvironment): void {
  const waiting = decision.timer !== null && !decision.pressed;
  clearTimer(decision, env);
  clearLongPressTimer(decision, env);
  decision.cancelOnMove = false;

  if (!waiting) {
    setPressed(decision, env, false);
    return;
  }

  setPressed(decision, env, true);

  decision.timer = env.scheduler.setTimeout(() => {
    decision.timer = null;
    setPressed(decision, env, false);
  }, PRESS_PULSE_DURATION);
}

/** @internal */
export function cancelPress(decision: PressDecision, env: PressEnvironment): void {
  clearTimer(decision, env);
  clearLongPressTimer(decision, env);
  decision.cancelOnMove = false;
  setPressed(decision, env, false);
}
