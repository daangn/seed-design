/**
 * Runs `callback` on the next frame and returns a function that cancels it.
 * @internal
 */
export type ScheduleFrame = (callback: () => void) => () => void;

/** @internal */
export interface MeasureSessionOptions {
  requestFrame: ScheduleFrame;
  /** Whether the layer is open. A measurement that ends while closed is discarded. */
  isActive: () => boolean;
  /** The current open epoch. A measurement that ends in another epoch is discarded. */
  getEpoch: () => number;
}

/** @internal */
export interface MeasureSession {
  /**
   * Runs `task` as the latest measurement, which discards every earlier one. Resolves to the task
   * result, or `undefined` when the task threw or the measurement went stale: a later `run`, an
   * `invalidate`, a close, or another epoch. Pass `isCurrent` checks between awaits inside `task`
   * before applying intermediate results.
   */
  run: <T>(task: (isCurrent: () => boolean) => T | Promise<T>) => Promise<T | undefined>;
  /**
   * Calls `step` now and again on the next frame after each call settles, while open. Returns a
   * function that stops tracking and invalidates the measurement in flight.
   */
  track: (step: () => unknown) => () => void;
  /** Discards the measurements in flight. */
  invalidate: () => void;
  /** Invalidates, stops every track, and makes later runs resolve to `undefined`. */
  dispose: () => void;
}

/**
 * Discards async measurement results that a later measurement, a close, or a reopen made stale.
 * The driver keeps the native measuring and the position computation.
 * @internal
 */
export function createMeasureSession(options: MeasureSessionOptions): MeasureSession {
  const { requestFrame, isActive, getEpoch } = options;
  const tracks = new Set<() => void>();
  let version = 0;
  let disposed = false;

  const invalidate = () => {
    version += 1;
  };

  const run: MeasureSession["run"] = async (task) => {
    if (disposed) return undefined;
    const runVersion = ++version;
    const epoch = getEpoch();
    const isCurrent = () => runVersion === version && isActive() && getEpoch() === epoch;

    try {
      const result = await task(isCurrent);
      return isCurrent() ? result : undefined;
    } catch {
      // A native node can disappear while an async query is in flight.
      return undefined;
    }
  };

  const track: MeasureSession["track"] = (step) => {
    if (disposed) return () => {};
    let stopped = false;
    let cancelFrame: (() => void) | undefined;

    const tick = async () => {
      cancelFrame = undefined;

      try {
        await step();
      } catch {
        // Keep tracking; the next frame measures again.
      }

      if (!stopped && isActive()) cancelFrame = requestFrame(tick);
    };

    const stop = () => {
      if (stopped) return;
      stopped = true;
      tracks.delete(stop);
      cancelFrame?.();
      invalidate();
    };

    tracks.add(stop);
    void tick();
    return stop;
  };

  return {
    run,
    track,
    invalidate,
    dispose: () => {
      disposed = true;
      invalidate();
      for (const stop of [...tracks]) stop();
    },
  };
}
