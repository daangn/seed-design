import { createToggle } from "./behaviors";
import { primitive } from "./compose";

/** @internal */
export interface CollapsiblePrimitiveOptions {
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  disabled?: boolean;
}

/** @internal */
export interface CollapsiblePrimitiveState {
  open: boolean;
}

/** @internal */
export interface CollapsibleSlotState {
  open: boolean;
  disabled: boolean;
}

const slotState = (
  state: CollapsiblePrimitiveState,
  options: CollapsiblePrimitiveOptions,
): CollapsibleSlotState => ({
  open: state.open,
  disabled: options.disabled ?? false,
});

/** @internal */
export const collapsiblePrimitive = /*#__PURE__*/ (() =>
  primitive<CollapsiblePrimitiveOptions>("collapsible")
    .use(createToggle("open", { locked: (options) => options.disabled ?? false }))
    .define({
      api: ({ open }) => ({
        /** Programmatic path. Ignores `disabled`. */
        setOpen: open.set,
        /** User input path. No-op while `disabled`. */
        toggle: open.toggle,
      }),
      slots: { root: slotState, trigger: slotState, content: slotState },
    }))();
