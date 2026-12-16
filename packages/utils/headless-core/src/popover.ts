import { createToggle, dismissGuard, type DismissDetails } from "./behaviors";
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

/** @internal */
export interface PopoverPrimitiveOptions {
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean, details?: DismissDetails) => void;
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
        guard: dismissGuard({
          "outside-press": closeOnInteractOutside,
          "focus-out": closeOnInteractOutside,
        }),
        toggleDetails: { reason: "trigger" },
      }),
    )
    .define({
      api: ({ open }) => ({
        /** Rejects `outside-press` and `focus-out` closes while `closeOnInteractOutside` is `false`. */
        setOpen: open.set,
        /** Reports `{ reason: "trigger" }` unless `details` is given. */
        toggle: open.toggle,
      }),
      slots: { trigger: slotState, content: slotState },
    }))();
