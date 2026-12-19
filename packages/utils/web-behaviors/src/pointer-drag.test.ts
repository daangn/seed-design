import { describe, expect, it, mock } from "bun:test";
import {
  createPointerVelocityTracker,
  listenPointerDragSession,
  normalizeWheelDeltaToPx,
} from "./pointer-drag";

describe("pointer-drag", () => {
  it("tracks a single pointerId across move/up and ignores other pointers", () => {
    const target = document.createElement("div");
    const onMove = mock();
    const onEnd = mock();

    const cleanup = listenPointerDragSession(target, 7, { onMove, onEnd });

    target.dispatchEvent(new PointerEvent("pointermove", { pointerId: 99 }));
    expect(onMove).not.toHaveBeenCalled();

    target.dispatchEvent(new PointerEvent("pointermove", { pointerId: 7 }));
    expect(onMove).toHaveBeenCalledTimes(1);

    target.dispatchEvent(new PointerEvent("pointerup", { pointerId: 7 }));
    target.dispatchEvent(new PointerEvent("pointercancel", { pointerId: 7 }));
    expect(onEnd).toHaveBeenCalledTimes(1);
    expect(onEnd.mock.calls[0]?.[1]).toBe("up");

    cleanup();
  });

  it("estimates velocity within maxAgeMs and normalizes wheel delta modes", () => {
    const tracker = createPointerVelocityTracker(80);
    tracker.record(0, 100);
    tracker.record(40, 120);
    expect(tracker.getVelocity(150)).toBeGreaterThan(0);
    expect(tracker.getVelocity(250)).toBe(0);

    tracker.reset();
    expect(tracker.getVelocity(150)).toBe(0);

    expect(normalizeWheelDeltaToPx({ deltaY: 12, deltaMode: 0 }, 40, 200)).toBe(12);
    expect(normalizeWheelDeltaToPx({ deltaY: 2, deltaMode: 1 }, 40, 200)).toBe(80);
    expect(normalizeWheelDeltaToPx({ deltaY: 1, deltaMode: 2 }, 40, 200)).toBe(200);
  });
});
