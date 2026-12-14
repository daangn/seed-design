"use client";

import {
  useFloating,
  autoUpdate,
  offset,
  flip,
  shift,
  size,
  useClick,
  useRole,
  useListNavigation,
  useTypeahead,
  useInteractions,
  useTransitionStatus,
  type MiddlewareState,
  type Placement,
} from "@floating-ui/react";
import { useControllableState } from "@seed-design/react-use-controllable-state";
import {
  buttonProps,
  dataAttr,
  elementProps,
  observeSafeAreaInsets,
  readSafeAreaInsets,
  safeAreaInsetStyle,
} from "@seed-design/dom-utils";
import { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";

const MIN_HEIGHT = 200;

// flip/size/shift derive collisions from numeric padding, so the safe-area insets
// have to reach floating-ui as numbers — a CSS env() value alone can't. The first
// cut stayed in CSS, insetting the menu's max-height per placement; on iOS WebKit
// that coupled height to placement, so flip kept re-measuring, oscillated
// top<->bottom, and the synchronous reposition re-renders pinned the main thread.
// Folding the insets into the collision boundary instead keeps placement stable.
//
// So the positioner re-declares the insets from env() via `safeAreaInsetStyle` and the
// collision padding reads them back as px, which also keeps this layer self-contained
// from the global SEED safe-area tokens.

function getTransformOrigin(placement: string) {
  const [side, align] = placement.split("-");
  const facing = { top: "bottom", bottom: "top", left: "right", right: "left" }[side] ?? "top";
  if (side === "left" || side === "right") {
    const y = { start: "top", end: "bottom" }[align] ?? "center";
    return `${facing} ${y}`;
  }

  const x = { start: "left", end: "right" }[align] ?? "center";
  return `${x} ${facing}`;
}

interface MenuReasonToDetailMap {
  trigger: { event: MouseEvent | KeyboardEvent };
  escapeKeyDown: { event: KeyboardEvent };
  interactOutside: { event: PointerEvent | TouchEvent };
  cascadeDismiss: { dismissedParent: HTMLElement };
  itemClick: { event: MouseEvent };
}

type MenuChangeDetails = {
  [R in keyof MenuReasonToDetailMap]: {
    reason?: R;
  } & MenuReasonToDetailMap[R];
}[keyof MenuReasonToDetailMap];

interface UseMenuStateProps {
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean, details?: MenuChangeDetails) => void;
}

export interface UseMenuProps extends UseMenuStateProps {
  disabled?: boolean;

  /**
   * Floating UI placement. @default "bottom"
   */
  placement?: Placement;

  /**
   * Distance between trigger and floating element.
   * @default 0
   */
  gutter?: number;

  /**
   * Virtual padding around viewport edges. On an edge with a safe-area inset, it is added
   * to the inset.
   * @default 8
   */
  overflowPadding?: number;

  /**
   * Positioning strategy.
   * @default "absolute"
   */
  strategy?: "absolute" | "fixed";

  /**
   * Whether the floating element's width should match the reference(trigger/anchor)'s width.
   * @default false
   */
  matchReferenceWidth?: boolean;
}

export interface UseMenuItemProps {
  disabled?: boolean;
  /**
   * Overrides the text label to use when the item is matched during keyboard text navigation.
   * Falls back to the element's text content if not provided.
   */
  typeaheadLabel?: string;

  // intentionally defined here; onClick is omitted in MenuItemProps since it shouldn't be merged as restProps
  /**
   * Called when the item is activated (click or keyboard).
   * Not called when the item is disabled.
   */
  onClick?: React.MouseEventHandler;
}

// implement when submenu is needed
// export interface UseMenuSubmenuTriggerProps {
//   disabled?: boolean;
//   /**
//    * Overrides the text label to use when the item is matched during keyboard text navigation.
//    * Falls back to the element's text content if not provided.
//    */
//   typeaheadLabel?: string;
// }

export type UseMenuReturn = ReturnType<typeof useMenu>;

export type GetItemPropsReturn = ReturnType<UseMenuReturn["getItemProps"]>;

function useMenuState(props: UseMenuStateProps) {
  const [open = false, setOpenState] = useControllableState<
    boolean,
    Parameters<NonNullable<UseMenuStateProps["onOpenChange"]>>[1]
  >({
    prop: props.open,
    defaultProp: props.defaultOpen ?? false,
    onChange: props.onOpenChange,
  });

  const [activeIndex, setActiveIndex] = useState<number | null>(null);

  const elementsRef = useRef<(HTMLElement | null)[]>([]);
  const labelsRef = useRef<(string | null)[]>([]);
  const triggerRef = useRef<Element | null>(null);

  return {
    open,
    setOpenState,
    activeIndex,
    setActiveIndex,
    elementsRef,
    labelsRef,
    triggerRef,
  };
}

export function useMenu(props: UseMenuProps) {
  const { open, setOpenState, activeIndex, setActiveIndex, elementsRef, labelsRef, triggerRef } =
    useMenuState(props);

  const {
    disabled = false,
    placement = "bottom",
    gutter = 8,
    overflowPadding = 8,
    strategy = "absolute",
    matchReferenceWidth = false,
  } = props;

  // Inset the viewport collision boundary so flip/size/shift keep the menu clear of
  // the notch, home indicator and side insets, not just the viewport edge.
  // overflowPadding is measured from the safe area's boundary, so it keeps the same gap
  // from what's visible whether or not an edge has an inset.
  // The host can change insets without a resize, so read the positioner's insets on every
  // position computation.
  const collisionPadding = ({ elements }: MiddlewareState) => {
    const insets = readSafeAreaInsets(elements.floating);

    return {
      top: insets.top + overflowPadding,
      right: insets.right + overflowPadding,
      bottom: insets.bottom + overflowPadding,
      left: insets.left + overflowPadding,
    };
  };

  const setOpen = useCallback(
    (nextOpen: boolean, details?: MenuChangeDetails) => {
      if (disabled && nextOpen) return;
      setOpenState(nextOpen, details);
    },
    [disabled, setOpenState],
  );

  const focusOutTimeout = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => () => clearTimeout(focusOutTimeout.current), [open]);

  const handleFloatingOpenChange = useCallback(
    (nextOpen: boolean, event?: Event, reason?: string) => {
      if (reason === "focus-out") {
        // Removing portal guards between native focusout and focusin lets an ancestor
        // Radix FocusScope's mutation observer steal focus while activeElement is body.
        // https://github.com/radix-ui/primitives/issues/2436
        clearTimeout(focusOutTimeout.current);
        focusOutTimeout.current = setTimeout(() => setOpen(nextOpen), 0);

        return;
      }

      if (reason === "click" && event) {
        // NOTE: floating-ui passes click/mousedown/keydown on "click" reason
        setOpen(nextOpen, { reason: "trigger", event: event as MouseEvent | KeyboardEvent });

        return;
      }

      setOpen(nextOpen);
    },
    [setOpen],
  );

  const {
    refs: floatingRefs,
    context,
    floatingStyles,
  } = useFloating({
    open,
    onOpenChange: handleFloatingOpenChange,
    strategy,
    placement,
    // floating-ui compares function options by `toString()`, so values a closure reads must be
    // passed in `deps` for the middleware to pick up their new values.
    middleware: [
      offset(gutter),
      size(
        (state) => ({
          padding: collisionPadding(state),
          apply({ availableHeight, rects, elements }) {
            elements.floating.style.setProperty(
              "--seed-menu-available-height",
              `${Math.max(MIN_HEIGHT, availableHeight)}px`,
            );
            if (matchReferenceWidth) {
              elements.floating.style.setProperty(
                "--seed-menu-reference-width",
                `${rects.reference.width}px`,
              );
            }
          },
        }),
        [overflowPadding, matchReferenceWidth],
      ),
      flip(
        (state) => ({
          padding: collisionPadding(state),
          fallbackStrategy: "initialPlacement",
        }),
        [overflowPadding],
      ),
      shift((state) => ({ padding: collisionPadding(state) }), [overflowPadding]),
    ],
  });

  const { status } = useTransitionStatus(context);

  // Keep autoUpdate alive during exit animation so the positioner
  // follows the trigger even while the menu is animating out.
  const mounted = status !== "unmounted";

  // Key the effects below on the reactive `context.elements`, not `refs.*`: the ref objects'
  // identity never changes, so an effect depending on them runs only once at mount — before
  // FloatingPortal has committed the positioner child — reads a null ref, bails, and never
  // re-fires. `elements` updates as each element attaches.
  const referenceElement = context.elements.reference;
  const floatingElement = context.elements.floating;

  // `context.update` rather than `context`: floating-ui rebuilds the context object on every
  // position commit, so depending on it would tear autoUpdate's scroll listeners and observers
  // down and rebuild them on every scroll frame. `update` keeps its identity across those commits.
  const { update } = context;

  useEffect(() => {
    if (!mounted) return;
    if (!referenceElement || !floatingElement) return;

    return autoUpdate(referenceElement, floatingElement, update);
  }, [mounted, referenceElement, floatingElement, update]);

  useEffect(() => {
    if (!mounted) return;

    return observeSafeAreaInsets(update);
  }, [mounted, update]);

  const click = useClick(context, {
    enabled: !disabled,
  });

  const role = useRole(context, {
    role: "menu",
  });

  const listNavigation = useListNavigation(context, {
    listRef: elementsRef,
    activeIndex,
    onNavigate: setActiveIndex,
    loop: true,
    // Hover and focus states should be differentiated; disable focus-on-hover
    // so that hover styling can be handled separately via CSS :hover.
    focusItemOnHover: false,
    // focusItemOnOpen: false,
  });

  const typeahead = useTypeahead(context, {
    listRef: labelsRef,
    activeIndex,
    onMatch: setActiveIndex,
  });

  const triggerInteractions = useInteractions([click, role, listNavigation, typeahead]);
  const anchorInteractions = useInteractions([role, listNavigation, typeahead]);

  const stateProps = useMemo(
    () =>
      elementProps({
        "data-hidden": dataAttr(status === "unmounted"),
        "data-open": dataAttr(status === "open" || status === "initial"),
      }),
    [status],
  );

  return {
    open,
    setOpen,
    activeIndex,
    stateProps,

    floatingContext: context,
    elementsRef,
    labelsRef,

    refs: {
      anchor: (node: HTMLElement | null) => {
        floatingRefs.setReference(node);
      },
      trigger: (node: HTMLElement | null) => {
        floatingRefs.setReference(node);
        triggerRef.current = node;
      },
      positioner: floatingRefs.setFloating,
    },

    anchorProps: elementProps({
      "data-open": dataAttr(open),
      ...anchorInteractions.getReferenceProps(),
    }),

    triggerProps: buttonProps({
      "aria-haspopup": "menu",
      "aria-expanded": open,
      "data-open": dataAttr(open),
      ...triggerInteractions.getReferenceProps(),
    }),

    positionerProps: elementProps({
      ...stateProps,
      style: { ...safeAreaInsetStyle, ...floatingStyles },
    }),

    contentProps: elementProps({
      ...stateProps,
      role: "menu",
      style: {
        "--seed-menu-transform-origin": getTransformOrigin(context.placement),
      } as React.CSSProperties,
      ...triggerInteractions.getFloatingProps(),
    }),

    getItemProps: (itemProps: UseMenuItemProps, index: number) => {
      const isActive = activeIndex === index;

      const itemStateProps = elementProps({
        // implement when submenu is needed
        // "data-highlighted": dataAttr(isActive),
        "data-disabled": dataAttr(itemProps.disabled),
      });

      return {
        // implement when submenu is needed
        // isHighlighted: isActive,
        isDisabled: itemProps.disabled,

        stateProps: itemStateProps,

        rootProps: elementProps({
          ...itemStateProps,
          ...triggerInteractions.getItemProps({
            onClick(event) {
              if (itemProps.disabled) return;
              if (event.defaultPrevented) return;
              itemProps.onClick?.(event);
              setOpen(false, { reason: "itemClick", event: event.nativeEvent });
            },
            onKeyDown(event) {
              if (itemProps.disabled) return;
              if (event.key === "Enter" || event.key === " ") {
                event.preventDefault();

                if (!(event.currentTarget instanceof HTMLElement)) return;

                event.currentTarget.click();
              }
            },
          }),
          role: "menuitem",
          tabIndex: isActive ? 0 : -1,
          "aria-disabled": itemProps.disabled ? "true" : undefined,
        }),
      };
    },

    // implement when submenu is needed
    // getSubmenuTriggerProps: (itemProps: UseMenuSubmenuTriggerProps, index: number) => {
    //   const isActive = activeIndex === index;
    //
    //   const itemStateProps = elementProps({
    //     "data-highlighted": dataAttr(isActive),
    //     "data-disabled": dataAttr(itemProps.disabled),
    //   });
    //
    //   return {
    //     isHighlighted: isActive,
    //     isDisabled: itemProps.disabled,
    //
    //     stateProps: itemStateProps,
    //
    //     rootProps: elementProps({
    //       ...itemStateProps,
    //       ...triggerInteractions.getItemProps(),
    //       role: "menuitem",
    //       tabIndex: isActive ? 0 : -1,
    //       "aria-disabled": itemProps.disabled ? "true" : undefined,
    //     }),
    //   };
    // },
  };
}

export type UseMenuGroupReturn = ReturnType<typeof useMenuGroup>;

// A group advertises aria-labelledby only while its label is actually rendered.
// Mirrors useFieldset: a callback ref flips a boolean synchronously at commit, so
// the attribute is present on first paint and never points at a missing id — no
// menu-global registry or render-order ids needed. Each group owns its own id and
// presence flag, so conditionally rendering or reordering groups can never make one
// group inherit another's label reference.
export function useMenuGroup() {
  const id = useId();
  const labelId = `menu-group:${id}:label`;

  const [isLabelRendered, setIsLabelRendered] = useState(false);
  const labelRef = useCallback((node: HTMLDivElement | null) => {
    setIsLabelRendered(!!node);
  }, []);

  return {
    refs: {
      label: labelRef,
    },

    rootProps: elementProps({
      role: "group",
      ...(isLabelRendered && { "aria-labelledby": labelId }),
    }),

    labelProps: elementProps({
      role: "presentation",
      id: labelId,
    }),
  };
}
