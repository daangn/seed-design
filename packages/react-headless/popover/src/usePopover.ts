import {
  useClick,
  useInteractions,
  useRole,
  useTransitionStatus,
  type OpenChangeReason,
  type ReferenceType,
} from "@floating-ui/react";
import { buttonProps, dataAttr, elementProps } from "@seed-design/dom-utils";
import {
  type CSSProperties,
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  usePositionedFloating,
  type UsePositionedFloatingProps,
} from "@seed-design/react-floating";
import {
  normalizePositioning,
  popoverPrimitive,
  type PopoverPrimitiveOptions,
} from "@seed-design/headless-core";
import { getDescriptionId, getTitleId } from "./dom";
import { usePrimitive } from "@seed-design/react-use-primitive";

interface PopoverReasonToDetailMap {
  /** The trigger toggled the popover — a click on it, or a key that activates it. */
  trigger: { event: MouseEvent | KeyboardEvent };
  closeButton: { event: MouseEvent };
  escapeKeyDown: { event: KeyboardEvent };
  interactOutside: { event: PointerEvent | TouchEvent };
  focusOut: { event: FocusEvent };
  /** A parent layer unmounted and cascade-dismissed this one. */
  cascadeDismiss: { dismissedParent: HTMLElement };
}

type PopoverChangeDetails = {
  [R in keyof PopoverReasonToDetailMap]: {
    reason?: R;
  } & PopoverReasonToDetailMap[R];
}[keyof PopoverReasonToDetailMap];

function getFloatingChangeDetails(
  event: Event | undefined,
  reason: OpenChangeReason | undefined,
): PopoverChangeDetails | undefined {
  if (reason === "focus-out" && event instanceof FocusEvent) {
    return { reason: "focusOut", event };
  }

  if (reason !== "click") return undefined;
  if (!(event instanceof MouseEvent) && !(event instanceof KeyboardEvent)) return undefined;

  return { reason: "trigger", event };
}

export interface UsePopoverProps extends UsePositionedFloatingProps<PopoverChangeDetails> {
  /**
   * Whether to close the popover when pressing outside of it or moving focus out of it.
   * @default true
   */
  closeOnInteractOutside?: boolean;

  /**
   * Whether to move focus into the content when the popover opens.
   * @default true
   */
  autoFocus?: boolean;

  /**
   * Whether to enable lazy mounting
   * @default false
   */
  lazyMount?: boolean;

  /**
   * Whether to unmount on exit.
   * @default false
   */
  unmountOnExit?: boolean;
}

function getTransformOrigin(placement: string) {
  const [side, align] = placement.split("-");
  const facing =
    { top: "bottom", bottom: "top", left: "right", right: "left" }[side ?? ""] ?? "top";
  if (side === "left" || side === "right") {
    const y = { start: "top", end: "bottom" }[align ?? ""] ?? "center";
    return `${facing} ${y}`;
  }

  const x = { start: "left", end: "right" }[align ?? ""] ?? "center";
  return `${x} ${facing}`;
}

export type UsePopoverReturn = ReturnType<typeof usePopover>;

export function usePopover({
  closeOnInteractOutside: closeOnInteractOutsideProp,
  autoFocus = true,
  lazyMount = false,
  unmountOnExit = false,
  ...props
}: UsePopoverProps = {}) {
  const { open: openProp, defaultOpen, onOpenChange: onOpenChangeProp, ...positioning } = props;
  const primitiveOptions: PopoverPrimitiveOptions = {
    open: openProp,
    defaultOpen,
    // 공유 core는 reason만 안다. 웹의 details는 `setOpen`이 넘긴 값 그대로다.
    onOpenChange: onOpenChangeProp
      ? (nextOpen, details) =>
          onOpenChangeProp(nextOpen, details as PopoverChangeDetails | undefined)
      : undefined,
    closeOnInteractOutside: closeOnInteractOutsideProp,
  };
  const { state, api } = usePrimitive(popoverPrimitive, primitiveOptions);
  const { open, closeOnInteractOutside } = popoverPrimitive.definition.slots.content(
    state,
    primitiveOptions,
  );
  const { placement, flip } = normalizePositioning(positioning);

  // 열림 상태를 쓰는 유일한 경로다. floating-ui 상호작용, 닫기 버튼, Popover.tsx의 layer stack 콜백이 모두
  // 공유 primitive를 거친다.
  const setOpen = useCallback(
    (nextOpen: boolean, details?: PopoverChangeDetails) => {
      api.setOpen(nextOpen, details);
    },
    [api],
  );

  // floating-ui에는 항상 controlled `open`을 넘긴다. 열림 변경은 공유 core가 사용자 콜백을 한 번만 부른다.
  const { refs, isPositioned, side, alignment, context, floatingStyles, arrowStyles, rects } =
    usePositionedFloating<ReferenceType, PopoverChangeDetails>(
      {
        ...positioning,
        placement,
        flip: flip === false ? false : (flip.fallbackPlacements ?? true),
        open,
        onOpenChange: setOpen,
      },
      getFloatingChangeDetails,
    );

  const focusOutTimeout = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => () => clearTimeout(focusOutTimeout.current), [open]);

  const floatingContext = useMemo(
    () => ({
      ...context,
      onOpenChange: (...args: Parameters<typeof context.onOpenChange>) => {
        if (args[2] !== "focus-out") return context.onOpenChange(...args);

        // Removing portal guards between native focusout and focusin lets an ancestor
        // Radix FocusScope's mutation observer steal focus while activeElement is body.
        // https://github.com/radix-ui/primitives/issues/2436
        clearTimeout(focusOutTimeout.current);
        focusOutTimeout.current = setTimeout(() => context.onOpenChange(...args), 0);
      },
    }),
    [context],
  );

  const id = useId();

  // Presence-aware aria wiring: the content (dialog) only references a title/description id
  // when that part is actually rendered, mirroring `useField`. Tracking lives here in the
  // hook (not a styled context) so aria is guaranteed at the headless layer, and a title-less
  // popover never emits a dangling `aria-labelledby` that would clobber a user `aria-label`.
  const [isTitleRendered, setIsTitleRendered] = useState(false);
  const titleRef = useCallback((node: HTMLElement | null) => {
    setIsTitleRendered(!!node);
  }, []);
  const [isDescriptionRendered, setIsDescriptionRendered] = useState(false);
  const descriptionRef = useCallback((node: HTMLElement | null) => {
    setIsDescriptionRendered(!!node);
  }, []);

  // Deliberately absent: floating-ui's `useDismiss`. Dismissal is the layer stack's job
  // (see `PopoverDismissibleLayer` in Popover.tsx) — running both would close the popover
  // twice and bind an Escape handler that ignores which layer is on top.
  const role = useRole(context);
  const click = useClick(context);

  const { status } = useTransitionStatus(context);
  const triggerInteractions = useInteractions([role, click]);
  const anchorInteractions = useInteractions([role]);

  const stateProps = useMemo(
    () =>
      elementProps({
        "data-side": side,
        "data-alignment": alignment,
        "data-hidden": dataAttr(status === "unmounted"),
        "data-positioned": dataAttr(isPositioned),
        "data-open": dataAttr(status === "open" || status === "initial"),
      }),
    [side, alignment, isPositioned, status],
  );

  return useMemo(
    () => ({
      open,
      setOpen,
      // Handed back rather than consumed here: the outside-press listener lives on the
      // positioner's DismissibleLayer, which is the element that decides what "outside" is.
      closeOnInteractOutside,
      autoFocus,
      // Presence gating stops at the content: the positioner has to stay mounted while closed
      // so floating-ui keeps a real node to measure and reposition against.
      lazyMount,
      unmountOnExit,
      floatingContext,
      refs: {
        anchor: refs.setReference as (instance: HTMLElement | null) => void,
        trigger: refs.setReference as (instance: HTMLElement | null) => void,
        positioner: refs.setFloating as (instance: HTMLElement | null) => void,
        arrow: refs.setArrow as (instance: HTMLElement | null) => void,
        arrowTip: refs.setArrowTip as (instance: SVGSVGElement | null) => void,
        title: titleRef,
        description: descriptionRef,
      },
      rects,
      stateProps,
      anchorProps: elementProps({ ...anchorInteractions.getReferenceProps(), ...stateProps }),
      triggerProps: elementProps({
        "aria-haspopup": "dialog",
        "aria-expanded": open,
        ...triggerInteractions.getReferenceProps(),
        ...stateProps,
      }),
      positionerProps: elementProps({
        ...stateProps,
        style: floatingStyles,
      }),
      contentProps: elementProps({
        ...triggerInteractions.getFloatingProps(),
        ...stateProps,
        style: {
          "--seed-popover-transform-origin": getTransformOrigin(context.placement),
        } as CSSProperties,
        ...(isTitleRendered && { "aria-labelledby": getTitleId(id) }),
        ...(isDescriptionRendered && { "aria-describedby": getDescriptionId(id) }),
      }),
      titleProps: elementProps({
        id: getTitleId(id),
        ...stateProps,
      }),
      descriptionProps: elementProps({
        id: getDescriptionId(id),
        ...stateProps,
      }),
      arrowProps: elementProps({
        ...stateProps,
        style: arrowStyles,
      }),
      closeButtonProps: buttonProps({
        ...stateProps,
        onClick: (e) => {
          if (e.defaultPrevented) return;

          setOpen(false, { reason: "closeButton", event: e.nativeEvent });
        },
      }),
    }),
    [
      open,
      setOpen,
      closeOnInteractOutside,
      autoFocus,
      lazyMount,
      unmountOnExit,
      context,
      floatingContext,
      id,
      isTitleRendered,
      isDescriptionRendered,
      titleRef,
      descriptionRef,
      refs,
      stateProps,
      triggerInteractions,
      anchorInteractions,
      floatingStyles,
      arrowStyles,
      rects,
    ],
  );
}
