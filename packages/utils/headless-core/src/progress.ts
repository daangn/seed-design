export interface ProgressPercentInput {
  /** Indeterminate when not a number. */
  value?: number;
  /** @default 0 */
  minValue?: number;
  /** @default 100 */
  maxValue?: number;
}

export interface ProgressPercentOptions {
  /**
   * Keeps `percent` within 0–100 and returns 0 when `minValue` equals `maxValue`.
   * @default true
   */
  clamp?: boolean;
}

export interface ProgressPercent {
  indeterminate: boolean;
  /** Position of `value` between `minValue` and `maxValue` on a 0–100 scale. -1 when indeterminate. */
  percent: number;
}

export function progressPercent(
  { value, minValue = 0, maxValue = 100 }: ProgressPercentInput,
  { clamp = true }: ProgressPercentOptions = {},
): ProgressPercent {
  if (typeof value !== "number") return { indeterminate: true, percent: -1 };

  const range = maxValue - minValue;
  if (!clamp) return { indeterminate: false, percent: ((value - minValue) / range) * 100 };
  if (range === 0) return { indeterminate: false, percent: 0 };

  return {
    indeterminate: false,
    percent: Math.min(100, Math.max(0, ((value - minValue) / range) * 100)),
  };
}
