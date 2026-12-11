import { createSelection, selectedKeys } from "./behaviors";
import { primitive } from "./compose";

/** @internal */
export interface AccordionPrimitiveOptions {
  values?: string[];
  defaultValues?: string[];
  onValuesChange?: (values: string[]) => void;
  disabled?: boolean;
  multiple?: boolean;
}

/** @internal */
export interface AccordionPrimitiveState {
  /** Raw values; in single mode only the first entry is considered open. */
  values: string[];
}

/** @internal */
export interface AccordionRootSlotState {
  /** Open item values; at most one in single mode. */
  values: string[];
  disabled: boolean;
  multiple: boolean;
}

/** @internal */
export interface AccordionItemSlotState {
  open: boolean;
}

/** @internal */
export const accordionPrimitive = /*#__PURE__*/ (() =>
  primitive<AccordionPrimitiveOptions>("accordion")
    .use(
      createSelection("values", {
        multiple: (options) => options.multiple ?? false,
        // Locks user input path only; per-item disabled is enforced by platform adapters.
        locked: (options) => options.disabled ?? false,
      }),
    )
    .define({
      api: ({ values }) => ({
        /** Programmatic path. Ignores `disabled`. Returns `false` if already open. */
        open: values.select,
        /** Programmatic path. Ignores `disabled`. Returns `false` if already closed. */
        close: values.deselect,
        /** User input path. No-op while `disabled`. */
        toggle: values.toggle,
      }),
      slots: {
        root: (state, options): AccordionRootSlotState => ({
          values: selectedKeys(state.values, options.multiple ?? false),
          disabled: options.disabled ?? false,
          multiple: options.multiple ?? false,
        }),
        item: (state, options, value): AccordionItemSlotState => ({
          open: selectedKeys(state.values, options.multiple ?? false).includes(value),
        }),
      },
    }))();
