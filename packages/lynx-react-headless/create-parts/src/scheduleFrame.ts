/**
 * Runs `callback` on the next frame and returns a function that cancels it.
 * @internal
 */
export type ScheduleFrame = (callback: () => void) => () => void;

/**
 * `ScheduleFrame` backed by background-thread animation frames, for measure sessions.
 * @internal
 */
export const scheduleFrame: ScheduleFrame = (callback) => {
  "background only";
  const frame = requestAnimationFrame(callback);
  return () => cancelAnimationFrame(frame);
};
