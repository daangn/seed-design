"use client";

import {
  autoUpdate,
  flip,
  offset,
  safePolygon,
  shift,
  size,
  useClick,
  useDismiss,
  useFloating,
  useHover,
  useInteractions,
  useNextDelayGroup,
  useTransitionStatus,
  type MiddlewareState,
  type OpenChangeReason,
  type Placement,
} from "@floating-ui/react";
import {
  buttonProps,
  dataAttr,
  elementProps,
  observeSafeAreaInsets,
  readSafeAreaInsets,
  safeAreaInsetStyle,
} from "@seed-design/dom-utils";
import {
  getTransformOrigin,
  navigationMenuPrimitive,
  type NavigationMenuValueUpdate,
} from "@seed-design/headless-core";
import { createReactParts } from "@seed-design/react-create-parts";
import { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";

const navigationMenuParts = /*#__PURE__*/ (() => createReactParts(navigationMenuPrimitive, {}))();

const MIN_HEIGHT = 200;

/**
 * Default open delay (ms) for the `NavigationMenuProvider` delay group.
 * @internal
 */
export const DEFAULT_OPEN_DELAY = 200;
/**
 * Default close delay (ms) for the `NavigationMenuProvider` delay group.
 * @internal
 */
export const DEFAULT_CLOSE_DELAY = 100;

interface UseNavigationMenuStateProps {
  /**
   * The value of the currently open item. `null` means nothing is open.
   */
  value?: string | null;
  defaultValue?: string | null;
  onValueChange?: (value: string | null) => void;
}

export interface UseNavigationMenuProps extends UseNavigationMenuStateProps {
  /**
   * 모든 항목 flyout의 기본 Floating UI 배치 위치입니다. 각 항목은 자신의 `placement`로
   * 덮어쓸 수 있습니다.
   * @default "bottom"
   */
  placement?: Placement;

  /**
   * hover한 트리거가 열리기까지의 지연 시간(ms)입니다. 다른 항목이 이미 열려 있으면 지연 없이(0ms)
   * 열리므로 형제 항목 사이를 바로 이동할 수 있습니다.
   * @default 200
   */
  openDelay?: number;

  /**
   * 포인터가 벗어난 뒤 항목이 닫히기까지의 지연 시간(ms)입니다.
   * @default 100
   */
  closeDelay?: number;
}

export type UseNavigationMenuReturn = ReturnType<typeof useNavigationMenu>;

export function useNavigationMenu({
  value: propValue,
  defaultValue,
  onValueChange,
  placement = "bottom",
  // Kept undefined when not set so the `NavigationMenuProvider` delay group applies
  // the shared default (see `useGroupDelay`); defaults are applied at the delay call site.
  openDelay,
  closeDelay,
}: UseNavigationMenuProps) {
  const options = useMemo(
    () => ({ value: propValue, defaultValue, onValueChange }),
    [propValue, defaultValue, onValueChange],
  );

  const { instance, api, state } = navigationMenuParts.useRoot(options);
  const { value } = state;

  const setValue = useCallback(
    (next: NavigationMenuValueUpdate) => {
      api.setValue(next);
    },
    [api],
  );

  const valueRef = useMemo(
    () => ({
      get current() {
        return instance.get().value;
      },
    }),
    [instance],
  );

  return useMemo(
    () => ({
      /** @internal */
      root: { instance, api, options, state },
      value,
      setValue,
      /** The open value at the moment of reading, for callbacks that run between renders. */
      valueRef,
      placement,
      openDelay,
      closeDelay,
    }),
    [instance, api, options, state, value, setValue, valueRef, placement, openDelay, closeDelay],
  );
}

export interface UseNavigationMenuRootProps {
  /**
   * 공유 열림 상태에서 이 메뉴를 식별하는 값입니다. Provider 안에서 고유해야 합니다.
   */
  value: string;
  disabled?: boolean;

  /**
   * Floating UI의 배치 위치입니다. 생략하면 Provider의 `placement`를 사용합니다.
   */
  placement?: Placement;

  /**
   * 트리거와 flyout 사이의 거리입니다.
   * @default 8
   */
  gutter?: number;

  /**
   * 뷰포트 가장자리의 가상 여백입니다. safe-area inset이 있는 가장자리에서는 inset에 더해집니다.
   * @default 8
   */
  overflowPadding?: number;

  /**
   * 위치 지정 방식입니다.
   * @default "absolute"
   */
  strategy?: "absolute" | "fixed";
}

export type UseNavigationMenuRootReturn = ReturnType<typeof useNavigationMenuRoot>;

export type UseNavigationMenuItemReturn = ReturnType<UseNavigationMenuRootReturn["getItemProps"]>;

export function useNavigationMenuRoot(
  root: UseNavigationMenuReturn,
  props: UseNavigationMenuRootProps,
) {
  const {
    value: itemValue,
    disabled = false,
    gutter = 8,
    overflowPadding = 8,
    strategy = "absolute",
  } = props;

  const { root: menu, placement: rootPlacement, openDelay, closeDelay } = root;
  const { instance, api } = menu;

  const { open } = navigationMenuParts.getPart("item", menu, { key: itemValue }).state;

  // Whether the flyout should manage focus (move it into the content, keep Tab
  // order coherent across the portal, and return focus to the trigger on close).
  // Enabled only for keyboard activation — mouse hover/click never steals focus.
  const [focusManaged, setFocusManaged] = useState(false);

  // Reset when this item closes (including when a sibling opens and flips the
  // shared open value out from under it, bypassing this item's onOpenChange).
  useEffect(() => {
    if (!open) setFocusManaged(false);
  }, [open]);

  const id = useId();
  const triggerId = `navigation-menu-trigger-${id}`;
  const contentId = `navigation-menu-content-${id}`;

  const placement: Placement = props.placement ?? rootPlacement;

  // Inset the viewport collision boundary so flip/size/shift keep the flyout clear of
  // the notch, home indicator and side insets, not just the viewport edge.
  // overflowPadding is measured from the safe area's boundary, so it keeps the same gap
  // from what's visible whether or not an edge has an inset.
  // The positioner re-declares the insets with `safeAreaInsetStyle`. The host can change them
  // without a resize, so read them on every position computation.
  const collisionPadding = ({ elements }: MiddlewareState) => {
    const insets = readSafeAreaInsets(elements.floating);

    return {
      top: insets.top + overflowPadding,
      right: insets.right + overflowPadding,
      bottom: insets.bottom + overflowPadding,
      left: insets.left + overflowPadding,
    };
  };

  const focusOutTimeout = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => () => clearTimeout(focusOutTimeout.current), [open]);

  const onOpenChange = useCallback(
    (nextOpen: boolean, event?: Event, reason?: OpenChangeReason) => {
      if (disabled && nextOpen) return;

      if (reason === "focus-out") {
        // Removing portal guards between native focusout and focusin lets an ancestor
        // Radix FocusScope's mutation observer steal focus while activeElement is body.
        // https://github.com/radix-ui/primitives/issues/2436
        clearTimeout(focusOutTimeout.current);

        focusOutTimeout.current = setTimeout(() => api.setItemOpen(itemValue, false), 0);

        return;
      }

      // Manage focus only for keyboard activation. A keyboard-activated
      // <button> dispatches a click with `detail === 0`; mouse clicks report
      // `detail >= 1` and hover reports reason "hover" — neither should pull
      // focus off the page.
      setFocusManaged(
        nextOpen && reason !== "hover" && event instanceof UIEvent && event.detail === 0,
      );

      // Moving to a sibling opens it instantly (delay group), then this item's delayed
      // hover-close fires; `setItemOpen` ignores that close because the sibling is open.
      api.setItemOpen(itemValue, nextOpen);
    },
    [disabled, api, itemValue],
  );

  const {
    refs: floatingRefs,
    context,
    floatingStyles,
  } = useFloating({
    open,
    onOpenChange,
    strategy,
    placement,
    // floating-ui compares function options by `toString()`, so values a closure reads must be
    // passed in `deps` for the middleware to pick up their new values.
    middleware: [
      offset(gutter),
      size(
        (state) => ({
          padding: collisionPadding(state),
          apply({ availableHeight, elements }) {
            elements.floating.style.setProperty(
              "--seed-menu-available-height",
              `${Math.max(MIN_HEIGHT, availableHeight)}px`,
            );
          },
        }),
        [overflowPadding],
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
  const mounted = status !== "unmounted";

  // Participate in the delay group provided by `NavigationMenuRoot` (a floating-ui
  // `NextFloatingDelayGroup`, shared with `HelpBubbleTooltip`): once any grouped
  // trigger — nav flyout or tooltip — is open, the rest skip their open delay.
  const group = useNextDelayGroup(context);
  const useGroupDelay = group.hasProvider && openDelay === undefined && closeDelay === undefined;

  // Key the effects below on the reactive `context.elements`, not `refs.*`: the ref objects'
  // identity never changes, so an effect keyed on them would not re-run as each element attaches.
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

  // Hover is gated to mouse pointers (`mouseOnly`) so touch falls back to the
  // click interaction. `safePolygon` keeps the flyout open while the pointer
  // travels from the trigger to the content (WCAG 1.4.13 "hoverable").
  // The delay opens instantly when another item is already open (skip-delay).
  const hover = useHover(context, {
    enabled: !disabled,
    mouseOnly: true,
    handleClose: safePolygon(),
    delay: useGroupDelay
      ? () => group.delayRef.current
      : () =>
          instance.get().value != null
            ? { open: 0, close: closeDelay ?? DEFAULT_CLOSE_DELAY }
            : {
                open: openDelay ?? DEFAULT_OPEN_DELAY,
                close: closeDelay ?? DEFAULT_CLOSE_DELAY,
              },
  });

  const click = useClick(context, {
    enabled: !disabled,
  });

  const dismiss = useDismiss(context, {
    enabled: open,
  });

  const interactions = useInteractions([hover, click, dismiss]);

  const stateProps = useMemo(
    () =>
      elementProps({
        "data-hidden": dataAttr(status === "unmounted"),
        "data-open": dataAttr(status === "open" || status === "initial"),
        "data-instant": dataAttr(group.isInstantPhase),
      }),
    [status, group.isInstantPhase],
  );

  return {
    value: itemValue,
    open,
    disabled,
    focusManaged,

    floatingContext: context,
    stateProps,

    refs: {
      trigger: (node: HTMLElement | null) => {
        floatingRefs.setReference(node);
      },
      positioner: floatingRefs.setFloating,
    },

    triggerProps: buttonProps({
      id: triggerId,
      // Disclosure pattern: no aria-haspopup, no role="menu".
      "aria-expanded": open,
      "aria-controls": contentId,
      "data-open": dataAttr(open),
      "data-disabled": dataAttr(disabled),
      disabled,
      ...interactions.getReferenceProps(),
    }),

    positionerProps: elementProps({
      ...stateProps,
      style: { ...safeAreaInsetStyle, ...floatingStyles },
    }),

    contentProps: elementProps({
      ...stateProps,
      id: contentId,
      "aria-labelledby": triggerId,
      style: {
        "--seed-menu-transform-origin": getTransformOrigin(context.placement, {
          format: "keyword",
        }),
      } as React.CSSProperties,
      ...interactions.getFloatingProps(),
    }),

    getItemProps: (itemProps?: { current?: boolean; disabled?: boolean }) => {
      const itemStateProps = elementProps({
        "data-current": dataAttr(itemProps?.current),
        "data-disabled": dataAttr(itemProps?.disabled),
      });

      return {
        stateProps: itemStateProps,
        rootProps: buttonProps({
          ...itemStateProps,
          disabled: itemProps?.disabled,
          "aria-current": itemProps?.current ? ("page" as const) : undefined,
          // Selecting a navigation item closes the flyout. A disabled <button>
          // never fires click, so this is safe to attach unconditionally.
          onClick: () => api.setValue(null),
        }),
      };
    },
  };
}

/** @internal */
export type UseNavigationMenuGroupReturn = ReturnType<typeof useNavigationMenuGroup>;

// A group advertises aria-labelledby only while its label is actually rendered.
// Mirrors useFieldset: a callback ref flips a boolean synchronously at commit, so
// the attribute is present on first paint and never points at a missing id — no
// render-order ids needed. Each group owns its own id and presence flag, so
// conditionally rendering or reordering groups can never make one group inherit
// another's label reference.
/** @internal */
export function useNavigationMenuGroup() {
  const id = useId();
  const labelId = `navigation-menu-group:${id}:label`;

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
