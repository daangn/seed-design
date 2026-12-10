import { createToggle } from "./behaviors";
import { primitive } from "./compose";

export interface CollapsiblePrimitiveOptions {
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  disabled?: boolean;
}

export interface CollapsiblePrimitiveState {
  open: boolean;
}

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

export const collapsiblePrimitive = primitive<CollapsiblePrimitiveOptions>("collapsible")
  .use(createToggle("open", { locked: (options) => options.disabled ?? false }))
  .define({
    api: ({ open }) => ({
      /** Programmatic path. Ignores `disabled`. */
      setOpen: open.set,
      /** User input path. No-op while `disabled`. */
      toggle: open.toggle,
    }),
    slots: { root: slotState, trigger: slotState, content: slotState },
  });
