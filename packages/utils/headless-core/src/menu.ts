import { createToggle, dismissGuard, type DismissReason } from "./behaviors";
import { primitive } from "./compose";

/**
 * Each platform emits only the subset of reasons it can detect.
 * @internal
 */
export type MenuOpenChangeReason =
  | "trigger"
  | "interactOutside"
  | "itemClick"
  | "escapeKeyDown"
  | "cascadeDismiss"
  | "dismiss";

/**
 * Maps the public Menu reasons of both platforms onto core reasons.
 * @internal
 */
export const menuDismissReasons = {
  trigger: "trigger",
  interactOutside: "outside-press",
  itemClick: "item-select",
  escapeKeyDown: "escape",
  cascadeDismiss: "cascade",
  // Lynx reports the native overlay close request, such as Android back, as `dismiss`.
  dismiss: "back",
} as const satisfies Record<MenuOpenChangeReason, DismissReason>;

/** @internal */
export interface MenuOpenChangeDetails {
  reason?: MenuOpenChangeReason;
}

/** @internal */
export interface MenuPrimitiveOptions {
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean, details?: MenuOpenChangeDetails) => void;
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
const allowDismiss = /*#__PURE__*/ dismissGuard(menuDismissReasons, {});

/** @internal */
export const menuPrimitive = /*#__PURE__*/ (() =>
  primitive<MenuPrimitiveOptions>("menu")
    .use(
      createToggle("open", {
        guard: (next, details, options) =>
          next ? !isDisabled(options) : allowDismiss(next, details, options),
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
