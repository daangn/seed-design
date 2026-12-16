import { createToggle, type DismissDetails } from "./behaviors";
import { primitive } from "./compose";

/** @internal */
export interface MenuPrimitiveOptions {
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean, details?: DismissDetails) => void;
  /** Blocks opening; an open menu can still close. @default false */
  disabled?: boolean;
}

/** @internal */
export interface MenuPrimitiveState {
  open: boolean;
}

/** @internal */
export interface MenuTriggerSlotState {
  open: boolean;
  disabled: boolean;
}

/** @internal */
export interface MenuContentSlotState {
  open: boolean;
}

/** @internal */
export interface MenuItemSlotState {
  disabled: boolean;
}

const isDisabled = (options: MenuPrimitiveOptions) => options.disabled ?? false;

/** @internal */
export const menuPrimitive = /*#__PURE__*/ (() =>
  primitive<MenuPrimitiveOptions>("menu")
    .use(
      createToggle("open", {
        guard: (next, _details, options) => !next || !isDisabled(options),
        toggleDetails: { reason: "trigger" },
      }),
    )
    .define({
      api: ({ open }) => ({
        /** Rejects opening while `disabled`. */
        setOpen: open.set,
        /** Reports `{ reason: "trigger" }` unless `details` is given. */
        toggle: open.toggle,
      }),
      slots: {
        trigger: (state, options): MenuTriggerSlotState => ({
          open: state.open,
          disabled: isDisabled(options),
        }),
        content: (state): MenuContentSlotState => ({ open: state.open }),
        item: (_state, options): MenuItemSlotState => ({ disabled: isDisabled(options) }),
      },
    }))();
