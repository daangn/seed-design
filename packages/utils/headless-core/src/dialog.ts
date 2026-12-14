import { createToggle, dismissGuard, type DismissDetails } from "./behaviors";
import { primitive } from "./compose";

/** @internal */
export interface DialogPrimitiveOptions {
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean, details?: DismissDetails) => void;
  /** Allows `escape` and `back` closes. @default true */
  closeOnEscape?: boolean;
  /** Allows `outside-press` and `focus-out` closes. @default true */
  closeOnInteractOutside?: boolean;
}

/** @internal */
export interface DialogPrimitiveState {
  open: boolean;
}

/** @internal */
export interface DialogSlotState {
  open: boolean;
}

/** @internal */
export interface DialogContentSlotState extends DialogSlotState {
  closeOnEscape: boolean;
  closeOnInteractOutside: boolean;
}

const closeOnEscape = (options: DialogPrimitiveOptions) => options.closeOnEscape ?? true;

const closeOnInteractOutside = (options: DialogPrimitiveOptions) =>
  options.closeOnInteractOutside ?? true;

const slotState = (state: DialogPrimitiveState): DialogSlotState => ({ open: state.open });

/** @internal */
export const dialogPrimitive = /*#__PURE__*/ (() =>
  primitive<DialogPrimitiveOptions>("dialog")
    .use(
      createToggle("open", {
        guard: dismissGuard({
          escape: closeOnEscape,
          back: closeOnEscape,
          "outside-press": closeOnInteractOutside,
          "focus-out": closeOnInteractOutside,
        }),
      }),
    )
    .define({
      api: ({ open }) => ({
        /**
         * Rejects `escape` and `back` closes while `closeOnEscape` is `false`, and `outside-press`
         * and `focus-out` closes while `closeOnInteractOutside` is `false`. Other reasons and
         * reason-less closes always pass.
         */
        setOpen: open.set,
      }),
      slots: {
        trigger: slotState,
        content: (state, options): DialogContentSlotState => ({
          open: state.open,
          closeOnEscape: closeOnEscape(options),
          closeOnInteractOutside: closeOnInteractOutside(options),
        }),
        closeButton: slotState,
      },
    }))();
