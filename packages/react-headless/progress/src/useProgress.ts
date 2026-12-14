import { elementProps } from "@seed-design/dom-utils";
import { progressPrimitive, type ProgressRootSlotState } from "@seed-design/headless-core";
import { createReactParts } from "@seed-design/react-create-parts";

const stateAttrs = (state: ProgressRootSlotState) => ({ "data-progress-state": state.phase });

const progressParts = /*#__PURE__*/ (() =>
  createReactParts(progressPrimitive, {
    root: {
      attrs: (state: ProgressRootSlotState) => ({
        role: "progressbar",
        "aria-valuenow": state.value,
        "aria-valuemin": state.minValue,
        "aria-valuemax": state.maxValue,
        // TODO: provide translation api for aria-valuetext
        "aria-valuetext": state.indeterminate ? "loading..." : `${state.percent} percent`,
        ...stateAttrs(state),
      }),
    },
    state: { slot: "root", attrs: stateAttrs },
  }))();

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
  const root = progressParts.useRoot(
    { value: props.value, minValue: props.minValue, maxValue: props.maxValue },
    { subscribe: false },
  );

  const rootPart = progressParts.getPart("root", root);
  const { value, indeterminate, percent } = rootPart.state;

  return {
    value,
    indeterminate,
    percent,
    stateProps: progressParts.getPart("state", root).props as ReturnType<typeof elementProps>,
    progressProps: rootPart.props as ReturnType<typeof elementProps>,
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
