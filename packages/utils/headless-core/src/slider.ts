// Portions of the value math are derived from radix-ui/primitives (https://github.com/radix-ui/primitives).
// Used under the MIT License: https://opensource.org/licenses/MIT

/** @internal */
export interface SliderValueOptions {
  min: number;
  max: number;
  /** @default 1 */
  step?: number;
  /** When set, values snap only to these and `step`·`minStepsBetweenThumbs` are ignored. */
  allowedValues?: readonly number[];
  /** @default 0 */
  minStepsBetweenThumbs?: number;
  /** In `"rtl"`, ratio 0 maps to `max`. @default "ltr" */
  dir?: "ltr" | "rtl";
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function decimalCount(value: number): number {
  const [mantissa, exponent] = String(value).toLowerCase().split("e");
  const fraction = mantissa.split(".")[1]?.length ?? 0;
  return fraction + (exponent ? Math.max(0, -Number(exponent)) : 0);
}

function roundValue(value: number, decimals: number): number {
  const factor = 10 ** decimals;
  return Math.round(value * factor) / factor;
}

function safeStep(step: number | undefined): number {
  return step !== undefined && Number.isFinite(step) && step > 0 ? step : 1;
}

/**
 * Position of `value` within `[min, max]` on a 0–100 scale, clamped. 0 when the range is empty.
 * @internal
 */
export function sliderPercent(value: number, min: number, max: number): number {
  if (max === min) return 0;
  return clamp(((value - min) / (max - min)) * 100, 0, 100);
}

/**
 * Converts a horizontal ratio of the root (0 = left edge) to a value. The ratio is not clamped;
 * `snapSliderValue` clamps the result.
 * @internal
 */
export function sliderValueAtRatio(ratio: number, options: SliderValueOptions): number {
  const { min, max } = options;
  return options.dir === "rtl" ? max - ratio * (max - min) : min + ratio * (max - min);
}

/**
 * Index of the entry in `values` closest to `value`. Ties resolve to the lower index.
 * @internal
 */
export function nearestSliderValueIndex(values: readonly number[], value: number): number {
  let index = 0;
  let distance = Math.abs((values[0] ?? value) - value);

  for (let candidate = 1; candidate < values.length; candidate += 1) {
    const candidateDistance = Math.abs(values[candidate] - value);

    if (candidateDistance < distance) {
      index = candidate;
      distance = candidateDistance;
    }
  }

  return index;
}

/**
 * Snaps a value to the closest allowed value, or to the step grid inside `[min, max]`.
 * The grid is rounded to the larger decimal count of `step` and `min`, so fractional bounds such as
 * `min: 0.05, step: 0.1` stay on `0.15`, `0.25`, … without floating point drift.
 * @internal
 */
export function snapSliderValue(value: number, options: SliderValueOptions): number {
  const { allowedValues } = options;
  const min = Math.min(options.min, options.max);
  const max = Math.max(options.min, options.max);
  const candidate = Number.isFinite(value) ? value : min;

  if (allowedValues && allowedValues.length > 0) {
    return allowedValues[nearestSliderValueIndex(allowedValues, candidate)];
  }

  const step = safeStep(options.step);
  const decimals = Math.max(decimalCount(step), decimalCount(min));

  return clamp(roundValue(Math.round((candidate - min) / step) * step + min, decimals), min, max);
}

/**
 * Snaps every value and sorts them ascending. Empty input starts from `[(min + max) / 2]`.
 * @internal
 */
export function normalizeSliderValues(
  values: readonly number[] | undefined,
  options: SliderValueOptions,
): number[] {
  const source = values && values.length > 0 ? values : [(options.min + options.max) / 2];
  return source.map((value) => snapSliderValue(value, options)).sort((a, b) => a - b);
}

function hasMinimumSteps(values: readonly number[], options: SliderValueOptions): boolean {
  const minimumSteps = options.minStepsBetweenThumbs ?? 0;
  if (minimumSteps <= 0 || values.length < 2) return true;
  const required = minimumSteps * safeStep(options.step);

  for (let index = 1; index < values.length; index += 1) {
    const previous = values[index - 1];
    const current = values[index];

    // Tolerates floating point error only, so 0.3 - 0.2 meets 0.1 but 99.5 - 90 does not meet 10.
    const tolerance =
      8 * Number.EPSILON * Math.max(Math.abs(previous), Math.abs(current), required);

    if (current - previous < required - tolerance) return false;
  }

  return true;
}

/** @internal */
export interface SliderValuesChange {
  values: number[];
  /** Index of the changed value after sorting. Differs from the requested index when thumbs cross. */
  index: number;
}

/**
 * Builds the values with `values[index]` replaced by `value`, snapped and sorted.
 * Returns `null` when nothing changes or the result breaks `minStepsBetweenThumbs`.
 * @internal
 */
export function setSliderValueAt(
  values: readonly number[],
  value: number,
  index: number,
  options: SliderValueOptions,
): SliderValuesChange | null {
  const nextValue = snapSliderValue(value, options);
  const next = [...values];
  next[index] = nextValue;
  next.sort((a, b) => a - b);
  if (!options.allowedValues?.length && !hasMinimumSteps(next, options)) return null;
  if (next.every((candidate, candidateIndex) => candidate === values[candidateIndex])) return null;
  return { values: next, index: next.indexOf(nextValue) };
}

/**
 * Moves `value` by `multiplier` steps toward `direction`. With allowed values, steps count entries of
 * that list. The result is unsnapped; pass it to `setSliderValueAt`.
 * @internal
 */
export function stepSliderValue(
  value: number,
  direction: 1 | -1,
  multiplier: number,
  options: SliderValueOptions,
): number {
  const { allowedValues } = options;

  if (!allowedValues || allowedValues.length === 0) {
    return value + safeStep(options.step) * multiplier * direction;
  }

  const sorted = [...allowedValues].sort((a, b) => a - b);
  let current = value;

  for (let count = 0; count < Math.abs(multiplier); count += 1) {
    const index = sorted.indexOf(current);

    if (index === -1) {
      // A value outside the list moves one entry from its closest entry, or stays there at an end.
      const closest = nearestSliderValueIndex(sorted, current);
      current = sorted[closest + direction] ?? sorted[closest];
      continue;
    }

    const next = sorted[index + direction];
    if (next === undefined) break;
    current = next;
  }

  return current;
}

/**
 * Pixels to shift the thumb center so it stays inside the root at both ends.
 * `direction` is 1 for LTR and -1 for RTL.
 * @internal
 */
export function getThumbInBoundsOffset(
  thumbWidth: number,
  percent: number,
  direction: 1 | -1,
): number {
  if (!thumbWidth) return 0;
  const halfWidth = thumbWidth / 2;
  const scaledOffset = (clamp(percent, 0, 100) / 50) * halfWidth;
  return (halfWidth - scaledOffset * direction) * direction;
}

/**
 * Pixels to shift a label so it follows the thumb center but sticks to the track ends instead of
 * overflowing.
 * @internal
 */
export function getStickyLabelOffset(
  labelWidth: number,
  percent: number,
  thumbWidth: number,
  trackWidth: number,
  direction: 1 | -1,
): number {
  if (!labelWidth || !trackWidth) return 0;
  const thumbOffset = getThumbInBoundsOffset(thumbWidth, percent, direction);
  const naturalCenter = (percent / 100) * trackWidth + thumbOffset;
  const halfLabel = labelWidth / 2;
  const center = clamp(naturalCenter, halfLabel, trackWidth - halfLabel);
  return (center - (percent / 100) * trackWidth) * direction;
}

/** @internal */
export interface SliderDragContext {
  /** Current values. Must include the last `setValues` even if it has not rendered yet. */
  values: () => readonly number[];
  /** The drag changed the values. `index` is the grabbed thumb after sorting. */
  setValues: (values: number[], index: number) => void;
  /** A drag that changed the values ended without being canceled. */
  commit: (values: number[]) => void;
}

/** @internal */
export interface SliderDrag {
  /**
   * Starts a drag and returns the grabbed thumb. Without `thumbIndex`, grabs the thumb nearest to
   * `ratio`; without a ratio either, the first `update` decides.
   */
  begin: (ratio: number | null, thumbIndex?: number | null) => number | null;
  /** Moves the grabbed thumb to `ratio`. Returns `true` when the values changed. */
  update: (ratio: number) => boolean;
  /**
   * Ends the drag. If it changed the values since the last commit and was not `canceled`, commits
   * the current `context.values()`, which keeps values the parent changed during the drag.
   */
  end: (canceled?: boolean) => void;
  /** Marks the values as committed by another path, such as a key press, while the drag continues. */
  markCommitted: () => void;
  active: () => boolean;
  /** The grabbed thumb, or `null` outside a drag or before it is decided. */
  index: () => number | null;
}

/**
 * A drag-and-commit session that knows nothing about pointer or touch events. The platform driver
 * converts coordinates to a horizontal ratio of the root and calls `begin`, `update` and `end`;
 * `context` stores and renders the values.
 * @internal
 */
export function createSliderDrag(
  context: SliderDragContext,
  options: () => SliderValueOptions,
): SliderDrag {
  let active = false;
  let index: number | null = null;
  let changed = false;

  const indexAt = (ratio: number) =>
    nearestSliderValueIndex(context.values(), sliderValueAtRatio(ratio, options()));

  return {
    begin: (ratio, thumbIndex) => {
      active = true;
      changed = false;
      index = thumbIndex ?? (ratio === null ? null : indexAt(ratio));
      return index;
    },
    update: (ratio) => {
      if (!active) return false;
      const current = options();
      const values = context.values();
      const requested = sliderValueAtRatio(ratio, current);

      const result = setSliderValueAt(
        values,
        requested,
        index ?? nearestSliderValueIndex(values, requested),
        current,
      );

      if (!result) return false;
      index = result.index;
      changed = true;
      context.setValues(result.values, result.index);
      return true;
    },
    end: (canceled = false) => {
      if (!active) return;
      const shouldCommit = changed && !canceled;
      active = false;
      index = null;
      changed = false;
      if (shouldCommit) context.commit([...context.values()]);
    },
    markCommitted: () => {
      changed = false;
    },
    active: () => active,
    index: () => index,
  };
}
