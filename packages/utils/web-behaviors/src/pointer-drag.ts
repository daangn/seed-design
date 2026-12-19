/** @internal */
export function trySetPointerCapture(target: Element | null, pointerId: number): boolean {
  if (!target || typeof target.setPointerCapture !== "function") return false;

  try {
    target.setPointerCapture(pointerId);
    return true;
  } catch {
    return false;
  }
}

/** @internal */
export function hasActivePointerCapture(target: Element | null, pointerId: number): boolean {
  if (!target || typeof target.hasPointerCapture !== "function") return false;

  try {
    return target.hasPointerCapture(pointerId);
  } catch {
    return false;
  }
}

/** @internal */
export function tryReleasePointerCapture(target: Element | null, pointerId: number): boolean {
  if (!target || typeof target.releasePointerCapture !== "function") return false;
  if (!hasActivePointerCapture(target, pointerId)) return false;

  try {
    target.releasePointerCapture(pointerId);
    return true;
  } catch {
    return false;
  }
}

/** @internal */
export interface PointerDragSessionHandlers {
  readonly onMove?: (event: PointerEvent) => void;
  readonly onEnd?: (event: PointerEvent, reason: "up" | "cancel" | "lostcapture") => void;
}

/**
 * Tracks a single active `pointerId` across move/up/cancel/lostpointercapture
 * and guarantees `onEnd` is invoked at most once.
 *
 * @internal
 */
export function listenPointerDragSession(
  target: HTMLElement | null,
  pointerId: number,
  handlers: PointerDragSessionHandlers,
): () => void {
  if (!target) return () => {};

  let finished = false;
  trySetPointerCapture(target, pointerId);

  const handleMove = (event: PointerEvent) => {
    if (finished || event.pointerId !== pointerId) return;
    handlers.onMove?.(event);
  };

  const finish = (event: PointerEvent, reason: "up" | "cancel" | "lostcapture") => {
    if (finished || event.pointerId !== pointerId) return;
    finished = true;
    cleanup();
    handlers.onEnd?.(event, reason);
  };

  const handleUp = (event: PointerEvent) => finish(event, "up");
  const handleCancel = (event: PointerEvent) => finish(event, "cancel");
  const handleLostCapture = (event: PointerEvent) => finish(event, "lostcapture");

  const cleanup = () => {
    target.removeEventListener("pointermove", handleMove);
    target.removeEventListener("pointerup", handleUp);
    target.removeEventListener("pointercancel", handleCancel);
    target.removeEventListener("lostpointercapture", handleLostCapture);
    tryReleasePointerCapture(target, pointerId);
  };

  target.addEventListener("pointermove", handleMove);
  target.addEventListener("pointerup", handleUp);
  target.addEventListener("pointercancel", handleCancel);
  target.addEventListener("lostpointercapture", handleLostCapture);

  return cleanup;
}

/** @internal */
export interface PointerVelocityTracker {
  record(position: number, timeMs: number): void;
  getVelocity(nowMs: number): number;
  reset(): void;
}

/** @internal */
export function createPointerVelocityTracker(maxAgeMs = 80): PointerVelocityTracker {
  let lastPosition: number | null = null;
  let lastTimeMs: number | null = null;
  let velocity = 0;

  return {
    record(position, timeMs) {
      if (lastPosition !== null && lastTimeMs !== null) {
        const elapsed = timeMs - lastTimeMs;

        if (elapsed > 0) {
          const instantaneous = (position - lastPosition) / elapsed;
          velocity = velocity * 0.25 + instantaneous * 0.75;
        }
      }

      lastPosition = position;
      lastTimeMs = timeMs;
    },

    getVelocity(nowMs) {
      if (lastTimeMs === null) return 0;
      return nowMs - lastTimeMs <= maxAgeMs ? velocity : 0;
    },

    reset() {
      lastPosition = null;
      lastTimeMs = null;
      velocity = 0;
    },
  };
}

/** @internal */
export function normalizeWheelDeltaToPx(
  event: Pick<WheelEvent, "deltaY" | "deltaMode">,
  itemSize: number,
  viewportSize: number,
): number {
  const DOM_DELTA_LINE = 1;
  const DOM_DELTA_PAGE = 2;

  if (event.deltaMode === DOM_DELTA_LINE) return event.deltaY * itemSize;
  if (event.deltaMode === DOM_DELTA_PAGE) return event.deltaY * viewportSize;
  return event.deltaY;
}
