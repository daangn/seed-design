// Shared module: main thread functions import it with `with { runtime: "shared" }`, so it must not
// use main-thread-only APIs or module-level state.

/** Same distance as the Lynx iOS pan gesture threshold (LynxTouchHandler's 10px swipe threshold). */
export const PRESS_CANCEL_DISTANCE = 10;

/** How long a tap released before the press delay stays pressed; one Scale Feedback duration. */
export const PRESS_PULSE_DURATION = 150;

export interface PressScheduler {
  setTimeout: (callback: () => void, delay: number) => unknown;
  clearTimeout: (handle: unknown) => void;
}

export interface PressEnvironment {
  scheduler: PressScheduler;
  /** Runs only when `pressed` changes. */
  onPressedChange: (pressed: boolean) => void;
}

/**
 * One touch's press decision, kept in a `MainThreadRef`.
 *
 * `timer` is the pending press delay while `pressed` is false, and the short-tap pulse while
 * `pressed` is true. `cancelOnMove` is set only for delayed presses, which live inside scroll
 * containers.
 */
export interface PressDecision {
  pressed: boolean;
  timer: unknown;
  cancelOnMove: boolean;
  x: number;
  y: number;
}

export function createPressDecision(): PressDecision {
  return { pressed: false, timer: null, cancelOnMove: false, x: 0, y: 0 };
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

/** `delay` > 0 waits before pressing and lets movement cancel the press, like iOS scroll views. */
export function startPress(
  decision: PressDecision,
  env: PressEnvironment,
  x: number,
  y: number,
  delay: number,
): void {
  clearTimer(decision, env);
  decision.x = x;
  decision.y = y;
  decision.cancelOnMove = delay > 0;

  if (delay <= 0) {
    setPressed(decision, env, true);
    return;
  }

  setPressed(decision, env, false);

  decision.timer = env.scheduler.setTimeout(() => {
    decision.timer = null;
    setPressed(decision, env, true);
  }, delay);
}

export function movePress(
  decision: PressDecision,
  env: PressEnvironment,
  x: number,
  y: number,
): void {
  if (!decision.cancelOnMove) return;

  const dx = x - decision.x;
  const dy = y - decision.y;
  if (dx * dx + dy * dy <= PRESS_CANCEL_DISTANCE * PRESS_CANCEL_DISTANCE) return;

  cancelPress(decision, env);
}

/** A release before the delay shows a short press, as iOS delivers such a tap on release. */
export function endPress(decision: PressDecision, env: PressEnvironment): void {
  const waiting = decision.timer !== null && !decision.pressed;
  clearTimer(decision, env);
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

export function cancelPress(decision: PressDecision, env: PressEnvironment): void {
  clearTimer(decision, env);
  decision.cancelOnMove = false;
  setPressed(decision, env, false);
}
