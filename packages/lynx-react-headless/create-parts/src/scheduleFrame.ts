import type { ScheduleFrame } from "@seed-design/headless-core";

/**
 * `ScheduleFrame` backed by background-thread animation frames, for core measure sessions.
 * @internal
 */
export const scheduleFrame: ScheduleFrame = (callback) => {
  "background only";
  const frame = requestAnimationFrame(callback);
  return () => cancelAnimationFrame(frame);
};
