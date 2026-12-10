import { useMemo } from "@lynx-js/react";
import type { IntrinsicElements } from "@lynx-js/types";
import { inheritField, switchPrimitive } from "@seed-design/headless-core";
import { useFieldContext } from "@seed-design/lynx-react-field";
import { createLynxParts } from "@seed-design/lynx-react-create-parts";
import type { UsePressTapReturn } from "@seed-design/lynx-react-use-press-tap";

type ViewProps = IntrinsicElements["view"];

export interface UseSwitchStateProps {
  /** controlled 선택 상태입니다. 지정하면 press는 `onCheckedChange`만 호출합니다. */
  checked?: boolean;

  /**
   * uncontrolled 초기 선택 상태입니다.
   * @default false
   */
  defaultChecked?: boolean;

  onCheckedChange?: (checked: boolean) => void;
}

export interface UseSwitchProps
  extends
    UseSwitchStateProps,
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

  /** 사용자 tap handler입니다. disabled가 아니면 선택 상태 전이보다 먼저 실행됩니다. */
  bindtap?: ViewProps["bindtap"];

  /** disabled가 아닐 때만 `rootProps`에 포함됩니다. */
  "main-thread:bindtap"?: ViewProps["main-thread:bindtap"];
}

export type SwitchRootNativeProps = Pick<
  ViewProps,
  | "accessibility-element"
  | "accessibility-role-description"
  | "accessibility-traits"
  | "accessibility-value"
> &
  Omit<UsePressTapReturn, "pressed">;

export interface UseSwitchReturn {
  checked: boolean;
  disabled: boolean;
  /** 누르고 있는 동안 `true`입니다. `disabled`이면 항상 `false`입니다. */
  pressed: boolean;
  /** 선택 상태를 바꿉니다. controlled이면 `onCheckedChange`만 호출합니다. */
  setChecked: (checked: boolean) => void;
  /**
   * Root native view에 펼칩니다. 뒤에 펼친 접근성 props가 기본값을 덮어씁니다.
   * 소비자의 `main-thread:bindtouch*`는 눌림 상태 갱신과 합성된 handler로 포함됩니다.
   */
  rootProps: SwitchRootNativeProps;
}

const switchParts = createLynxParts(switchPrimitive, {
  root: {
    press: {
      onPress: ({ api }) => {
        api.toggle();
      },
      disabled: (state) => state.disabled,
    },
    native: (state) => ({
      "accessibility-element": true,
      "accessibility-role-description": "switch",
      "accessibility-traits": state.disabled ? "disabled" : undefined,
      "accessibility-value": state.checked ? "checked" : "not checked",
    }),
  },
});

/**
 * @platform Lynx
 *
 * Switch의 선택·disabled 상태, press, 접근성 기본값을 제공하는 headless 훅입니다.
 * 웹 `@seed-design/react-switch`와 달리 form 제출 모델이 없어 hidden input을 만들지 않습니다.
 */
export function useSwitch(props: UseSwitchProps = {}): UseSwitchReturn {
  const { checked, defaultChecked, onCheckedChange, disabled, ...partProps } = props;

  const fieldState = inheritField(useFieldContext({ strict: false }), { disabled });

  const root = switchParts.useRoot({
    checked,
    defaultChecked,
    onCheckedChange,
    disabled: fieldState.disabled,
    invalid: fieldState.invalid,
    required: fieldState.required,
  });

  const {
    state,
    interaction: { pressed },
    props: rootProps,
  } = switchParts.usePart("root", root, partProps);

  const { setChecked } = root.api;

  return useMemo<UseSwitchReturn>(
    () => ({
      checked: state.checked,
      disabled: state.disabled,
      pressed,
      setChecked,
      rootProps,
    }),
    [state.checked, state.disabled, pressed, setChecked, rootProps],
  );
}
