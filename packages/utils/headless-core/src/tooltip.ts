import { createToggle } from "./behaviors";
import { primitive } from "./compose";

/** @internal */
export interface TooltipPrimitiveOptions {
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
}

/** @internal */
export interface TooltipPrimitiveState {
  open: boolean;
}

/** @internal */
export interface TooltipSlotState {
  open: boolean;
}

/**
 * Open state of a tooltip. Every close is allowed: a tooltip has no dismiss switches. Open and close
 * delays and delay groups belong to the platform's pointer handling.
 * @internal
 */
export const tooltipPrimitive = /*#__PURE__*/ (() =>
  primitive<TooltipPrimitiveOptions>("tooltip")
    .use(createToggle("open"))
    .define({
      api: ({ open }) => ({ setOpen: open.set }),
      slots: { content: (state): TooltipSlotState => ({ open: state.open }) },
    }))();
