// Portions of the value math are derived from radix-ui/primitives (https://github.com/radix-ui/primitives).
// Used under the MIT License: https://opensource.org/licenses/MIT

import { createValue } from "./behaviors";
import { primitive } from "./compose";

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

/** @internal */
export interface SliderPrimitiveOptions extends SliderValueOptions {
  /** Normalized with `normalizeSliderValues`. */
  values?: number[];
  /** Normalized with `normalizeSliderValues`, so it falls back to `[(min + max) / 2]`. */
  defaultValues?: number[];
  onValuesChange?: (values: number[]) => void;
  /**
   * Called when a press that changed the values ends without being canceled, and by value changes
   * that ask to commit.
   */
  onValuesCommit?: (values: number[]) => void;
  disabled?: boolean;
  readOnly?: boolean;
  invalid?: boolean;
}

/** @internal */
export interface SliderPrimitiveState {
  /** Snapped and sorted. */
  values: number[];
  /** The thumb the current press moves, or `null` outside a press or before it is decided. */
  activeThumbIndex: number | null;
  /** The current press slides. The platform decides when a press starts to slide. */
  dragging: boolean;
}

/** @internal */
export interface SliderRootSlotState {
  disabled: boolean;
  readOnly: boolean;
  invalid: boolean;
  dragging: boolean;
  dir: "ltr" | "rtl";
}

/**
 * The slot key is the thumb index.
 * @internal
 */
export interface SliderThumbSlotState extends SliderRootSlotState {
  index: number;
  value: number;
  min: number;
  max: number;
  /** Logical position on a 0–100 scale; RTL mirroring is the platform's. */
  percent: number;
  /** The current press moves this thumb. */
  active: boolean;
}

/** @internal */
export interface SliderRangeSlotState extends SliderRootSlotState {
  /** Lowest thumb percent with several thumbs, 0 with one. */
  startPercent: number;
  /** Highest thumb percent. */
  endPercent: number;
}

/**
 * The slot key is the value of the tick or marker.
 * @internal
 */
export interface SliderMarkSlotState extends SliderRootSlotState {
  value: number;
  percent: number;
}

interface NormalizedValues {
  options: SliderValueOptions;
  result: number[];
}

const normalizedControlledValues = /*#__PURE__*/ new WeakMap<readonly number[], NormalizedValues>();

/**
 * Keeps one normalized array per controlled array and value options, so the controlled accessor
 * returns the same reference for the same options. An already normalized array is returned as is.
 */
function normalizeControlledValues(values: number[], options: SliderValueOptions): number[] {
  const cached = normalizedControlledValues.get(values);

  if (
    cached &&
    cached.options.min === options.min &&
    cached.options.max === options.max &&
    cached.options.step === options.step &&
    cached.options.allowedValues === options.allowedValues
  ) {
    return cached.result;
  }

  const normalized = normalizeSliderValues(values, options);

  const result =
    normalized.length === values.length && normalized.every((value, i) => value === values[i])
      ? values
      : normalized;

  normalizedControlledValues.set(values, { options, result });
  return result;
}

const sliderRootSlot = (
  state: SliderPrimitiveState,
  options: SliderPrimitiveOptions,
): SliderRootSlotState => ({
  disabled: options.disabled ?? false,
  readOnly: options.readOnly ?? false,
  invalid: options.invalid ?? false,
  dragging: state.dragging,
  dir: options.dir ?? "ltr",
});

const none = () => undefined;

/** @internal */
export const sliderPrimitive = /*#__PURE__*/ (() =>
  primitive<SliderPrimitiveOptions>("slider")
    .use(
      createValue("values", {
        value: (options) =>
          options.values === undefined
            ? undefined
            : normalizeControlledValues(options.values, options),
        defaultValue: (options) => normalizeSliderValues(options.defaultValues, options),
        fallback: [] as number[],
      }),
    )
    .use(
      createValue<"activeThumbIndex", SliderPrimitiveOptions, number | null>("activeThumbIndex", {
        value: none,
        defaultValue: none,
        onChange: none,
        fallback: null,
      }),
    )
    .use(
      createValue<"dragging", SliderPrimitiveOptions, boolean>("dragging", {
        value: none,
        defaultValue: none,
        onChange: none,
        fallback: false,
      }),
    )
    .define({
      api: ({ values, activeThumbIndex, dragging }, { get, options }) => {
        const locked = () => Boolean(options().disabled || options().readOnly);
        const commit = (next: number[]) => options().onValuesCommit?.(next);

        // A controlled change stays pending only until its microtask flush. Input after that builds
        // on the values set last, until the parent passes another `values` array as its answer.
        let latest: { values: number[]; source: number[] } | null = null;

        const current = (): readonly number[] => {
          const source = options().values;
          return source !== undefined && latest?.source === source ? latest.values : get().values;
        };

        const setValues = (next: number[]) => {
          const before = latest;
          const source = options().values;
          latest = source === undefined ? null : { values: next, source };

          try {
            values.set(next);
          } catch (error) {
            latest = before;
            throw error;
          }
        };

        const drag = createSliderDrag(
          {
            values: current,
            setValues: (next, index) => {
              activeThumbIndex.set(index);
              setValues(next);
            },
            commit,
          },
          options,
        );

        /**
         * Programmatic path. Snaps and sorts, and ignores `disabled` and `readOnly`. Returns the
         * change so the platform can focus the moved thumb, or `null` when nothing changed.
         */
        const setValueAt = (
          value: number,
          index: number,
          { commit: shouldCommit = false }: { commit?: boolean } = {},
        ): SliderValuesChange | null => {
          const change = setSliderValueAt(current(), value, index, options());
          if (!change) return null;
          setValues(change.values);
          if (!shouldCommit) return change;
          drag.markCommitted();
          commit(change.values);
          return change;
        };

        /** User input path: commits, and is a no-op while `disabled` or `readOnly`. */
        const input = (value: number, index: number) =>
          locked() ? null : setValueAt(value, index, { commit: true });

        return {
          setValueAt,
          /** User input path. Moves the thumb by `multiplier` steps; see `stepSliderValue`. */
          stepBy: (index: number, direction: 1 | -1, multiplier = 1) => {
            const value = current()[index];
            if (value === undefined) return null;
            return input(stepSliderValue(value, direction, multiplier, options()), index);
          },
          /** User input path. Moves the first thumb to the lowest value it can take. */
          setToStart: () => input(options().min, 0),
          /** User input path. Moves the last thumb to the highest value it can take. */
          setToEnd: () => input(options().max, current().length - 1),
          /** The thumb nearest to a horizontal ratio of the root. */
          thumbIndexAt: (ratio: number) =>
            nearestSliderValueIndex(current(), sliderValueAtRatio(ratio, options())),
          /**
           * Starts a press and returns the thumb it moves; see `SliderDrag.begin`. A no-op that
           * returns `null` while `disabled` or `readOnly`.
           */
          beginPress: (ratio: number | null, thumbIndex?: number | null) => {
            if (locked()) return null;
            const index = drag.begin(ratio, thumbIndex);
            activeThumbIndex.set(index);
            return index;
          },
          /** Marks the current press as sliding. No-op outside a press. */
          startDragging: () => {
            if (drag.active()) dragging.set(true);
          },
          /** Moves the pressed thumb to `ratio`. No-op while `disabled` or `readOnly`. */
          movePress: (ratio: number) => !locked() && drag.update(ratio),
          /**
           * Ends the press. Commits when it changed the values, unless it is `canceled` or the
           * slider is `disabled` or `readOnly` at release.
           */
          endPress: (canceled = false) => {
            if (!drag.active()) return;
            activeThumbIndex.set(null);
            dragging.set(false);
            drag.end(canceled || locked());
          },
          isPressing: drag.active,
        };
      },
      slots: {
        root: sliderRootSlot,
        thumb: (state, options, key): SliderThumbSlotState => {
          const index = Number(key);
          const value = state.values[index] ?? options.min;

          return {
            ...sliderRootSlot(state, options),
            index,
            value,
            min: options.min,
            max: options.max,
            percent: sliderPercent(value, options.min, options.max),
            active: state.activeThumbIndex === index,
          };
        },
        range: (state, options): SliderRangeSlotState => {
          const percents = state.values.map((value) =>
            sliderPercent(value, options.min, options.max),
          );

          return {
            ...sliderRootSlot(state, options),
            startPercent: percents.length > 1 ? Math.min(...percents) : 0,
            endPercent: percents.length > 0 ? Math.max(...percents) : 0,
          };
        },
        mark: (state, options, key): SliderMarkSlotState => {
          const value = Number(key);

          return {
            ...sliderRootSlot(state, options),
            value,
            percent: sliderPercent(value, options.min, options.max),
          };
        },
      },
    }))();
