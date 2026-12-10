import { rs } from "@rstest/core";

// lynx-ui presence waits up to 24 frames for an animation to start. Leave room so open and close finish within one measurement.
const MAX_SETTLE_ROUNDS = 60;

// Use the functions captured at import so measurements settle even when a test replaces rAF with a manual queue or fakes timers.
const realRequestAnimationFrame = globalThis.requestAnimationFrame;
const realSetTimeout = globalThis.setTimeout;

// Same wait as testing-library's waitSchedule. Importing @lynx-js/react here could load a different instance from the test package's.
// When `setTimeout` is faked, the runtime's timers are fake too, so advance one frame. Tests that fake only `Date` keep their clock.
async function waitSchedule() {
  if (rs.isFakeTimers() && globalThis.setTimeout !== realSetTimeout) {
    await rs.advanceTimersByTimeAsync(16);
    return;
  }

  await new Promise((resolve) => realRequestAnimationFrame(() => realSetTimeout(resolve)));
}

// The test environment has no `lynx.requestAnimationFrame`. `setup.mjs` maps it to real frames, and settling waits for pending ones.
// Frames are not counted here when a test overrides it with its own implementation.
const pendingFrames = new Set();

export function installLynxAnimationFrames(lynx) {
  lynx.requestAnimationFrame = (callback) => {
    const handle = realRequestAnimationFrame((time) => {
      pendingFrames.delete(handle);
      callback(time);
    });

    pendingFrames.add(handle);
    return handle;
  };

  lynx.cancelAnimationFrame = (handle) => {
    pendingFrames.delete(handle);
    globalThis.cancelAnimationFrame(handle);
  };
}

export function cancelLynxAnimationFrames() {
  for (const handle of pendingFrames) globalThis.cancelAnimationFrame(handle);
  pendingFrames.clear();
}

// Same condition under which the runtime sets `flushOptions.emptyPatch`. Versions below 0.123 lack the flag, so decide it here.
export function isNonEmpty(payload) {
  const { patchList, delayedRunOnMainThreadData } = JSON.parse(payload.data);

  return (
    patchList.some((patch) => patch.snapshotPatch?.length > 0) ||
    delayedRunOnMainThreadData?.length > 0
  );
}

/**
 * Runs `action`, waits until no more commits arrive and no `lynx.requestAnimationFrame` is pending, and collects every `rLynxChange` payload in between, including hydration.
 *
 * @internal
 */
export async function collectCommits(action) {
  // Look up the app on each call because testing-library recreates the env for every test.
  const app = globalThis.lynxTestingEnv.backgroundThread.globalThis.lynx.getNativeApp();
  const original = app.callLepusMethod;
  const commits = [];

  app.callLepusMethod = function (name, payload, ...rest) {
    if (name === "rLynxChange") commits.push(payload);
    return original.call(this, name, payload, ...rest);
  };

  try {
    await action();
    let settledAt = -1;

    for (let round = 0; settledAt !== commits.length || pendingFrames.size > 0; round++) {
      if (round === MAX_SETTLE_ROUNDS) {
        throw new Error(`Commits did not settle after ${MAX_SETTLE_ROUNDS} schedules.`);
      }

      settledAt = commits.length;
      await waitSchedule();
    }
  } finally {
    app.callLepusMethod = original;
  }

  return commits;
}
