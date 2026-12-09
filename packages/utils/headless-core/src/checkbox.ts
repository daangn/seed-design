import { createToggle } from "./behaviors";
import { primitive } from "./compose";

export interface CheckboxPrimitiveOptions {
  checked?: boolean;
  defaultChecked?: boolean;
  onCheckedChange?: (checked: boolean) => void;
  indeterminate?: boolean;
  disabled?: boolean;
  /** 웹만 쓴다. */
  invalid?: boolean;
  /** 웹만 쓴다. */
  required?: boolean;
}

export interface CheckboxPrimitiveState {
  checked: boolean;
}

export interface CheckboxSlotState {
  checked: boolean;
  indeterminate: boolean;
  disabled: boolean;
  invalid: boolean;
  required: boolean;
}

const slotState = (
  state: CheckboxPrimitiveState,
  options: CheckboxPrimitiveOptions,
): CheckboxSlotState => ({
  checked: state.checked,
  indeterminate: options.indeterminate ?? false,
  disabled: options.disabled ?? false,
  invalid: options.invalid ?? false,
  required: options.required ?? false,
});

export const checkboxPrimitive = primitive<CheckboxPrimitiveOptions>("checkbox")
  // press하면 indeterminate와 관계없이 `!checked`로 전이한다.
  .use(createToggle("checked", { locked: (options) => options.disabled ?? false }))
  .define({
    api: ({ checked }) => ({
      /** 프로그램 경로. 두 플랫폼의 기존 동작대로 disabled를 확인하지 않는다. */
      setChecked: checked.set,
      /** 사용자 입력 경로. disabled이면 바꾸지 않는다. */
      toggle: checked.toggle,
    }),
    slots: { root: slotState, control: slotState },
  });
