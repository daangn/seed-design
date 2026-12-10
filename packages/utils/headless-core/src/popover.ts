import { createToggle, dismissGuard, type DismissReason } from "./behaviors";
import { primitive } from "./compose";
import type {
  FlipInput,
  NormalizedFlip,
  NormalizedPositioning,
  Placement,
  PlacementSide,
  PositioningInput,
} from "./positioning";

export type PopoverSide = PlacementSide;
export type PopoverPlacement = Placement;
export type PopoverFlipInput = FlipInput;
export type PopoverPositioningInput = PositioningInput;
export type NormalizedPopoverFlip = NormalizedFlip;
export type NormalizedPopoverPositioning = NormalizedPositioning;

/** Each platform emits only the subset of reasons it can detect. */
export type PopoverOpenChangeReason =
  | "trigger"
  | "closeButton"
  | "escapeKeyDown"
  | "interactOutside"
  | "focusOut"
  | "cascadeDismiss";

/** Maps the public Popover reasons of both platforms onto core reasons. */
export const popoverDismissReasons = {
  trigger: "trigger",
  closeButton: "close-button",
  escapeKeyDown: "escape",
  interactOutside: "outside-press",
  focusOut: "focus-out",
  cascadeDismiss: "cascade",
} as const satisfies Record<PopoverOpenChangeReason, DismissReason>;

export interface PopoverOpenChangeDetails {
  reason?: PopoverOpenChangeReason;
}

export interface PopoverPrimitiveOptions {
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean, details?: PopoverOpenChangeDetails) => void;
  /** @default true */
  closeOnInteractOutside?: boolean;
}

export interface PopoverPrimitiveState {
  open: boolean;
}

export interface PopoverSlotState {
  open: boolean;
  closeOnInteractOutside: boolean;
}

const closeOnInteractOutside = (options: PopoverPrimitiveOptions) =>
  options.closeOnInteractOutside ?? true;

const slotState = (
  state: PopoverPrimitiveState,
  options: PopoverPrimitiveOptions,
): PopoverSlotState => ({
  open: state.open,
  closeOnInteractOutside: closeOnInteractOutside(options),
});

export const popoverPrimitive = primitive<PopoverPrimitiveOptions>("popover")
  .use(
    createToggle("open", {
      guard: dismissGuard(popoverDismissReasons, {
        "outside-press": closeOnInteractOutside,
        "focus-out": closeOnInteractOutside,
      }),
      toggleDetails: { reason: "trigger" },
    }),
  )
  .define({
    api: ({ open }) => ({
      /** Rejects `interactOutside` and `focusOut` closes while `closeOnInteractOutside` is `false`. */
      setOpen: open.set,
      /** Reports `{ reason: "trigger" }` unless `details` is given. */
      toggle: open.toggle,
    }),
    slots: { trigger: slotState, content: slotState },
  });
