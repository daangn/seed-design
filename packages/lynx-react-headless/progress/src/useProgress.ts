import { useMemo } from "@lynx-js/react";
import type { IntrinsicElements } from "@lynx-js/types";
import { progressPrimitive } from "@seed-design/headless-core";
import { createLynxParts } from "@seed-design/lynx-react-create-parts";

const progressParts = /*#__PURE__*/ (() => createLynxParts(progressPrimitive, {}))();

type ViewProps = IntrinsicElements["view"];

export interface UseProgressProps {
  /** 현재 값입니다. 숫자가 아니면 indeterminate입니다. */
  value?: number;

  /**
   * 최솟값입니다.
   * @default 0
   */
  minValue?: number;

  /**
   * 최댓값입니다.
   * @default 100
   */
  maxValue?: number;
}

/**
 * 진행 단계입니다. `value`가 숫자가 아니면 `"indeterminate"`, `value`가 `maxValue`와 같으면 범위 밖이어도
 * `"complete"`, 그 밖에는 `"loading"`입니다.
 */
export type ProgressPhase = "indeterminate" | "loading" | "complete";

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
  /** `value`가 숫자가 아니면 `true`입니다. */
  indeterminate: boolean;
  /**
   * `minValue`부터 `maxValue`까지에서 `value`의 위치를 0–100으로 나타냅니다.
   * 범위 밖의 값은 0이나 100으로 맞추고, `minValue`와 `maxValue`가 같으면 0입니다.
   * indeterminate이면 -1입니다.
   */
  percent: number;
  /** 진행 단계입니다. */
  phase: ProgressPhase;
  /** Root native view에 펼칩니다. 뒤에 펼친 접근성 props가 기본값을 덮어씁니다. */
  rootProps: ProgressRootNativeProps;
}

/**
 * @platform Lynx
 *
 * 진행률의 determinate 여부, 0–100 진행률, progressbar 접근성 기본값을 제공하는 headless 훅입니다.
 * 웹 `@seed-design/react-progress`와 달리 `aria-*` 대신 `accessibility-value`로
 * `"minimum 0, maximum 100, current 40"` 또는 `"indeterminate"`를 알립니다.
 */
export function useProgress(props: UseProgressProps = {}): UseProgressReturn {
  const { state, options } = progressParts.useRoot(
    { value: props.value, minValue: props.minValue, maxValue: props.maxValue },
    { subscribe: false },
  );

  const { value, minValue, maxValue, indeterminate, percent, phase } =
    progressPrimitive.definition.slots.root(state, options);

  return useMemo<UseProgressReturn>(
    () => ({
      value,
      minValue,
      maxValue,
      indeterminate,
      percent,
      phase,
      rootProps: {
        "accessibility-element": true,
        "accessibility-role-description": "progressbar",
        "accessibility-value": indeterminate
          ? "indeterminate"
          : `minimum ${minValue}, maximum ${maxValue}, current ${value}`,
      },
    }),
    [value, minValue, maxValue, indeterminate, percent, phase],
  );
}
