// ReactLynx commits schedule a 10s `setTimeout` that tears down removed background snapshot
// instances by id, and testing-library restarts those ids at 0 for every test. In a file that runs
// longer than 10s, the timer would tear down a later test's live instances that reuse the ids.
//
// The wrapper is installed when this module loads, before `commits.mjs` captures `setTimeout`,
// so `commits.mjs` keeps treating it as the real timer when only `Date` is faked.
const pendingTimers = new Set();
let tracking = false;
const originalSetTimeout = globalThis.setTimeout;

globalThis.setTimeout = (callback, ...rest) => {
  if (!tracking) return originalSetTimeout(callback, ...rest);

  const timer = originalSetTimeout(
    (...args) => {
      pendingTimers.delete(timer);
      callback(...args);
    },
    ...rest,
  );

  pendingTimers.add(timer);
  return timer;
};

export function startTrackingTimers() {
  tracking = true;
}

export function clearPendingTimers() {
  for (const timer of pendingTimers) clearTimeout(timer);
  pendingTimers.clear();
}
