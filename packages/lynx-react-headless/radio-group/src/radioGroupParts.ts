import * as React from "@lynx-js/react";
import { radioGroupPrimitive } from "@seed-design/headless-core";
import { createLynxParts } from "@seed-design/lynx-react-create-parts";
import type { UseRadioGroupProps, UseRadioGroupReturn } from "./useRadioGroup.js";
import type { UseRadioGroupContext } from "./useRadioGroupContext.js";

// 공개 진입점(`index.ts`)이 내보내지 않는 내부 모듈이다.

export const radioGroupParts = createLynxParts(radioGroupPrimitive, {});

// `useRadioGroup` 결과(공개 타입)에 인스턴스를 넣지 않고, 인스턴스마다 같은 `setValue` 함수로 찾는다.
// 결과를 펼쳐 새 Provider 값을 만들어도 같은 인스턴스를 찾는다.
export function getRadioGroupInstance(value: Pick<UseRadioGroupReturn, "setValue">) {
  return radioGroupParts.getInstance(value.setValue);
}

/**
 * `useRadioGroup`과 `RadioGroupRoot`가 함께 쓴다. `subscribe`가 `false`이면 uncontrolled 선택 변경에 root가 다시
 * 렌더링되지 않고 반환값도 그대로다. 이때 item은 `useSlotState`로 자기 선택 상태만 구독한다.
 */
export function useRadioGroupRoot(
  props: UseRadioGroupProps,
  subscribe: boolean,
): UseRadioGroupReturn {
  const {
    value: valueProp,
    defaultValue,
    onValueChange,
    disabled: disabledProp,
    invalid: invalidProp,
    "accessibility-element": accessibilityElement = false,
    "accessibility-role-description": accessibilityRoleDescription = "radiogroup",
    "accessibility-traits": accessibilityTraits,
  } = props;
  const { instance, api, options, state } = radioGroupParts.useRoot(
    {
      value: valueProp,
      defaultValue,
      onValueChange,
      disabled: disabledProp,
      invalid: invalidProp,
    },
    { subscribe },
  );
  const { value, disabled, invalid } = radioGroupPrimitive.definition.slots.root(state, options);
  const setValue = React.useCallback(
    (next: string) => {
      "background only";
      api.setValue(next);
    },
    [api],
  );
  React.useState(() => radioGroupParts.attachInstance(setValue, instance));
  const resolvedAccessibilityTraits = accessibilityTraits ?? (disabled ? "disabled" : undefined);

  return React.useMemo<UseRadioGroupReturn>(
    () => ({
      value,
      setValue,
      disabled,
      invalid,
      rootProps: {
        "accessibility-element": accessibilityElement,
        "accessibility-role-description": accessibilityRoleDescription,
        "accessibility-traits": resolvedAccessibilityTraits,
      },
    }),
    [
      value,
      setValue,
      disabled,
      invalid,
      accessibilityElement,
      accessibilityRoleDescription,
      resolvedAccessibilityTraits,
    ],
  );
}

export const RadioGroupContext = React.createContext<UseRadioGroupContext | null>(null);

/** Provider 값을 그대로 읽는다. `value`를 구독하지 않으므로 item이 다른 item의 선택 변경에 다시 렌더링되지 않는다. */
export function useRadioGroupRootContext(): UseRadioGroupContext {
  const context = React.useContext(RadioGroupContext);
  if (!context) {
    throw new Error("useRadioGroupContext must be used within a RadioGroupRoot");
  }
  return context;
}

/**
 * `RadioGroupRoot`의 Provider 값은 uncontrolled 선택 변경에 바뀌지 않는다. 공개 `useRadioGroupContext`가 그 아래에서도
 * 현재 `value`를 돌려주도록 선택 값을 구독한다. `useRadioGroup` 결과가 아닌 값은 그대로 돌려준다.
 */
export function useCurrentRadioGroupContext<Value extends UseRadioGroupContext | null>(
  value: Value,
): Value {
  const instance = value ? getRadioGroupInstance(value) : undefined;
  const current = radioGroupParts.useSelector(instance, (state) => state.value);

  return React.useMemo(() => {
    if (!value || !instance || current === value.value) return value;
    return { ...value, value: current };
  }, [value, instance, current]);
}
