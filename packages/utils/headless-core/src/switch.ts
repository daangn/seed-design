import { createToggle } from "./behaviors";
import { primitive } from "./compose";

export interface SwitchPrimitiveOptions {
  checked?: boolean;
  defaultChecked?: boolean;
  onCheckedChange?: (checked: boolean) => void;
  disabled?: boolean;
  /** Web only. */
  invalid?: boolean;
  /** Web only. */
  required?: boolean;
}

export interface SwitchPrimitiveState {
  checked: boolean;
}

export interface SwitchSlotState {
  checked: boolean;
  disabled: boolean;
  invalid: boolean;
  required: boolean;
}

const slotState = (
  state: SwitchPrimitiveState,
  options: SwitchPrimitiveOptions,
): SwitchSlotState => ({
  checked: state.checked,
  disabled: options.disabled ?? false,
  invalid: options.invalid ?? false,
  required: options.required ?? false,
});

export const switchPrimitive = primitive<SwitchPrimitiveOptions>("switch")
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
