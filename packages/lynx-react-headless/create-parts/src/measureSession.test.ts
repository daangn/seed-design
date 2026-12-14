import { describe, expect, it } from "@rstest/core";
import { createMeasureSession } from "./measureSession";
import type { ScheduleFrame } from "./scheduleFrame";

function createFakeFrames() {
  let queue: { callback: () => void; cancelled: boolean }[] = [];

  const requestFrame: ScheduleFrame = (callback) => {
    const frame = { callback, cancelled: false };
    queue.push(frame);

    return () => {
      frame.cancelled = true;
    };
  };

  const flush = () => {
    const frames = queue;
    queue = [];
    for (const frame of frames) if (!frame.cancelled) frame.callback();
  };

  return { requestFrame, flush, pending: () => queue.filter((frame) => !frame.cancelled).length };
}

function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (error: unknown) => void;

  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });

  return { promise, resolve, reject };
}

async function settle() {
  for (let i = 0; i < 5; i += 1) await Promise.resolve();
}

function setup() {
  const frames = createFakeFrames();
  const state = { open: true, epoch: 1 };

  const session = createMeasureSession({
    requestFrame: frames.requestFrame,
    isActive: () => state.open,
    getEpoch: () => state.epoch,
  });

  return { frames, state, session };
}

describe("createMeasureSession", () => {
  it("resolves to the task result while current", async () => {
    const { session } = setup();
    expect(await session.run(async (isCurrent) => (isCurrent() ? "rect" : "stale"))).toBe("rect");
  });

  it("discards a measurement that ends after a later one starts", async () => {
    const { session } = setup();
    const first = deferred<string>();
    let firstIsCurrent = () => true;

    const firstResult = session.run((isCurrent) => {
      firstIsCurrent = isCurrent;
      return first.promise;
    });

    const secondResult = session.run(async () => "second");
    expect(firstIsCurrent()).toBe(false);

    first.resolve("first");
    expect(await firstResult).toBeUndefined();
    expect(await secondResult).toBe("second");
  });

  it("discards a measurement when the epoch changes", async () => {
    const { session, state } = setup();
    const measured = deferred<string>();
    const result = session.run(() => measured.promise);

    state.epoch = 2;
    measured.resolve("rect");
    expect(await result).toBeUndefined();
  });

  it("discards a measurement when the layer closes", async () => {
    const { session, state } = setup();
    const measured = deferred<string>();
    const result = session.run(() => measured.promise);

    state.open = false;
    measured.resolve("rect");
    expect(await result).toBeUndefined();
  });

  it("discards a measurement after invalidate", async () => {
    const { session } = setup();
    const measured = deferred<string>();
    const result = session.run(() => measured.promise);

    session.invalidate();
    measured.resolve("rect");
    expect(await result).toBeUndefined();
  });

  it("swallows a task error", async () => {
    const { session } = setup();

    expect(
      await session.run(async () => {
        throw new Error("node released");
      }),
    ).toBeUndefined();

    expect(
      await session.run(() => {
        throw new Error("sync");
      }),
    ).toBeUndefined();
  });

  it("tracks every frame while open and stops when closed", async () => {
    const { session, state, frames } = setup();
    let steps = 0;

    session.track(() => {
      steps += 1;
    });

    expect(steps).toBe(1);
    await settle();
    frames.flush();
    await settle();
    expect(steps).toBe(2);

    state.open = false;
    frames.flush();
    await settle();
    expect(steps).toBe(3);
    expect(frames.pending()).toBe(0);
  });

  it("waits for a step to settle before requesting the next frame", async () => {
    const { session, frames } = setup();
    const step = deferred<void>();

    session.track(() => step.promise);
    await settle();
    expect(frames.pending()).toBe(0);

    step.resolve();
    await settle();
    expect(frames.pending()).toBe(1);
  });

  it("keeps tracking after a step throws", async () => {
    const { session, frames } = setup();

    session.track(() => {
      throw new Error("node released");
    });

    await settle();
    expect(frames.pending()).toBe(1);
  });

  it("stops tracking and discards the measurement in flight", async () => {
    const { session, frames } = setup();
    const measured = deferred<string>();
    let result: Promise<string | undefined> | undefined;

    const stop = session.track(() => {
      result = session.run(() => measured.promise);
      return result;
    });

    stop();
    measured.resolve("rect");
    expect(await result).toBeUndefined();
    await settle();
    expect(frames.pending()).toBe(0);
  });

  it("stops every track on dispose and ignores later runs", async () => {
    const { session, frames } = setup();
    let steps = 0;

    session.track(() => {
      steps += 1;
    });

    await settle();
    expect(frames.pending()).toBe(1);

    session.dispose();
    frames.flush();
    await settle();
    expect(steps).toBe(1);
    expect(frames.pending()).toBe(0);

    let called = false;

    expect(
      await session.run(async () => {
        called = true;
        return "rect";
      }),
    ).toBeUndefined();

    expect(called).toBe(false);
  });
});
