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

/** @internal */
export type PopoverSide = PlacementSide;
/** @internal */
export type PopoverPlacement = Placement;
/** @internal */
export type PopoverFlipInput = FlipInput;
/** @internal */
export type PopoverPositioningInput = PositioningInput;
/** @internal */
export type NormalizedPopoverFlip = NormalizedFlip;
/** @internal */
export type NormalizedPopoverPositioning = NormalizedPositioning;

/**
 * Each platform emits only the subset of reasons it can detect.
 * @internal
 */
export type PopoverOpenChangeReason =
  | "trigger"
  | "closeButton"
  | "escapeKeyDown"
  | "interactOutside"
  | "focusOut"
  | "cascadeDismiss";

/**
 * Maps the public Popover reasons of both platforms onto core reasons.
 * @internal
 */
export const popoverDismissReasons = {
  trigger: "trigger",
  closeButton: "close-button",
  escapeKeyDown: "escape",
  interactOutside: "outside-press",
  focusOut: "focus-out",
  cascadeDismiss: "cascade",
} as const satisfies Record<PopoverOpenChangeReason, DismissReason>;

/** @internal */
export interface PopoverOpenChangeDetails {
  reason?: PopoverOpenChangeReason;
}

/** @internal */
export interface PopoverPrimitiveOptions {
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean, details?: PopoverOpenChangeDetails) => void;
  /** @default true */
  closeOnInteractOutside?: boolean;
}

/** @internal */
export interface PopoverPrimitiveState {
  open: boolean;
}

/** @internal */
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

/** @internal */
export const popoverPrimitive = /*#__PURE__*/ (() =>
  primitive<PopoverPrimitiveOptions>("popover")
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
    }))();
