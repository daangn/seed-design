import { createToggle } from "./behaviors";
import { primitive } from "./compose";

export interface CheckboxPrimitiveOptions {
  checked?: boolean;
  defaultChecked?: boolean;
  onCheckedChange?: (checked: boolean) => void;
  indeterminate?: boolean;
  disabled?: boolean;
  /** Web only. */
  invalid?: boolean;
  /** Web only. */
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
  // Toggling moves to `!checked` regardless of `indeterminate`; the parent clears `indeterminate`.
  .use(createToggle("checked", { locked: (options) => options.disabled ?? false }))
  .define({
    api: ({ checked }) => ({
      /** Programmatic path. Ignores `disabled`. */
      setChecked: checked.set,
      /** User input path. No-op while `disabled`. */
      toggle: checked.toggle,
    }),
    slots: { root: slotState, control: slotState },
  });
