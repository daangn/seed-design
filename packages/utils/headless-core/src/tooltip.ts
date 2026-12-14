import { createToggle, type DismissDetails } from "./behaviors";
import { primitive } from "./compose";

/** @internal */
export interface TooltipPrimitiveOptions {
  open?: boolean;
  defaultOpen?: boolean;
  /**
   * `details` carries the core reason of a close (`escape`, `outside-press`, `focus-out`). Opening,
   * and closing because the pointer left, report no reason.
   */
  onOpenChange?: (open: boolean, details?: DismissDetails) => void;
}

/** @internal */
export interface TooltipPrimitiveState {
  open: boolean;
}

/** @internal */
export interface TooltipSlotState {
  open: boolean;
}

const slotState = (state: TooltipPrimitiveState): TooltipSlotState => ({ open: state.open });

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
      slots: { trigger: slotState, content: slotState },
    }))();
