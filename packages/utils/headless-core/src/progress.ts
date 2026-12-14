import { primitive } from "./compose";

/** @internal */
export interface ProgressPercentInput {
  /** Indeterminate when not a number. */
  value?: number;
  /** @default 0 */
  minValue?: number;
  /** @default 100 */
  maxValue?: number;
}

/**
 * `complete` when `value` equals `maxValue`, even if it lies outside the range.
 * @internal
 */
export type ProgressPhase = "indeterminate" | "loading" | "complete";

/** @internal */
export interface ProgressPercent {
  indeterminate: boolean;
  /**
   * Position of `value` between `minValue` and `maxValue` on a 0–100 scale. Values outside the
   * range become 0 or 100, and it is 0 when `minValue` equals `maxValue`. -1 when indeterminate.
   */
  percent: number;
  phase: ProgressPhase;
}

/**
 * Closure-free, so a Lynx main thread function can call it.
 * @internal
 */
export function progressPercent({
  value,
  minValue = 0,
  maxValue = 100,
}: ProgressPercentInput): ProgressPercent {
  if (typeof value !== "number") {
    return { indeterminate: true, percent: -1, phase: "indeterminate" };
  }

  const phase = value === maxValue ? "complete" : "loading";
  const range = maxValue - minValue;
  if (range === 0) return { indeterminate: false, percent: 0, phase };

  return {
    indeterminate: false,
    percent: Math.min(100, Math.max(0, ((value - minValue) / range) * 100)),
    phase,
  };
}

/** @internal */
export interface ProgressPrimitiveOptions extends ProgressPercentInput {}

/** @internal */
export interface ProgressRootSlotState extends ProgressPercent {
  /** `undefined` when indeterminate. */
  value: number | undefined;
  minValue: number;
  maxValue: number;
}

/**
 * Holds no state: every slot derives from the options.
 * @internal
 */
export const progressPrimitive = /*#__PURE__*/ (() =>
  primitive<ProgressPrimitiveOptions>("progress").define({
    slots: {
      root: (_state, options): ProgressRootSlotState => {
        const { minValue = 0, maxValue = 100 } = options;
        const resolved = progressPercent({ value: options.value, minValue, maxValue });

        return {
          ...resolved,
          value: resolved.indeterminate ? undefined : options.value,
          minValue,
          maxValue,
        };
      },
    },
  }))();
