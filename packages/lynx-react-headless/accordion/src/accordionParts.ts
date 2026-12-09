import * as React from "@lynx-js/react";
import { accordionPrimitive } from "@seed-design/headless-core";
import { createLynxParts } from "@seed-design/lynx-react-create-parts";
import type { UseAccordionProps, UseAccordionReturn } from "./useAccordion.js";
import type { UseAccordionContext } from "./useAccordionContext.js";

// 공개 진입점(`index.ts`)이 내보내지 않는 내부 모듈이다.

export const accordionParts = createLynxParts(accordionPrimitive, {});

function getOpenValues(values: string[], multiple: boolean): string[] {
  return accordionPrimitive.definition.slots.root({ values }, { multiple }).values;
}

// `useAccordion` 결과(공개 타입)에 인스턴스를 넣지 않고, 인스턴스마다 같은 `toggle` 함수로 찾는다.
// 결과를 펼쳐 새 Provider 값을 만들어도(`{ ...api, variantProps }`) 같은 인스턴스를 찾는다.
export function getAccordionInstance(value: Pick<UseAccordionReturn, "toggle">) {
  return accordionParts.getInstance(value.toggle);
}

/**
 * `useAccordion`과 `AccordionRoot`가 함께 쓴다. `subscribe`가 `false`이면 uncontrolled 열림 변경에 root가 다시
 * 렌더링되지 않고 반환값도 그대로다. 이때 item은 `useSlotState`로 자기 열림 상태만 구독한다.
 */
export function useAccordionRoot(props: UseAccordionProps, subscribe: boolean): UseAccordionReturn {
  const { values: valuesProp, defaultValues, onValuesChange, disabled, multiple } = props;
  const { instance, api, options, state } = accordionParts.useRoot(
    { values: valuesProp, defaultValues, onValuesChange, disabled, multiple },
    { subscribe },
  );
  const { disabled: isDisabled, multiple: isMultiple } = accordionPrimitive.definition.slots.root(
    state,
    options,
  );
  const rawValues = state.values;
  // single 모드에서 매 렌더 새 배열을 만들지 않게 받은 값이 바뀔 때만 다시 고른다.
  const values = React.useMemo(() => getOpenValues(rawValues, isMultiple), [rawValues, isMultiple]);
  const isOpen = React.useCallback((value: string) => values.includes(value), [values]);
  const toggle = React.useCallback(
    (value: string) => {
      "background only";
      api.toggle(value);
    },
    [api],
  );
  React.useState(() => accordionParts.attachInstance(toggle, instance));

  return React.useMemo(
    () => ({ values, disabled: isDisabled, multiple: isMultiple, isOpen, toggle }),
    [values, isDisabled, isMultiple, isOpen, toggle],
  );
}

export const AccordionContext = React.createContext<UseAccordionContext | null>(null);

/** Provider 값을 그대로 읽는다. `values`를 구독하지 않으므로 item이 다른 item의 열림 변경에 다시 렌더링되지 않는다. */
export function useAccordionRootContext(): UseAccordionContext {
  const context = React.useContext(AccordionContext);
  if (!context) {
    throw new Error("useAccordionContext must be used within an AccordionRoot");
  }
  return context;
}

/**
 * `AccordionRoot`의 Provider 값은 uncontrolled 열림 변경에 바뀌지 않는다. 공개 `useAccordionContext`가 그 아래에서도
 * 현재 `values`·`isOpen`을 돌려주도록 열린 값을 구독한다. `useAccordion` 결과가 아닌 값은 그대로 돌려준다.
 */
export function useCurrentAccordionContext<Value extends UseAccordionContext | null>(
  value: Value,
): Value {
  const instance = value ? getAccordionInstance(value) : undefined;
  const rawValues = accordionParts.useSelector(instance, (state) => state.values);

  return React.useMemo(() => {
    if (!value || rawValues === undefined) return value;
    const values = getOpenValues(rawValues, value.multiple);
    return { ...value, values, isOpen: (item: string) => values.includes(item) };
  }, [value, rawValues]);
}
