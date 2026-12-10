import { useMemo } from "@lynx-js/react";
import type { IntrinsicElements } from "@lynx-js/types";
import { checkboxPrimitive, inheritField } from "@seed-design/headless-core";
import { useFieldContext } from "@seed-design/lynx-react-field";
import { createLynxParts } from "@seed-design/lynx-react-create-parts";
import type { UsePressTapReturn } from "@seed-design/lynx-react-use-press-tap";

type ViewProps = IntrinsicElements["view"];

type CheckboxAccessibilityProps = Pick<
  ViewProps,
  | "accessibility-element"
  | "accessibility-role-description"
  | "accessibility-traits"
  | "accessibility-value"
>;

export interface UseCheckboxStateProps {
  /** controlled 선택 상태입니다. 지정하면 press는 `onCheckedChange`만 호출합니다. */
  checked?: boolean;

  /**
   * uncontrolled 초기 선택 상태입니다.
   * @default false
   */
  defaultChecked?: boolean;

  onCheckedChange?: (checked: boolean) => void;

  /**
   * 일부만 선택된 상태입니다. press하면 `!checked`로 전이하며, indeterminate 해제는 부모가 맡습니다.
   * @default false
   */
  indeterminate?: boolean;
}

export interface UseCheckboxProps
  extends
    UseCheckboxStateProps,
    CheckboxAccessibilityProps,
    Pick<
      ViewProps,
      "main-thread:bindtouchstart" | "main-thread:bindtouchend" | "main-thread:bindtouchcancel"
    > {
  /**
   * `true`이면 press, 사용자 tap handler, `onCheckedChange`가 막히고
   * `accessibility-traits` 기본값이 `"disabled"`가 됩니다.
   * `FieldRoot` 안에서 생략하면 Field 값을 따릅니다.
   * @default false
   */
  disabled?: boolean;

  /** 사용자 tap handler입니다. disabled가 아니면 선택 변경 전에 실행됩니다. */
  bindtap?: ViewProps["bindtap"];

  /** disabled가 아닐 때만 `rootProps`에 포함됩니다. */
  "main-thread:bindtap"?: ViewProps["main-thread:bindtap"];

  /**
   * `pressed`의 바탕이 되는 press 판정에 반응하는 Main Thread 콜백입니다. 예를 들어 Scale Feedback의
   * `mainThreadOnPressedChange`를 넘깁니다.
   */
  mainThreadOnPressedChange?: (pressed: boolean) => void;
}

export interface UseCheckboxReturn {
  checked: boolean;
  indeterminate: boolean;
  disabled: boolean;
  /**
   * 누르고 있는 동안 `true`입니다. 스크롤 컨테이너 안에서는 press 지연을 기다리고, 스크롤이 시작되면
   * 꺼지며, 짧은 tap에는 잠깐 켜집니다. `disabled`이면 항상 `false`입니다.
   */
  pressed: boolean;
  /** 선택 상태를 바꿉니다. controlled이면 `onCheckedChange`만 호출합니다. */
  setChecked: (checked: boolean) => void;
  /**
   * Root native view에 펼칩니다. 접근성 기본값은 사용자가 전달한 값보다 우선하지 않습니다.
   * `accessibility-value` 기본값은 indeterminate이면 `"mixed"`, 아니면 `"checked"`·`"not checked"`입니다.
   */
  rootProps: CheckboxAccessibilityProps & Omit<UsePressTapReturn, "pressed">;
}

const checkboxParts = createLynxParts(checkboxPrimitive, {
  root: {
    press: {
      onPress: ({ api }) => {
        api.toggle();
      },
      disabled: (state) => state.disabled,
    },
    native: (state) => ({
      "accessibility-element": true,
      "accessibility-role-description": "checkbox",
      "accessibility-traits": state.disabled ? "disabled" : undefined,
      "accessibility-value": state.indeterminate
        ? "mixed"
        : state.checked
          ? "checked"
          : "not checked",
    }),
  },
});

/**
 * @platform Lynx
 *
 * Checkbox의 선택·indeterminate·disabled 상태, press, 접근성 기본값을 제공하는 headless 훅입니다.
 * 웹 `@seed-design/react-checkbox`와 달리 form 제출 모델이 없어 hidden input을 만들지 않습니다.
 */
export function useCheckbox(props: UseCheckboxProps = {}): UseCheckboxReturn {
  const {
    checked,
    defaultChecked,
    onCheckedChange,
    indeterminate,
    disabled,
    mainThreadOnPressedChange,
    ...partProps
  } = props;

  const fieldState = inheritField(useFieldContext({ strict: false }), { disabled });

  const root = checkboxParts.useRoot({
    checked,
    defaultChecked,
    onCheckedChange,
    indeterminate,
    disabled: fieldState.disabled,
    invalid: fieldState.invalid,
    required: fieldState.required,
  });

  const {
    state,
    interaction: { pressed },
    props: rootProps,
  } = checkboxParts.usePart("root", root, partProps, { mainThreadOnPressedChange });

  const { setChecked } = root.api;

  return useMemo<UseCheckboxReturn>(
    () => ({
      checked: state.checked,
      indeterminate: state.indeterminate,
      disabled: state.disabled,
      pressed,
      setChecked,
      rootProps,
    }),
    [state.checked, state.indeterminate, state.disabled, pressed, setChecked, rootProps],
  );
}
