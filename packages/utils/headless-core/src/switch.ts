import { createToggle } from "./behaviors";
import { primitive } from "./compose";

/** @internal */
export interface SwitchPrimitiveOptions {
  checked?: boolean;
  defaultChecked?: boolean;
  onCheckedChange?: (checked: boolean) => void;
  disabled?: boolean;
  invalid?: boolean;
  required?: boolean;
}

/** @internal */
export interface SwitchPrimitiveState {
  checked: boolean;
}

/** @internal */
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

/** @internal */
export const switchPrimitive = /*#__PURE__*/ (() =>
  primitive<SwitchPrimitiveOptions>("switch")
    .use(createToggle("checked", { locked: (options) => options.disabled ?? false }))
    .define({
      api: ({ checked }) => ({
        /** Programmatic path. Ignores `disabled`. */
        setChecked: checked.set,
        /** User input path. No-op while `disabled`. */
        toggle: checked.toggle,
      }),
      slots: { root: slotState, control: slotState },
    }))();
