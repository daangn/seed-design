// Unchanged measurements taken on consecutive frames before the checks spread out.
const SETTLE_FRAMES = 3;
// A scroll fling or a late transition can hold still for several frames and then move again, so
// the checks spread out to this gap before tracking stops.
const MAX_CHECK_GAP_FRAMES = 64;

/** @internal */
export interface PositionTracker {
  /** Measures again from the next frame, as if the position had just changed. */
  wake: () => void;
  stop: () => void;
}

/**
 * Calls `measure` now and on later frames for as long as the position can still be changing.
 * `measure` resolves to whether the position changed. After `SETTLE_FRAMES` unchanged results
 * the gap between calls doubles, and past `MAX_CHECK_GAP_FRAMES` no frame is requested until
 * `wake`. With `always`, `measure` runs every frame until `stop`.
 *
 * @internal
 */
export function createPositionTracker(
  measure: () => Promise<boolean>,
  always: boolean,
): PositionTracker {
  "background only";
  let stopped = false;
  let frame: number | undefined;
  let framesLeft = 0;
  let unchanged = 0;
  let measuring = false;
  let wokenWhileMeasuring = false;

  const handleFrame = () => {
    frame = undefined;
    if (stopped) return;
    framesLeft -= 1;
    if (framesLeft > 0) frame = requestAnimationFrame(handleFrame);
    else run();
  };

  const measureIn = (frames: number) => {
    framesLeft = frames;
    if (frame === undefined) frame = requestAnimationFrame(handleFrame);
  };

  const handleResult = (changed: boolean) => {
    measuring = false;
    if (stopped) return;
    unchanged = changed || wokenWhileMeasuring ? 0 : unchanged + 1;

    if (always || unchanged < SETTLE_FRAMES) {
      measureIn(1);
      return;
    }

    const gap = 2 ** (unchanged - SETTLE_FRAMES + 1);
    if (gap <= MAX_CHECK_GAP_FRAMES) measureIn(gap);
  };

  const run = () => {
    measuring = true;
    wokenWhileMeasuring = false;
    void measure().then(handleResult, () => handleResult(false));
  };

  run();

  return {
    wake() {
      if (stopped) return;
      unchanged = 0;
      if (measuring) wokenWhileMeasuring = true;
      else measureIn(1);
    },
    stop() {
      stopped = true;
      if (frame !== undefined) cancelAnimationFrame(frame);
    },
  };
}
