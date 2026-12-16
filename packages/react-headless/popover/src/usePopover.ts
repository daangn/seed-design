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
  type MouseEvent as ReactMouseEvent,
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
  getTransformOrigin,
  popoverPrimitive,
  type DismissDetails,
  type DismissReason,
  type PopoverPrimitiveOptions,
} from "@seed-design/headless-core";
import { createReactParts } from "@seed-design/react-create-parts";
import { getDescriptionId, getTitleId } from "./dom";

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

type PopoverOpenChangeReason = keyof PopoverReasonToDetailMap;

const coreReasons = {
  trigger: "trigger",
  closeButton: "close-button",
  escapeKeyDown: "escape",
  interactOutside: "outside-press",
  focusOut: "focus-out",
  cascadeDismiss: "cascade",
} as const satisfies Record<PopoverOpenChangeReason, DismissReason>;

type PopoverCoreReason = (typeof coreReasons)[PopoverOpenChangeReason];

const publicReasons = {
  trigger: "trigger",
  "close-button": "closeButton",
  escape: "escapeKeyDown",
  "outside-press": "interactOutside",
  "focus-out": "focusOut",
  cascade: "cascadeDismiss",
} as const satisfies Record<PopoverCoreReason, PopoverOpenChangeReason>;

// Fields other than `reason`, such as `event`, pass through the primitive untouched.
function toCoreDetails(details: PopoverChangeDetails) {
  return { ...details, reason: details.reason && coreReasons[details.reason] };
}

function toPublicDetails(details: DismissDetails): PopoverChangeDetails {
  // Every open change reaches the primitive through `toCoreDetails`.
  const { reason, ...rest } = details as ReturnType<typeof toCoreDetails>;
  return { reason: reason && publicReasons[reason], ...rest } as PopoverChangeDetails;
}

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

const popoverParts = /*#__PURE__*/ (() =>
  createReactParts(popoverPrimitive, {
    trigger: {
      attrs: ({ open }) => ({ "aria-haspopup": "dialog", "aria-expanded": open }),
    },
    closeButton: {
      slot: "content",
      attrs: (_, { api }) => ({
        onClick: (e: ReactMouseEvent) => {
          if (e.defaultPrevented) return;

          api.setOpen(false, toCoreDetails({ reason: "closeButton", event: e.nativeEvent }));
        },
      }),
    },
  }))();

export interface UsePopoverProps extends UsePositionedFloatingProps<PopoverChangeDetails> {
  /**
   * Popover 바깥을 누르거나 포커스가 바깥으로 나갔을 때 Popover를 닫을지 정합니다.
   * @default true
   */
  closeOnInteractOutside?: boolean;

  /**
   * Popover가 열릴 때 포커스를 콘텐츠 안으로 옮길지 정합니다.
   * @default true
   */
  autoFocus?: boolean;

  /**
   * 처음 열릴 때까지 콘텐츠를 mount하지 않을지 정합니다.
   * @default false
   */
  lazyMount?: boolean;

  /**
   * 닫힐 때 콘텐츠를 unmount할지 정합니다.
   * @default false
   */
  unmountOnExit?: boolean;
}

/** @internal */
export type UsePopoverReturn = ReturnType<typeof usePopover>;

export function usePopover({
  open: openProp,
  defaultOpen,
  onOpenChange,
  closeOnInteractOutside: closeOnInteractOutsideProp,
  autoFocus = true,
  lazyMount = false,
  unmountOnExit = false,
  ...positioning
}: UsePopoverProps = {}) {
  const primitiveOptions: PopoverPrimitiveOptions = {
    open: openProp,
    defaultOpen,
    onOpenChange:
      onOpenChange &&
      ((nextOpen, details) =>
        details === undefined
          ? onOpenChange(nextOpen)
          : onOpenChange(nextOpen, toPublicDetails(details))),
    closeOnInteractOutside: closeOnInteractOutsideProp,
  };

  const root = popoverParts.useRoot(primitiveOptions);
  const { api, state } = root;

  const { open, closeOnInteractOutside } = popoverParts.getPart("content", root).state;

  // The single write path for open state: floating-ui interactions, the close button, and the
  // layer-stack callbacks in Popover.tsx all pass through the primitive's dismiss guard.
  const setOpen = useCallback(
    (nextOpen: boolean, details?: PopoverChangeDetails) => {
      api.setOpen(nextOpen, details && toCoreDetails(details));
    },
    [api],
  );

  const { refs, isPositioned, side, alignment, context, floatingStyles, arrowStyles, rects } =
    usePositionedFloating<ReferenceType, PopoverChangeDetails>(
      { ...positioning, open, onOpenChange: setOpen },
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

  return useMemo(() => {
    // Slots read only `closeOnInteractOutside` from the options, whose object changes every render.
    const partRoot = {
      api,
      state,
      options: { closeOnInteractOutside: closeOnInteractOutsideProp },
    };

    return {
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
        ...popoverParts.getPart("trigger", partRoot).props,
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
          "--seed-popover-transform-origin": getTransformOrigin(context.placement, {
            format: "keyword",
          }),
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
        ...popoverParts.getPart("closeButton", partRoot).props,
      }),
    };
  }, [
    api,
    state,
    closeOnInteractOutsideProp,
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
  ]);
}
