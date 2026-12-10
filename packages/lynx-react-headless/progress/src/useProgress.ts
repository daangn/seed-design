import { useMemo } from "@lynx-js/react";
import type { IntrinsicElements } from "@lynx-js/types";
import { progressPercent } from "@seed-design/headless-core";

type ViewProps = IntrinsicElements["view"];

export interface UseProgressProps {
  /** Current value. Indeterminate when not a number. */
  value?: number;

  /**
   * Minimum value.
   * @default 0
   */
  minValue?: number;

  /**
   * Maximum value.
   * @default 100
   */
  maxValue?: number;
}

export type ProgressRootNativeProps = Required<
  Pick<
    ViewProps,
    "accessibility-element" | "accessibility-role-description" | "accessibility-value"
  >
>;

export interface UseProgressReturn {
  value: number | undefined;
  minValue: number;
  maxValue: number;
  /** `true` when `value` is not a number. */
  indeterminate: boolean;
  /**
   * Position of `value` between `minValue` and `maxValue` on a 0–100 scale.
   * Values outside the range become 0 or 100, and it is 0 when `minValue` equals `maxValue`.
   * -1 when indeterminate.
   */
  percent: number;
  /** Spread onto the Root native view. Accessibility props spread later override the defaults. */
  rootProps: ProgressRootNativeProps;
}

/**
 * @platform Lynx
 *
 * Headless hook providing whether progress is determinate, the 0–100 progress, and progressbar accessibility defaults.
 * Unlike web `@seed-design/react-progress`, it announces `accessibility-value`
 * such as `"minimum 0, maximum 100, current 40"` or `"indeterminate"` instead of `aria-*`.
 */
export function useProgress(props: UseProgressProps = {}): UseProgressReturn {
  const { value, minValue = 0, maxValue = 100 } = props;

  return useMemo<UseProgressReturn>(() => {
    const { indeterminate, percent } = progressPercent({ value, minValue, maxValue });

    return {
      value,
      minValue,
      maxValue,
      indeterminate,
      percent,
      rootProps: {
        "accessibility-element": true,
        "accessibility-role-description": "progressbar",
        "accessibility-value": indeterminate
          ? "indeterminate"
          : `minimum ${minValue}, maximum ${maxValue}, current ${value}`,
      },
    };
  }, [value, minValue, maxValue]);
}
