import { createChoice } from "./behaviors";
import { primitive } from "./compose";

/** @internal */
export interface RadioGroupPrimitiveOptions {
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  disabled?: boolean;
  invalid?: boolean;
}

/** @internal */
export interface RadioGroupPrimitiveState {
  value: string | undefined;
}

/** @internal */
export interface RadioGroupRootSlotState {
  value: string | undefined;
  disabled: boolean;
  invalid: boolean;
}

/** @internal */
export interface RadioGroupItemSlotState {
  checked: boolean;
}

/** @internal */
export const radioGroupPrimitive = /*#__PURE__*/ (() =>
  primitive<RadioGroupPrimitiveOptions>("radio-group")
    // No api deselects, so `onValueChange` only receives strings. Item `disabled` is enforced by
    // platform adapters because it is not a group option.
    .use(createChoice("value", { locked: (options) => options.disabled ?? false }))
    .define({
      api: ({ value }) => ({
        /** Programmatic path. Ignores `disabled`. Returns `false` if already selected. */
        setValue: value.select,
        /** User input path. No-op while `disabled`; selecting the current value never deselects it. */
        select: value.toggle,
      }),
      slots: {
        root: (state, options): RadioGroupRootSlotState => ({
          value: state.value,
          disabled: options.disabled ?? false,
          invalid: options.invalid ?? false,
        }),
        item: (state, _options, value): RadioGroupItemSlotState => ({
          checked: state.value === value,
        }),
      },
    }))();
