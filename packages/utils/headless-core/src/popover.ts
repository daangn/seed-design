import { createToggle, dismissGuard, type DismissReason } from "./behaviors";
import { primitive } from "./compose";

export type PopoverSide = "top" | "right" | "bottom" | "left";
export type PopoverPlacement = PopoverSide | `${PopoverSide}-${"start" | "end"}`;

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

export interface PopoverFlipInput {
  fallbackStrategy?: "bestFit" | "initialPlacement";
  fallbackPlacements?: PopoverPlacement[];
}

export interface PopoverPositioningInput {
  placement?: PopoverPlacement;
  /** Web passes `Placement[]` as fallbacks, Lynx passes an object. Both are accepted. */
  flip?: boolean | PopoverPlacement[] | PopoverFlipInput;
}

export interface NormalizedPopoverFlip {
  fallbackStrategy: "bestFit" | "initialPlacement";
  /** Flips to the opposite side when omitted. */
  fallbackPlacements?: PopoverPlacement[];
}

export interface NormalizedPopoverPositioning {
  placement: PopoverPlacement;
  flip: false | NormalizedPopoverFlip;
}

/** Applies the defaults shared by both platforms: `bottom`, flip on with `bestFit`. */
export function normalizePositioning({
  placement = "bottom",
  flip = true,
}: PopoverPositioningInput): NormalizedPopoverPositioning {
  if (flip === false) return { placement, flip: false };
  if (flip === true) return { placement, flip: { fallbackStrategy: "bestFit" } };

  if (Array.isArray(flip)) {
    return { placement, flip: { fallbackStrategy: "bestFit", fallbackPlacements: flip } };
  }

  const { fallbackStrategy = "bestFit", fallbackPlacements } = flip;

  return {
    placement,
    flip: fallbackPlacements ? { fallbackStrategy, fallbackPlacements } : { fallbackStrategy },
  };
}
