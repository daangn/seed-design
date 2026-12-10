import { elementProps } from "@seed-design/dom-utils";
import { progressPercent } from "@seed-design/headless-core";

export interface UseProgressProps {
  /**
   * 진행률의 현재 값입니다. `undefined`이면 indeterminate입니다.
   */
  value?: number;
  /**
   * 진행률의 최솟값입니다.
   * @default 0
   */
  minValue?: number;
  /**
   * 진행률의 최댓값입니다.
   * @default 100
   */
  maxValue?: number;
}

/** @internal */
export type UseProgressReturn = ReturnType<typeof useProgress>;

export function useProgress(props: UseProgressProps) {
  const { value, minValue = 0, maxValue = 100 } = props;

  const { indeterminate, percent } = progressPercent({ value, minValue, maxValue });

  const stateProps = elementProps({
    "data-progress-state":
      value === maxValue ? "complete" : indeterminate ? "indeterminate" : "loading",
  });

  return {
    value,
    indeterminate,
    percent,
    stateProps,
    progressProps: elementProps({
      role: "progressbar",
      "aria-valuenow": indeterminate ? undefined : value,
      "aria-valuemin": minValue,
      "aria-valuemax": maxValue,
      // TODO: provide translation api for aria-valuetext
      "aria-valuetext": indeterminate ? "loading..." : `${percent} percent`,
      ...stateProps,
    }),
  };
}

/** @internal */
export type UseProgressCircleReturn = ReturnType<typeof useProgressCircle>;

// referenced from zag-js/progress
export function useProgressCircle(progress: UseProgressReturn) {
  const circleStyle = {
    "--radius": "calc(var(--size) / 2 - var(--thickness) / 2)",
    cx: "calc(var(--size) / 2)",
    cy: "calc(var(--size) / 2)",
    r: "var(--radius)",
    fill: "transparent",
    strokeWidth: "var(--thickness)",
  };

  return {
    ...progress,
    rootProps: elementProps({
      ...progress.progressProps,
      style: {
        width: "var(--size)",
        height: "var(--size)",
      },
    }),
    trackProps: elementProps({ ...progress.stateProps, style: circleStyle }),
    rangeProps: elementProps({
      ...progress.stateProps,
      style: {
        ...circleStyle,
        "--percent": progress.percent,
        "--circumference": "calc(2 * 3.14159 * var(--radius))",
        "--offset": "calc(var(--circumference) * (100 - var(--percent)) / 100)",
        strokeDashoffset: "calc(var(--circumference) * ((100 - var(--percent)) / 100))",
        strokeDasharray: progress.indeterminate ? undefined : "var(--circumference)",
        transformOrigin: "center",
        transform: "rotate(-90deg)",
        opacity: progress.percent === 0 ? 0 : undefined,
      } as React.CSSProperties,
    }),
  };
}
