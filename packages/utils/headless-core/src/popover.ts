import { createToggle, dismissGuard } from "./behaviors";
import { primitive } from "./compose";

export type PopoverSide = "top" | "right" | "bottom" | "left";
export type PopoverPlacement = PopoverSide | `${PopoverSide}-${"start" | "end"}`;

/** 열림 상태를 바꾼 사용자 동작. 플랫폼마다 일어날 수 있는 일부만 쓴다. */
export type PopoverOpenChangeReason =
  | "trigger"
  | "closeButton"
  | "escapeKeyDown"
  | "interactOutside"
  | "focusOut"
  | "cascadeDismiss";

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

const slotState = (
  state: PopoverPrimitiveState,
  options: PopoverPrimitiveOptions,
): PopoverSlotState => ({
  open: state.open,
  closeOnInteractOutside: options.closeOnInteractOutside ?? true,
});

export const popoverPrimitive = primitive<PopoverPrimitiveOptions>("popover")
  .use(
    createToggle("open", {
      // `closeOnInteractOutside`가 `false`이면 바깥 상호작용으로 닫지 않는다.
      guard: dismissGuard({ outside: (options) => options.closeOnInteractOutside ?? true }),
      toggleDetails: { reason: "trigger" },
    }),
  )
  .define({
    api: ({ open }) => ({
      /** 바꾸지 않았으면 `false`를 반환한다. controlled이면 콜백만 부른다. */
      setOpen: open.set,
      toggle: open.toggle,
    }),
    slots: { trigger: slotState, content: slotState },
  });

export interface PopoverPositioningInput {
  placement?: PopoverPlacement;
  /** 웹은 `Placement[]`, Lynx는 객체로 fallback을 지정한다. 둘 다 받는다. */
  flip?:
    | boolean
    | PopoverPlacement[]
    | {
        fallbackStrategy?: "bestFit" | "initialPlacement";
        fallbackPlacements?: PopoverPlacement[];
      };
}

export interface NormalizedPopoverFlip {
  fallbackStrategy: "bestFit" | "initialPlacement";
  /** 없으면 반대 방향으로 뒤집는다. */
  fallbackPlacements?: PopoverPlacement[];
}

export interface NormalizedPopoverPositioning {
  placement: PopoverPlacement;
  flip: false | NormalizedPopoverFlip;
}

/** 두 플랫폼이 같은 기본값(`bottom`, flip 켜짐·`bestFit`)과 같은 flip 표현을 쓰게 한다. */
export function normalizePositioning(input: PopoverPositioningInput): NormalizedPopoverPositioning {
  const { placement = "bottom", flip = true } = input;
  if (flip === false) return { placement, flip: false };
  if (flip === true) return { placement, flip: { fallbackStrategy: "bestFit" } };
  if (Array.isArray(flip)) {
    return { placement, flip: { fallbackStrategy: "bestFit", fallbackPlacements: flip } };
  }
  return {
    placement,
    flip: {
      fallbackStrategy: flip.fallbackStrategy ?? "bestFit",
      ...(flip.fallbackPlacements ? { fallbackPlacements: flip.fallbackPlacements } : {}),
    },
  };
}
