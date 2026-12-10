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
import { createMeasureSession, type MeasureSession } from "@seed-design/headless-core";
import { scheduleFrame } from "@seed-design/lynx-react-create-parts";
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
 * `useSelect` 결과를 하위 파트에 전달합니다. native 요소를 렌더링하지 않습니다. Lynx에는 DOM focus,
 * 키보드 탐색, typeahead, hidden native select와 form 제출, ARIA id, `asChild`가 없습니다.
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
 * 탭하면 목록을 열고 닫는 native `<view>`입니다. 위치 계산의 기준 요소입니다. `useSelectTrigger`를 사용합니다.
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
 * 선택한 값을 표시합니다. `showPlaceholder`이면 렌더링하지 않습니다. `children`이 없으면 `displayValue`를
 * 표시하며, 문자열·숫자는 native `<text>`, 그 밖의 노드는 native `<view>`로 감쌉니다.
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
 * 값이 없거나 선택한 값의 항목을 찾지 못했을 때 `children`을 표시합니다. 문자열·숫자는 native `<text>`,
 * 그 밖의 노드는 native `<view>`로 감쌉니다.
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
 * 화면 전체를 덮는 목록 레이어입니다. lynx-ui `OverlayView`를 사용합니다. 레이어 안에 backdrop과 Trigger
 * 위치의 탭 영역을 두고, 그 위에 `SelectContent`를 배치합니다.
 *
 * 닫힌 동안에도 mount해 두어 항목이 등록되고 `defaultValue`의 label·icon을 열기 전에 해석합니다. 숨기는 방법은
 * 모드마다 다릅니다.
 *
 * - `container`가 없으면 `position: fixed`인 native `<view>`가 레이어입니다. Lynx view 안에만 그려지며,
 *   다른 요소와의 순서는 `className`·`style`의 z-index로 정합니다. 닫힌 동안 `display: none`으로 숨깁니다.
 *   `"dismiss"` reason은 없고, Android 뒤로 가기는 host 화면을 닫습니다.
 * - `container`를 지정하면 Lynx view 밖까지 덮는 native `<overlay>`에 렌더링합니다. 닫힌 동안
 *   `overlayViewProps`의 `visible`을 `false`로 둡니다. backdrop이 탭을 받도록 `"event-through"` 기본값을
 *   `false`로 둡니다. native overlay의 닫힘 요청(Android 뒤로 가기)은 `"dismiss"` reason으로 닫습니다.
 *   `overlayLevel`은 처음 mount할 때의 값만 씁니다.
 *
 * backdrop을 탭하면 `"interactOutside"`, Trigger 위치를 탭하면 `"trigger"` reason으로 닫습니다.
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

interface SelectMeasureSessions {
  position: MeasureSession;
  intrinsicSize: MeasureSession;
  scroll: MeasureSession;
}

function invalidateMeasurements(sessions: SelectMeasureSessions) {
  sessions.position.invalidate();
  sessions.intrinsicSize.invalidate();
  sessions.scroll.invalidate();
}

export interface SelectContentProps extends StyledViewProps {
  /**
   * 목록 viewport의 최대 높이(px)입니다. 위치 계산과 스크롤 여부 판단에 씁니다. 생략하면 가용 높이까지
   * 늘어납니다.
   */
  maxHeight?: number;
}

/**
 * 크기를 측정해 위치를 계산하는 콘텐츠 native `<view>`입니다. `SelectPositioner` 안에 두고, 항목은
 * `SelectScrollArea`(또는 `useSelectScrollArea`로 연결한 viewport) 안에 둡니다.
 *
 * 열리면 목록 크기와 Trigger, 안전 영역을 뺀 Lynx root 경계, 레이어를 측정해 위치를 계산합니다. 너비는
 * Trigger 너비이며 가용 너비보다 넓으면 제한하고 다시 측정합니다. 계산을 마치기 전에는 `visibility: hidden`으로
 * 숨기고, 늦게 끝난 측정은 버립니다. 다시 열리거나 `style`이 바뀌면 이전 측정 결과를 버리고 다시 측정합니다. 목록이
 * 계산한 높이보다 길면 선택 항목이 보이도록 필요한 만큼만 스크롤합니다. 닫힌 뒤 `finishClose`가 호출되지
 * 않으면 200ms 뒤 Positioner를 숨깁니다.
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

  const [sessions] = React.useState<SelectMeasureSessions>(() => {
    const options = {
      requestFrame: scheduleFrame,
      isActive: () => isOpenRef.current,
      getEpoch: () => openEpochRef.current,
    };

    return {
      position: createMeasureSession(options),
      intrinsicSize: createMeasureSession(options),
      scroll: createMeasureSession(options),
    };
  });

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

    // The current epoch stays hidden when a measurement is discarded.
    await sessions.position.run(async (isCurrent) => {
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
          invalidateMeasurements(sessions);
          measurementConfigRef.current++;
          setWidthConstraint(constrainedWidth);
          setIntrinsicSize(null);
          resetPosition();
        }

        return;
      }

      setPosition(nextPosition, layer, reference);
    });
  }, [
    gutter,
    intrinsicSize,
    layerRef,
    maxHeight,
    open,
    openEpoch,
    overflowPadding,
    placement,
    resetPosition,
    safeAreaInsets,
    safeAreaRef,
    sessions,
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

    // Every config change also invalidates this session, so a current result has the current config.
    await sessions.intrinsicSize.run(async (isCurrent) => {
      const rect = await getRectByRef({ current: scrollContentNode }, false, scrollAreaId);
      if (!isCurrent()) return;

      setIntrinsicSize((current) =>
        current?.width === rect.width &&
        current.height === rect.height &&
        current.epoch === epoch &&
        current.config === config
          ? current
          : { width: rect.width, height: rect.height, epoch, config },
      );
    });
  }, [isOpenRef, openEpochRef, scrollAreaId, sessions]);

  React.useEffect(() => {
    "background only";
    invalidateMeasurements(sessions);
    setWidthConstraint(null);
    resetPosition();
    // Reopening during the close transition does not change layout, so reuse the previous size and
    // measure again.
    setIntrinsicSize((current) => (current ? { ...current, epoch: openEpoch } : current));
    scrolledEpochRef.current = null;
    if (scrollNodeRef.current && scrollContentNodeRef.current) void measureIntrinsicSize();
  }, [openEpoch, measureIntrinsicSize, resetPosition, sessions]);

  React.useEffect(() => {
    "background only";
    if (!open) invalidateMeasurements(sessions);
  }, [open, sessions]);

  React.useEffect(() => {
    "background only";

    return () => {
      sessions.position.dispose();
      sessions.intrinsicSize.dispose();
      sessions.scroll.dispose();
    };
  }, [sessions]);

  React.useEffect(() => {
    "background only";

    if (
      configuredMaxHeightRef.current === maxHeight &&
      areStylesEqual(configuredStyleRef.current, style)
    ) {
      return;
    }

    invalidateMeasurements(sessions);
    measurementConfigRef.current++;
    configuredStyleRef.current = style;
    configuredMaxHeightRef.current = maxHeight;
    setWidthConstraint(null);
    setIntrinsicSize(null);
    resetPosition();
    if (scrollNodeRef.current && scrollContentNodeRef.current) void measureIntrinsicSize();
  }, [maxHeight, measureIntrinsicSize, resetPosition, sessions, style]);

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
    const epoch = openEpoch;
    const scrollNode = scrollNodeRef.current;
    const selectedItemNode = selectedItemNodeRef?.current;

    void sessions.scroll.run(async (isCurrent) => {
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

      const item = await getRectByRef({ current: selectedItemNode }, false, scrollAreaId);
      if (!isCurrent() || scrolledEpochRef.current === epoch) return;

      const offset =
        item.top < 0 ? item.top : item.bottom > position.height ? item.bottom - position.height : 0;

      if (offset !== 0) {
        // Throws in tests, whose refs do not implement native UI methods.
        scrollNode.invoke({ method: "scrollBy", params: { offset } }).exec();
      }

      scrolledEpochRef.current = epoch;
    });
  }, [
    intrinsicSize,
    open,
    openEpoch,
    position,
    positioned,
    scrollAreaId,
    scrollAttached,
    selectedItemNodeRef,
    sessions,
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
  /** 목록 전체를 감싸는 native `<view>`의 className입니다. */
  contentClassName?: string;
}

/**
 * 목록 viewport인 세로 native `<scroll-view>`와 그 안의 목록 `<view>`입니다. `SelectContent` 안에 둡니다.
 * `SelectContent`가 목록 `<view>`의 크기로 위치를 계산하고, viewport 높이를 정하며, 선택 항목이 보이도록
 * 스크롤합니다. 직접 viewport를 렌더링하려면 `useSelectScrollArea`를 사용하세요.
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

/** 항목을 묶는 native `<view>`입니다. */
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

/** 그룹 제목 native `<text>`입니다. `accessibility-heading`을 기본값으로 둡니다. */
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
 * 선택 항목 native `<view>`입니다. `useSelectItem`으로 등록·선택·접근성을 연결합니다. 하위 요소는
 * `useSelectItemContext`로 `selected`·`disabled`·`pressed`와 `label`·`icon`을 읽습니다.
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
