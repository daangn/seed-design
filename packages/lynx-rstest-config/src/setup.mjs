import { afterEach, beforeAll, beforeEach } from "@rstest/core";

// Must stay before `./commits.mjs`: see `timers.mjs`.
import { clearPendingTimers, startTrackingTimers } from "./timers.mjs";
import { cancelLynxAnimationFrames, installLynxAnimationFrames } from "./commits.mjs";

// testing-library re-injects the thread globals with `lynxTestingEnv.reset()` after every test.
// No reset runs before the first test, so state changed by modules the test file imports remains.
// e.g. importing the BottomSheet engine (`@lynx-js/motion`) stops the file's first dual-thread render from sending a hydration commit.
// Reset once so the first test starts from the same environment as the others.
beforeAll(() => {
  globalThis.lynxTestingEnv.reset();
  startTrackingTimers();
});

// Installed per test because reset recreates `lynx`. A test file's `beforeEach` may override it.
beforeEach(() => {
  // Cleared here rather than in afterEach so timers scheduled by testing-library's cleanup are included.
  clearPendingTimers();
  installLynxAnimationFrames(globalThis.lynxTestingEnv.backgroundThread.globalThis.lynx);
  installLynxAnimationFrames(globalThis.lynxTestingEnv.mainThread.globalThis.lynx);
});

// Keep the previous test's frames from running on the next test's new `lynx`.
afterEach(() => {
  cancelLynxAnimationFrames();
});
