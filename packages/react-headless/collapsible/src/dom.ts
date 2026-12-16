/** @internal */
export const getContentId = (id: string) => `collapsible:${id}:content`;

function parseTimes(value: string) {
  return value.split(",").map((time) => {
    const parsed = Number.parseFloat(time);
    if (Number.isNaN(parsed)) return 0;

    return time.trim().endsWith("ms") ? parsed : parsed * 1000;
  });
}

/**
 * Longest computed `duration + delay`, in ms, among transitions that animate `height` on `element`.
 * Returns 0 when nothing animates `height`.
 * @internal
 */
export function getHeightTransitionMs(element: HTMLElement): number {
  const style = getComputedStyle(element);
  const properties = style.transitionProperty.split(",").map((property) => property.trim());
  const durations = parseTimes(style.transitionDuration);
  const delays = parseTimes(style.transitionDelay);

  // CSS repeats shorter duration and delay lists to match the property list.
  return properties.reduce((longest, property, index) => {
    if (property !== "height" && property !== "all") return longest;

    const duration = durations[index % durations.length] ?? 0;
    if (duration <= 0) return longest;

    return Math.max(longest, duration + (delays[index % delays.length] ?? 0));
  }, 0);
}
