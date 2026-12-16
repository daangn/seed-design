import type { Schedule } from "@seed-design/headless-core";

/**
 * `Schedule` backed by background-thread timers, for core sessions and behaviors that wait.
 * @internal
 */
export const scheduleTimeout: Schedule = (callback, ms) => {
  "background only";
  const timer = setTimeout(callback, ms);
  return () => clearTimeout(timer);
};
