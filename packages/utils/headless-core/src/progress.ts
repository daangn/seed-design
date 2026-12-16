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
