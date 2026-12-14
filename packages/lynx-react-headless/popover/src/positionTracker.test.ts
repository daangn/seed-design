import { beforeEach, describe, expect, it } from "@rstest/core";

import { createPositionTracker } from "./positionTracker.js";

const frames = new Map<number, () => void>();
let handles = 0;
let frame = 0;
// The frame of each `measure` call. The call made on creation is frame 0.
let measuredAt: number[];

function settle() {
  return new Promise((resolve) => {
    setTimeout(resolve, 0);
  });
}

// Runs the callbacks requested for each frame, then lets the measurement they start settle.
async function advance(count = 1) {
  for (let index = 0; index < count; index += 1) {
    frame += 1;
    for (const handle of [...frames.keys()]) {
      const callback = frames.get(handle);
      frames.delete(handle);
      callback?.();
    }
    await settle();
  }
}

// Resolves to `results` in order, then to "unchanged".
function measureWith(results: boolean[] = []) {
  return async () => {
    measuredAt.push(frame);
    return results.shift() ?? false;
  };
}

beforeEach(() => {
  frames.clear();
  frame = 0;
  measuredAt = [];
  const requestAnimationFrame = (callback: () => void) => {
    handles += 1;
    frames.set(handles, callback);
    return handles;
  };
  const cancelAnimationFrame = (handle: number) => {
    frames.delete(handle);
  };
  for (const target of [
    lynxTestingEnv.backgroundThread.globalThis,
    lynxTestingEnv.mainThread.globalThis,
    globalThis,
  ] as Array<Record<string, unknown>>) {
    target["requestAnimationFrame"] = requestAnimationFrame;
    target["cancelAnimationFrame"] = cancelAnimationFrame;
  }
});

describe("createPositionTracker", () => {
  it("spreads the checks out and stops requesting frames once the position stays the same", async () => {
    createPositionTracker(measureWith(), false);
    await settle();

    await advance(130);
    expect(measuredAt).toEqual([0, 1, 2, 4, 8, 16, 32, 64, 128]);
    expect(frames.size).toBe(0);

    await advance(200);
    expect(measuredAt).toHaveLength(9);
  });

  it("measures on every frame while the position keeps changing", async () => {
    createPositionTracker(measureWith([true, true, true, true]), false);
    await settle();

    await advance(12);
    // Changed through frame 3, then unchanged on 4, 5 and 6 before the checks spread out.
    expect(measuredAt).toEqual([0, 1, 2, 3, 4, 5, 6, 8, 12]);
  });

  it("measures again from the next frame when woken after it stopped", async () => {
    const tracker = createPositionTracker(measureWith(), false);
    await settle();
    await advance(130);
    measuredAt = [];

    tracker.wake();
    // Waking twice in the same frame still requests a single frame.
    tracker.wake();
    expect(frames.size).toBe(1);
    await advance(10);

    expect(measuredAt).toEqual([131, 132, 133, 135, 139]);
  });

  it("cuts a long wait short when woken", async () => {
    const tracker = createPositionTracker(measureWith(), false);
    await settle();
    // Measured on frame 32 and waiting for frame 64.
    await advance(40);
    measuredAt = [];

    tracker.wake();
    await advance(3);

    expect(measuredAt).toEqual([41, 42, 43]);
  });

  it("keeps the per-frame pace when woken while a measurement is in flight", async () => {
    let finish: ((changed: boolean) => void) | undefined;
    const tracker = createPositionTracker(() => {
      measuredAt.push(frame);
      if (frame !== 4) return Promise.resolve(false);
      const { promise, resolve } = Promise.withResolvers<boolean>();
      finish = resolve;
      return promise;
    }, false);
    await settle();
    // Unchanged on 0, 1 and 2, so it measures on 4 and would then wait for 8.
    await advance(4);
    expect(frames.size).toBe(0);

    tracker.wake();
    finish?.(false);
    await settle();
    await advance(5);

    expect(measuredAt).toEqual([0, 1, 2, 4, 5, 6, 7, 9]);
  });

  it("measures on every frame with `always`", async () => {
    createPositionTracker(measureWith(), true);
    await settle();

    await advance(200);

    expect(measuredAt).toHaveLength(201);
    expect(frames.size).toBe(1);
  });

  it("counts a failed measurement as unchanged", async () => {
    createPositionTracker(() => {
      measuredAt.push(frame);
      return Promise.reject(new Error("measurement failed"));
    }, false);
    await settle();

    await advance(8);

    expect(measuredAt).toEqual([0, 1, 2, 4, 8]);
  });

  it("requests no frame after stop, even for a measurement or a frame that outlives it", async () => {
    let finish: ((changed: boolean) => void) | undefined;
    const tracker = createPositionTracker(() => {
      measuredAt.push(frame);
      if (frame !== 1) return Promise.resolve(true);
      const { promise, resolve } = Promise.withResolvers<boolean>();
      finish = resolve;
      return promise;
    }, false);
    await settle();
    const [pendingFrame] = [...frames.values()];
    await advance(1);

    tracker.stop();
    finish?.(true);
    await settle();
    // A frame the host failed to cancel.
    pendingFrame?.();
    tracker.wake();
    await advance(5);

    expect(measuredAt).toEqual([0, 1]);
    expect(frames.size).toBe(0);
  });

  it("cancels the pending frame on stop", async () => {
    const tracker = createPositionTracker(measureWith(), false);
    await settle();
    expect(frames.size).toBe(1);

    tracker.stop();

    expect(frames.size).toBe(0);
  });
});
