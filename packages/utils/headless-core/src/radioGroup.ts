import { createChoice } from "./behaviors";
import { primitive } from "./compose";

export interface RadioGroupPrimitiveOptions {
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  disabled?: boolean;
  invalid?: boolean;
}

export interface RadioGroupPrimitiveState {
  value: string | undefined;
}

export interface RadioGroupRootSlotState {
  value: string | undefined;
  disabled: boolean;
  invalid: boolean;
}

export interface RadioGroupItemSlotState {
  checked: boolean;
}

export const radioGroupPrimitive = primitive<RadioGroupPrimitiveOptions>("radio-group")
  .use(
    // 선택을 해제하는 경로가 없으므로 `onValueChange`는 항상 문자열을 받는다. item disabled는 각 어댑터가 막는다.
    createChoice("value", { locked: (options) => options.disabled ?? false }),
  )
  .define({
    api: ({ value }) => ({
      /** 프로그램 경로. disabled를 확인하지 않는다. 이미 선택돼 있으면 `false`를 반환한다. */
      setValue: value.select,
      /** 사용자 입력 경로. root가 disabled이면 바꾸지 않고, 선택된 item을 다시 골라도 해제하지 않는다. */
      select: value.toggle,
    }),
    slots: {
      root: (state, options): RadioGroupRootSlotState => ({
        value: state.value,
        disabled: options.disabled ?? false,
        invalid: options.invalid ?? false,
      }),
      /** keyed slot. item은 이 값만 구독하면 다른 item의 선택 변경에 다시 렌더링되지 않는다. */
      item: (state, _options, value): RadioGroupItemSlotState => ({
        checked: state.value === value,
      }),
    },
  });
