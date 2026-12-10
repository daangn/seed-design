import * as React from "@lynx-js/react";
import { getRectByRef } from "@lynx-js/lynx-ui-common";
import { OverlayView, type OverlayViewProps } from "@lynx-js/lynx-ui-overlay";
import type {
  BaseEvent,
  CSSProperties,
  IntrinsicElements,
  NodesRef,
  OverlayProps,
} from "@lynx-js/types";
import {
  computePosition,
  getSafeAreaBoundary,
  measureFloatingBoundary,
  measureReferenceRect,
  measureRootRect,
  OverlaySafeAreaProvider,
  SafeAreaProbe,
  type SafeAreaProbeProps,
} from "@seed-design/lynx-react-floating";
import { SafeAreaContext } from "@seed-design/lynx-react-use-safe-area";

import { useSelect, type UseSelectProps } from "./useSelect.js";
import { SelectProvider, useSelectContext } from "./useSelectContext.js";
import { ScrollContainerContext } from "@seed-design/lynx-react-use-press-tap";
import { useSelectItem, type UseSelectItemProps } from "./useSelectItem.js";
import { SelectItemProvider } from "./useSelectItemContext.js";
import {
  SelectScrollAreaContext,
  useSelectScrollArea,
  type SelectScrollAreaBinding,
} from "./useSelectScrollArea.js";
import { useSelectTrigger, type UseSelectTriggerProps } from "./useSelectTrigger.js";

type ViewProps = IntrinsicElements["view"];
type TextProps = IntrinsicElements["text"];
type ScrollViewProps = IntrinsicElements["scroll-view"];
/** Parts that merge positioning style accept only object styles. */
type StyledViewProps = Omit<ViewProps, "style"> & { style?: CSSProperties };
type TapHandler = NonNullable<ViewProps["bindtap"]>;
type TouchHandler = NonNullable<ViewProps["bindtouchstart"]>;
type LayoutHandler = NonNullable<ViewProps["bindlayoutchange"]>;

type OverlayEventProps = Pick<
  OverlayProps,
  "bindshowoverlay" | "binddismissoverlay" | "bindrequestclose"
>;

/**
 * How long to wait before hiding the Positioner when no signal reports that the close transition
 * ended.
 */
const EXIT_FALLBACK_MS = 200;
/**
 * Minimum available height (px) to secure when choosing placement near screen edges. Not the
 * minimum list height.
 */
const MINIMUM_AVAILABLE_HEIGHT = 200;

const BACKDROP_STYLE: CSSProperties = {
  position: "absolute",
  top: "0px",
  right: "0px",
  bottom: "0px",
  left: "0px",
};

const FILL_STYLE: CSSProperties = { width: "100%", height: "100%" };
let nextScrollAreaId = 0;

function toPixel(value: number) {
  return `${value}px`;
}

/**
 * Measures the safe area with the deprecated probe only when there is no `SafeAreaProvider` (or
 * `SeedProvider`). Reads it in the same subtree as Content, not in the Positioner body, so it sees
 * the same Provider value as Content.
 *
 * TODO(next major): Use only the Provider value and remove the probe.
 */
function SafeAreaProbeFallback(props: SafeAreaProbeProps) {
  const insets = React.useContext(SafeAreaContext);
  return insets ? null : <SafeAreaProbe {...props} />;
}

function assignNodeRef(ref: React.ForwardedRef<unknown>, node: NodesRef | null) {
  if (typeof ref === "function") ref(node);
  else if (ref) ref.current = node;
}

/**
 * Runs the user touch handler first, then updates the pressed state. Without a user handler, uses
 * the press handler as is.
 */
function withPressTouch(handler: ViewProps["bindtouchstart"], press: TouchHandler): TouchHandler {
  if (!handler) return press;

  return (...args) => {
    "background only";
    handler(...args);
    press(...args);
  };
}

function areStylesEqual(left: object | undefined, right: object | undefined) {
  if (left === right) return true;
  if (!left || !right) return false;
  const leftEntries = Object.entries(left);
  if (leftEntries.length !== Object.keys(right).length) return false;

  return leftEntries.every(([key, value]) =>
    Object.is(value, (right as Record<string, unknown>)[key]),
  );
}

////////////////////////////////////////////////////////////////////////////////////
// Root
////////////////////////////////////////////////////////////////////////////////////

export interface SelectRootProps extends UseSelectProps {
  children?: React.ReactNode;
}

/**
 * @platform Lynx
 *
 * Passes the `useSelect` result to child parts. Renders no native element. Lynx has no DOM focus,
 * keyboard navigation, typeahead, hidden native select and form submission, ARIA ids, or `asChild`.
 */
export function SelectRoot(props: SelectRootProps): React.ReactElement {
  const { children, ...selectProps } = props;
  const api = useSelect(selectProps);
  return <SelectProvider value={api}>{children}</SelectProvider>;
}

SelectRoot.displayName = "SelectRoot";

////////////////////////////////////////////////////////////////////////////////////
// Trigger / Value / Placeholder
////////////////////////////////////////////////////////////////////////////////////

export interface SelectTriggerProps
  extends Omit<UseSelectTriggerProps, "ref">, Omit<ViewProps, keyof UseSelectTriggerProps> {}

/**
 * A native `<view>` that opens and closes the list on tap. It is the reference element for
 * positioning. Uses `useSelectTrigger`.
 */
export const SelectTrigger = React.forwardRef<unknown, SelectTriggerProps>((props, ref) => {
  const {
    children,
    bindtap,
    "main-thread:bindtap": mainThreadBindtap,
    "main-thread:bindtouchstart": mainThreadBindtouchstart,
    "main-thread:bindtouchend": mainThreadBindtouchend,
    "main-thread:bindtouchcancel": mainThreadBindtouchcancel,
    "accessibility-element": accessibilityElement,
    "accessibility-label": accessibilityLabel,
    "accessibility-traits": accessibilityTraits,
    bindtouchstart,
    bindtouchend,
    bindtouchcancel,
    ...nativeProps
  } = props;

  const { rootRef, rootProps } = useSelectTrigger({
    ref,
    bindtap,
    "main-thread:bindtap": mainThreadBindtap,
    "main-thread:bindtouchstart": mainThreadBindtouchstart,
    "main-thread:bindtouchend": mainThreadBindtouchend,
    "main-thread:bindtouchcancel": mainThreadBindtouchcancel,
    "accessibility-element": accessibilityElement,
    "accessibility-label": accessibilityLabel,
    "accessibility-traits": accessibilityTraits,
  });

  return (
    <view
      ref={rootRef as ViewProps["ref"]}
      {...rootProps}
      {...nativeProps}
      bindtouchstart={withPressTouch(bindtouchstart, rootProps.bindtouchstart)}
      bindtouchend={withPressTouch(bindtouchend, rootProps.bindtouchend)}
      bindtouchcancel={withPressTouch(bindtouchcancel, rootProps.bindtouchcancel)}
    >
      {children}
    </view>
  );
});

SelectTrigger.displayName = "SelectTrigger";

export interface SelectValueProps extends Omit<ViewProps, "children"> {
  children?: React.ReactNode;
}

/**
 * Displays the selected value. Renders nothing when `showPlaceholder`. Without `children`, displays
 * `displayValue`, wrapping strings and numbers in a native `<text>` and other nodes in a native
 * `<view>`.
 */
export const SelectValue = React.forwardRef<unknown, SelectValueProps>((props, ref) => {
  const { children, ...nativeProps } = props;
  const { showPlaceholder, displayValue } = useSelectContext();
  if (showPlaceholder) return null;
  const content = children ?? displayValue;

  if (typeof content === "string" || typeof content === "number") {
    return (
      <text {...(ref ? { ref: ref as TextProps["ref"] } : {})} {...nativeProps}>
        {content}
      </text>
    );
  }

  return (
    <view {...(ref ? { ref: ref as ViewProps["ref"] } : {})} {...(nativeProps as ViewProps)}>
      {content}
    </view>
  );
});

SelectValue.displayName = "SelectValue";

export interface SelectPlaceholderProps extends Omit<ViewProps, "children"> {
  children?: React.ReactNode;
}

/**
 * Displays `children` when there is no value or no item matches the selected value. Wraps strings
 * and numbers in a native `<text>` and other nodes in a native `<view>`.
 */
export const SelectPlaceholder = React.forwardRef<unknown, SelectPlaceholderProps>((props, ref) => {
  const { children, ...nativeProps } = props;
  const { showPlaceholder } = useSelectContext();
  if (!showPlaceholder) return null;

  if (typeof children === "string" || typeof children === "number") {
    return (
      <text {...(ref ? { ref: ref as TextProps["ref"] } : {})} {...nativeProps}>
        {children}
      </text>
    );
  }

  return (
    <view {...(ref ? { ref: ref as ViewProps["ref"] } : {})} {...(nativeProps as ViewProps)}>
      {children}
    </view>
  );
});

SelectPlaceholder.displayName = "SelectPlaceholder";

////////////////////////////////////////////////////////////////////////////////////
// Positioner
////////////////////////////////////////////////////////////////////////////////////

export interface SelectPositionerProps
  extends
    StyledViewProps,
    Pick<OverlayViewProps, "container" | "overlayLevel" | "overlayViewProps"> {}

/**
 * A list layer that covers the whole screen, built on lynx-ui `OverlayView`. The layer holds a
 * backdrop and a tap area at the Trigger's position, with `SelectContent` placed above them.
 *
 * Stays mounted while closed so items register and the `defaultValue` label and icon resolve before
 * opening. How it hides depends on the mode.
 *
 * - Without `container`, a native `<view>` with `position: fixed` is the layer. It draws only
 *   inside the Lynx view, and its order relative to other elements is set by the z-index in
 *   `className` or `style`. It is hidden with `display: none` while closed. There is no `"dismiss"`
 *   reason, and Android back closes the host screen.
 * - With `container`, renders into a native `<overlay>` that covers beyond the Lynx view. While
 *   closed, sets `visible` in `overlayViewProps` to `false`. Defaults `"event-through"` to `false`
 *   so the backdrop receives taps. A close request from the native overlay (Android back) closes
 *   with the `"dismiss"` reason. `overlayLevel` uses only its value at first mount.
 *
 * Tapping the backdrop closes with the `"interactOutside"` reason, and tapping the Trigger's
 * position closes with `"trigger"`.
 */
export const SelectPositioner = React.forwardRef<unknown, SelectPositionerProps>((props, ref) => {
  const { children, className, style, container, overlayLevel, overlayViewProps, ...nativeProps } =
    props;

  const overlayEvents = overlayViewProps as OverlayEventProps | undefined;

  const {
    mounted,
    setOpen,
    finishClose,
    layerRef,
    safeAreaRef,
    layerRect,
    triggerRect,
    triggerHandlers,
  } = useSelectContext();

  // When mounted with overlayLevel, iOS sends binddismissoverlay once before showing. Only a close
  // after it is shown counts as "dismiss". Like OverlayView, this uses the overlayLevel at mount.
  const shownRef = React.useRef(overlayLevel === undefined);

  // Android dismisses the native overlay itself on back press, and the same `<overlay>` element is
  // not shown again when `visible` turns true. Remount it after that close.
  const [overlayKey, setOverlayKey] = React.useState(0);

  const handleLayerRef = React.useCallback(
    (node: NodesRef | null) => {
      layerRef.current = node;
      assignNodeRef(ref, node);
    },
    [layerRef, ref],
  );

  const handleBackdropTap = React.useCallback<TapHandler>(
    (event) => {
      "background only";
      setOpen(false, { reason: "interactOutside", event });
    },
    [setOpen],
  );

  const handleShowOverlay = React.useCallback(
    (event: BaseEvent) => {
      "background only";
      overlayEvents?.bindshowoverlay?.(event);
      shownRef.current = true;
    },
    [overlayEvents?.bindshowoverlay],
  );

  const handleDismissOverlay = React.useCallback(
    (event: BaseEvent) => {
      "background only";
      overlayEvents?.binddismissoverlay?.(event);
      // Also fires when visible turns false after the Select closes, but setOpen ignores it since
      // it is already closed.
      if (!shownRef.current) return;
      setOpen(false, { reason: "dismiss", event });
      finishClose(true);
    },
    [finishClose, setOpen, overlayEvents?.binddismissoverlay],
  );

  const handleRequestClose = React.useCallback(
    (event: BaseEvent) => {
      "background only";
      overlayEvents?.bindrequestclose?.(event);
      setOpen(false, { reason: "dismiss", event });
      finishClose(true);
      setOverlayKey((key) => key + 1);
    },
    [finishClose, setOpen, overlayEvents?.bindrequestclose],
  );

  const triggerProxyStyle: CSSProperties | null =
    triggerRect && layerRect
      ? {
          position: "absolute",
          left: toPixel(triggerRect.left - layerRect.left),
          top: toPixel(triggerRect.top - layerRect.top),
          width: toPixel(triggerRect.width),
          height: toPixel(triggerRect.height),
        }
      : null;

  // Turn off the overlay layer's event-through default so the backdrop, not the screen below,
  // receives outside taps. Passing it on open would override overlayLevel's delayed display, so
  // pass it only while closed.
  const overlayLayerProps: ViewProps & OverlayEventProps & { visible?: boolean } = {
    "event-through": false,
    ...(mounted ? {} : { visible: false }),
    ...overlayViewProps,
    bindshowoverlay: handleShowOverlay,
    binddismissoverlay: handleDismissOverlay,
    bindrequestclose: handleRequestClose,
  };

  return (
    <OverlaySafeAreaProvider container={container}>
      <OverlayView
        key={overlayKey}
        container={container}
        overlayLevel={overlayLevel}
        overlayViewProps={container ? overlayLayerProps : overlayViewProps}
        className={className}
        style={{
          position: container ? "relative" : "fixed",
          left: "0px",
          top: "0px",
          width: "100%",
          height: "100%",
          // View mode has no visible, so hide with display. Also change overflow so text in a
          // hidden view is not drawn on iOS. A removed inline key can keep its previous value, so
          // always set it.
          ...(container
            ? {}
            : { display: mounted ? "flex" : "none", overflow: mounted ? "visible" : "hidden" }),
          ...style,
        }}
      >
        {/* By default, Android views do not consume platform touches, so dragging while open also
            scrolls the native scroll area below. This is inherited by children and does not block
            scrolling of a scroll-view inside the layer. Below Lynx 4.1, this attribute alone does
            not prevent flattening, which leaves no native view to consume touches, so flatten is
            also disabled. */}
        <view
          ref={handleLayerRef as ViewProps["ref"]}
          style={FILL_STYLE}
          native-interaction-enabled={true}
          flatten={false}
          {...nativeProps}
        >
          <view style={BACKDROP_STYLE} bindtap={handleBackdropTap}>
            <SafeAreaProbeFallback nodesRef={safeAreaRef} position="absolute" />
          </view>
          {triggerProxyStyle && <view style={triggerProxyStyle} {...triggerHandlers} />}
          {children}
        </view>
      </OverlayView>
    </OverlaySafeAreaProvider>
  );
});

SelectPositioner.displayName = "SelectPositioner";

////////////////////////////////////////////////////////////////////////////////////
// Content
////////////////////////////////////////////////////////////////////////////////////

export interface SelectContentProps extends StyledViewProps {
  /**
   * Maximum height (px) of the list viewport. Used for positioning and deciding whether to scroll.
   * When omitted, it grows up to the available height.
   */
  maxHeight?: number;
}

/**
 * A native content `<view>` that measures its size to compute position. Place it inside
 * `SelectPositioner`, and place items inside `SelectScrollArea` (or a viewport connected with
 * `useSelectScrollArea`).
 *
 * When opened, measures the list size, the Trigger, the Lynx root bounds minus the safe area, and
 * the layer to compute position. The width is the Trigger width, capped to the available width and
 * then re-measured. Until the computation finishes, the content is hidden with `visibility:
 * hidden`, and late measurements are discarded. Reopening or a `style` change discards the previous
 * measurement and measures again. When the list is taller than the computed height, scrolls only as
 * much as needed to show the selected item. If `finishClose` is not called after closing, hides the
 * Positioner after 200ms.
 */
export const SelectContent = React.forwardRef<unknown, SelectContentProps>((props, ref) => {
  const { children, style, maxHeight, ...nativeProps } = props;
  const safeAreaInsets = React.useContext(SafeAreaContext);

  const {
    open,
    mounted,
    positioned,
    position,
    layerRect,
    openEpoch,
    isOpenRef,
    openEpochRef,
    triggerRef,
    layerRef,
    safeAreaRef,
    placement,
    gutter,
    overflowPadding,
    selectedItemNodeRef,
    setPosition,
    resetPosition,
    finishClose,
  } = useSelectContext();

  const measurementVersionRef = React.useRef(0);
  const intrinsicMeasurementVersionRef = React.useRef(0);
  const scrollRequestVersionRef = React.useRef(0);
  const scrolledEpochRef = React.useRef<number | null>(null);
  const measurementConfigRef = React.useRef(0);
  const configuredStyleRef = React.useRef(style);
  const configuredMaxHeightRef = React.useRef(maxHeight);
  // ReactLynx reapplies the ref with a new node object even for the same element. Keep the node in
  // a ref and store only the fact that it first attached in state to start the measurement effect.
  const scrollNodeRef = React.useRef<NodesRef | null>(null);
  const scrollContentNodeRef = React.useRef<NodesRef | null>(null);
  const scrollAttachedRef = React.useRef(false);
  const scrollContentAttachedRef = React.useRef(false);
  const [scrollAttached, setScrollAttached] = React.useState(false);
  const [scrollContentAttached, setScrollContentAttached] = React.useState(false);
  const [scrollAreaId, setScrollAreaId] = React.useState<string | undefined>(undefined);

  const [intrinsicSize, setIntrinsicSize] = React.useState<{
    width: number;
    height: number;
    epoch: number;
    config: number;
  } | null>(null);

  const [widthConstraint, setWidthConstraint] = React.useState<number | null>(null);

  React.useEffect(() => {
    "background only";
    // Created once on the background thread and shared through state.
    setScrollAreaId(`seed-select-scroll-area-${nextScrollAreaId++}`);
  }, []);

  const measurePosition = React.useCallback(async () => {
    "background only";
    const referenceNode = triggerRef.current;
    const layerNode = layerRef.current;

    if (
      !open ||
      !referenceNode ||
      !layerNode ||
      !intrinsicSize ||
      intrinsicSize.epoch !== openEpoch ||
      intrinsicSize.config !== measurementConfigRef.current
    ) {
      return;
    }

    const version = ++measurementVersionRef.current;

    const isCurrent = () =>
      version === measurementVersionRef.current &&
      isOpenRef.current &&
      openEpoch === openEpochRef.current;

    try {
      const [reference, root, layer, legacyBoundary] = await Promise.all([
        measureReferenceRect(referenceNode),
        measureRootRect(),
        getRectByRef({ current: layerNode }, true),
        // TODO(next major): Remove the probe path used when there is no Provider.
        safeAreaInsets ? null : measureFloatingBoundary(safeAreaRef.current),
      ]);

      if (!isCurrent()) return;
      const boundary = legacyBoundary?.boundary ?? getSafeAreaBoundary(root, layer, safeAreaInsets);
      const width = widthConstraint ?? reference.width;

      const nextPosition = await computePosition({
        reference,
        boundary,
        width,
        height:
          maxHeight === undefined
            ? intrinsicSize.height
            : Math.min(intrinsicSize.height, maxHeight),
        placement,
        gutter,
        overflowPadding,
        flip: { fallbackStrategy: "bestFit" },
        shift: { crossAxis: true },
        size: { order: "beforeFlip", minimumHeight: MINIMUM_AVAILABLE_HEIGHT },
      });

      if (!isCurrent()) return;

      if (nextPosition.availableWidth < width) {
        // Constraining the width can change the height through line wrapping, so measure again.
        const constrainedWidth = nextPosition.availableWidth;

        if (widthConstraint !== constrainedWidth) {
          measurementVersionRef.current++;
          measurementConfigRef.current++;
          intrinsicMeasurementVersionRef.current++;
          scrollRequestVersionRef.current++;
          setWidthConstraint(constrainedWidth);
          setIntrinsicSize(null);
          resetPosition();
        }

        return;
      }

      setPosition(nextPosition, layer, reference);
    } catch {
      // The native node can disappear during an async query. Keep the current epoch hidden.
    }
  }, [
    gutter,
    intrinsicSize,
    isOpenRef,
    layerRef,
    maxHeight,
    open,
    openEpoch,
    openEpochRef,
    overflowPadding,
    placement,
    resetPosition,
    safeAreaInsets,
    safeAreaRef,
    setPosition,
    triggerRef,
    widthConstraint,
  ]);

  const measureIntrinsicSize = React.useCallback(async () => {
    "background only";
    const scrollNode = scrollNodeRef.current;
    const scrollContentNode = scrollContentNodeRef.current;
    const epoch = openEpochRef.current;
    const config = measurementConfigRef.current;
    if (!isOpenRef.current || !scrollAreaId || !scrollNode || !scrollContentNode) return;
    const version = ++intrinsicMeasurementVersionRef.current;

    try {
      const rect = await getRectByRef({ current: scrollContentNode }, false, scrollAreaId);

      if (
        version !== intrinsicMeasurementVersionRef.current ||
        !isOpenRef.current ||
        epoch !== openEpochRef.current ||
        config !== measurementConfigRef.current
      ) {
        return;
      }

      setIntrinsicSize((current) =>
        current?.width === rect.width &&
        current.height === rect.height &&
        current.epoch === epoch &&
        current.config === config
          ? current
          : { width: rect.width, height: rect.height, epoch, config },
      );
    } catch {
      // A hidden layer can release its node during a query.
    }
  }, [isOpenRef, openEpochRef, scrollAreaId]);

  React.useEffect(() => {
    "background only";
    measurementVersionRef.current++;
    intrinsicMeasurementVersionRef.current++;
    scrollRequestVersionRef.current++;
    setWidthConstraint(null);
    resetPosition();
    // Reopening during the close transition does not change layout, so reuse the previous size and
    // measure again.
    setIntrinsicSize((current) => (current ? { ...current, epoch: openEpoch } : current));
    scrolledEpochRef.current = null;
    if (scrollNodeRef.current && scrollContentNodeRef.current) void measureIntrinsicSize();
  }, [openEpoch, measureIntrinsicSize, resetPosition]);

  React.useEffect(() => {
    "background only";
    if (open) return;
    measurementVersionRef.current++;
    intrinsicMeasurementVersionRef.current++;
    scrollRequestVersionRef.current++;
  }, [open]);

  React.useEffect(() => {
    "background only";

    return () => {
      measurementVersionRef.current++;
      intrinsicMeasurementVersionRef.current++;
      scrollRequestVersionRef.current++;
    };
  }, []);

  React.useEffect(() => {
    "background only";

    if (
      configuredMaxHeightRef.current === maxHeight &&
      areStylesEqual(configuredStyleRef.current, style)
    ) {
      return;
    }

    measurementVersionRef.current++;
    intrinsicMeasurementVersionRef.current++;
    scrollRequestVersionRef.current++;
    measurementConfigRef.current++;
    configuredStyleRef.current = style;
    configuredMaxHeightRef.current = maxHeight;
    setWidthConstraint(null);
    setIntrinsicSize(null);
    resetPosition();
    if (scrollNodeRef.current && scrollContentNodeRef.current) void measureIntrinsicSize();
  }, [maxHeight, measureIntrinsicSize, resetPosition, style]);

  React.useEffect(() => {
    "background only";
    if (scrollAttached && scrollContentAttached) void measureIntrinsicSize();
  }, [measureIntrinsicSize, scrollAttached, scrollContentAttached]);

  React.useEffect(() => {
    "background only";
    if (open) void measurePosition();
  }, [open, measurePosition]);

  React.useEffect(() => {
    "background only";
    if (open && widthConstraint != null) void measureIntrinsicSize();
  }, [open, measureIntrinsicSize, widthConstraint]);

  React.useEffect(() => {
    "background only";
    const requestVersion = ++scrollRequestVersionRef.current;
    const epoch = openEpoch;
    const scrollNode = scrollNodeRef.current;
    const selectedItemNode = selectedItemNodeRef?.current;

    if (
      !open ||
      !positioned ||
      !position ||
      !intrinsicSize ||
      intrinsicSize.epoch !== epoch ||
      intrinsicSize.config !== measurementConfigRef.current ||
      !selectedItemNode ||
      !scrollNode ||
      !scrollAreaId ||
      scrolledEpochRef.current === epoch
    ) {
      return;
    }

    if (intrinsicSize.height <= position.height) {
      scrolledEpochRef.current = epoch;
      return;
    }

    void getRectByRef({ current: selectedItemNode }, false, scrollAreaId)
      .then((item) => {
        if (
          requestVersion !== scrollRequestVersionRef.current ||
          !isOpenRef.current ||
          epoch !== openEpochRef.current ||
          scrolledEpochRef.current === epoch
        ) {
          return;
        }

        const offset =
          item.top < 0
            ? item.top
            : item.bottom > position.height
              ? item.bottom - position.height
              : 0;

        if (offset === 0) {
          scrolledEpochRef.current = epoch;
          return;
        }

        try {
          scrollNode.invoke({ method: "scrollBy", params: { offset } }).exec();
          scrolledEpochRef.current = epoch;
        } catch {
          // Test refs do not implement native UI methods.
        }
      })
      .catch(() => {
        // An item can be replaced before its native position is available.
      });
  }, [
    intrinsicSize,
    isOpenRef,
    open,
    openEpoch,
    openEpochRef,
    position,
    positioned,
    scrollAreaId,
    scrollAttached,
    selectedItemNodeRef,
  ]);

  React.useEffect(() => {
    "background only";
    if (open || !mounted) return;

    const timer = setTimeout(() => {
      "background only";
      finishClose();
    }, EXIT_FALLBACK_MS);

    return () => clearTimeout(timer);
  }, [mounted, open, finishClose]);

  const handleScrollRef = React.useCallback((node: NodesRef | null) => {
    scrollNodeRef.current = node;

    if (node && !scrollAttachedRef.current) {
      scrollAttachedRef.current = true;
      setScrollAttached(true);
    }
  }, []);

  const handleScrollContentRef = React.useCallback((node: NodesRef | null) => {
    scrollContentNodeRef.current = node;

    if (node && !scrollContentAttachedRef.current) {
      scrollContentAttachedRef.current = true;
      setScrollContentAttached(true);
    }
  }, []);

  const handleScrollContentLayoutChange = React.useCallback<LayoutHandler>(() => {
    "background only";
    void measureIntrinsicSize();
  }, [measureIntrinsicSize]);

  const handleRef = React.useCallback((node: NodesRef | null) => assignNodeRef(ref, node), [ref]);

  const enableScroll = Boolean(
    position &&
    intrinsicSize &&
    intrinsicSize.epoch === openEpoch &&
    intrinsicSize.config === measurementConfigRef.current &&
    intrinsicSize.height > position.height,
  );

  const viewportHeight = position?.height;

  const scrollAreaBinding = React.useMemo<SelectScrollAreaBinding>(
    () => ({
      scrollAreaProps: {
        ref: handleScrollRef,
        id: scrollAreaId,
        "scroll-orientation": "vertical",
        "enable-scroll": enableScroll,
        style: viewportHeight === undefined ? undefined : { height: toPixel(viewportHeight) },
      },
      contentProps: {
        ref: handleScrollContentRef,
        bindlayoutchange: handleScrollContentLayoutChange,
      },
    }),
    [
      enableScroll,
      handleScrollContentLayoutChange,
      handleScrollContentRef,
      handleScrollRef,
      scrollAreaId,
      viewportHeight,
    ],
  );

  const placed = positioned && position !== null && layerRect !== null;

  return (
    <view
      ref={handleRef as ViewProps["ref"]}
      style={{
        position: "absolute",
        left: toPixel(placed ? position.left - layerRect.left : 0),
        top: toPixel(placed ? position.top - layerRect.top : 0),
        visibility: placed ? "visible" : "hidden",
        transformOrigin: placed ? position.transformOrigin : "center",
        ...(placed ? { width: toPixel(position.width) } : {}),
        ...(widthConstraint != null ? { width: toPixel(widthConstraint) } : {}),
        ...style,
      }}
      {...nativeProps}
    >
      <SelectScrollAreaContext.Provider value={scrollAreaBinding}>
        {children}
      </SelectScrollAreaContext.Provider>
    </view>
  );
});

SelectContent.displayName = "SelectContent";

////////////////////////////////////////////////////////////////////////////////////
// ScrollArea
////////////////////////////////////////////////////////////////////////////////////

export interface SelectScrollAreaProps extends Omit<ScrollViewProps, "style"> {
  style?: CSSProperties;
  /** className of the native `<view>` that wraps the whole list. */
  contentClassName?: string;
}

/**
 * The list viewport, a vertical native `<scroll-view>`, and the list `<view>` inside it. Place it
 * inside `SelectContent`. `SelectContent` computes position from the list `<view>` size, sets the
 * viewport height, and scrolls to show the selected item. To render the viewport yourself, use
 * `useSelectScrollArea`.
 */
export const SelectScrollArea = React.forwardRef<unknown, SelectScrollAreaProps>((props, ref) => {
  const { children, style, contentClassName, ...nativeProps } = props;
  const { scrollAreaProps, contentProps } = useSelectScrollArea();

  const handleRef = React.useCallback(
    (node: NodesRef | null) => {
      scrollAreaProps.ref(node);
      assignNodeRef(ref, node);
    },
    [ref, scrollAreaProps.ref],
  );

  return (
    <scroll-view
      ref={handleRef as ScrollViewProps["ref"]}
      id={scrollAreaProps.id}
      scroll-orientation={scrollAreaProps["scroll-orientation"]}
      enable-scroll={scrollAreaProps["enable-scroll"]}
      {...nativeProps}
      style={{ ...scrollAreaProps.style, ...style }}
    >
      <view
        ref={contentProps.ref as ViewProps["ref"]}
        className={contentClassName}
        bindlayoutchange={contentProps.bindlayoutchange}
      >
        <ScrollContainerContext.Provider value={true}>{children}</ScrollContainerContext.Provider>
      </view>
    </scroll-view>
  );
});

SelectScrollArea.displayName = "SelectScrollArea";

////////////////////////////////////////////////////////////////////////////////////
// Group
////////////////////////////////////////////////////////////////////////////////////

export interface SelectGroupProps extends ViewProps {}

/** A native `<view>` that groups items. */
export const SelectGroup = React.forwardRef<unknown, SelectGroupProps>((props, ref) => {
  const { children, ...nativeProps } = props;

  return (
    <view {...(ref ? { ref: ref as ViewProps["ref"] } : {})} {...nativeProps}>
      {children}
    </view>
  );
});

SelectGroup.displayName = "SelectGroup";

export interface SelectGroupLabelProps extends TextProps {}

/** A native `<text>` group title. Defaults to `accessibility-heading`. */
export const SelectGroupLabel = React.forwardRef<unknown, SelectGroupLabelProps>((props, ref) => {
  const { children, "accessibility-heading": accessibilityHeading = true, ...nativeProps } = props;

  return (
    <text
      {...(ref ? { ref: ref as TextProps["ref"] } : {})}
      accessibility-heading={accessibilityHeading}
      {...nativeProps}
    >
      {children}
    </text>
  );
});

SelectGroupLabel.displayName = "SelectGroupLabel";

////////////////////////////////////////////////////////////////////////////////////
// Item
////////////////////////////////////////////////////////////////////////////////////

export interface SelectItemProps
  extends Omit<UseSelectItemProps, "ref">, Omit<ViewProps, keyof UseSelectItemProps> {}

/**
 * A native `<view>` for a selectable item. Connects registration, selection, and accessibility with
 * `useSelectItem`. Descendants read `selected`, `disabled`, `pressed`, `label`, and `icon` through
 * `useSelectItemContext`.
 */
export const SelectItem = React.forwardRef<unknown, SelectItemProps>((props, ref) => {
  const {
    children,
    value,
    label,
    textValue,
    icon,
    disabled,
    readOnly,
    bindtap,
    "main-thread:bindtap": mainThreadBindtap,
    "main-thread:bindtouchstart": mainThreadBindtouchstart,
    "main-thread:bindtouchend": mainThreadBindtouchend,
    "main-thread:bindtouchcancel": mainThreadBindtouchcancel,
    "accessibility-element": accessibilityElement,
    "accessibility-label": accessibilityLabel,
    "accessibility-traits": accessibilityTraits,
    "accessibility-value": accessibilityValue,
    bindtouchstart,
    bindtouchend,
    bindtouchcancel,
    ...nativeProps
  } = props;

  const api = useSelectItem({
    ref,
    value,
    label,
    textValue,
    icon,
    disabled,
    readOnly,
    bindtap,
    "main-thread:bindtap": mainThreadBindtap,
    "main-thread:bindtouchstart": mainThreadBindtouchstart,
    "main-thread:bindtouchend": mainThreadBindtouchend,
    "main-thread:bindtouchcancel": mainThreadBindtouchcancel,
    "accessibility-element": accessibilityElement,
    "accessibility-label": accessibilityLabel,
    "accessibility-traits": accessibilityTraits,
    "accessibility-value": accessibilityValue,
  });

  return (
    <SelectItemProvider value={api}>
      <view
        ref={api.rootRef as ViewProps["ref"]}
        {...api.rootProps}
        {...nativeProps}
        bindtouchstart={withPressTouch(bindtouchstart, api.rootProps.bindtouchstart)}
        bindtouchend={withPressTouch(bindtouchend, api.rootProps.bindtouchend)}
        bindtouchcancel={withPressTouch(bindtouchcancel, api.rootProps.bindtouchcancel)}
      >
        {children}
      </view>
    </SelectItemProvider>
  );
});

SelectItem.displayName = "SelectItem";
