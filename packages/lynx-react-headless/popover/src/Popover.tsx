import * as React from "@lynx-js/react";
import { getRectByRef } from "@lynx-js/lynx-ui-common";
import { OverlayView, type OverlayViewProps } from "@lynx-js/lynx-ui-overlay";
import type { CSSProperties, IntrinsicElements, NodesRef } from "@lynx-js/types";
import {
  computePosition,
  type FloatingBoundary,
  getSafeAreaBoundary,
  measureFloatingBoundary,
  measureReferenceRect,
  measureRootRect,
  OverlaySafeAreaProvider,
  SafeAreaProbe,
  type SafeAreaProbeProps,
} from "@seed-design/lynx-react-floating";
import { normalizePositioning } from "@seed-design/headless-core";
import { SafeAreaContext } from "@seed-design/lynx-react-use-safe-area";

import { usePopover, type UsePopoverProps } from "./usePopover.js";
import { usePopoverCloseButton, type UsePopoverCloseButtonProps } from "./usePopoverCloseButton.js";
import { PopoverProvider, usePopoverContext, usePopoverPosition } from "./usePopoverContext.js";
import { getPopoverInstance, popoverParts, usePopoverParts } from "./popoverParts.js";

type ViewProps = IntrinsicElements["view"];
/** Parts that merge the position style accept only object styles. */
type StyledViewProps = Omit<ViewProps, "style"> & { style?: CSSProperties };
type TapHandler = NonNullable<ViewProps["bindtap"]>;
type TouchHandler = NonNullable<ViewProps["bindtouchstart"]>;
type LayoutHandler = NonNullable<ViewProps["bindlayoutchange"]>;
type GlobalTouchHandler = NonNullable<ViewProps["global-bindtouchstart"]>;

/** How long to wait before unmounting the Positioner when no exit-transition end signal arrives. */
const EXIT_FALLBACK_MS = 200;

/**
 * 위치가 이 횟수만큼 연속으로 같게 측정되면 추적을 멈춥니다. 탭 직후 시작하는 애니메이션처럼 조금 늦게 움직이는
 * 기준 요소도 따라가도록 여유를 둡니다.
 */
const SETTLED_MEASUREMENTS = 10;

function toPixel(value: number) {
  return `${value}px`;
}

/**
 * Snaps layer coordinates to device pixels. Android rounds element edges to whole pixels, so the content
 * height varies by 1px with the fractional part of a coordinate. Recomputing coordinates from that height
 * would loop measurement and rendering every frame.
 */
function snapToDevicePixel(value: number) {
  const pixelRatio = typeof SystemInfo === "undefined" ? undefined : SystemInfo.pixelRatio;
  if (typeof pixelRatio !== "number" || pixelRatio <= 0) return value;
  return Math.round(value * pixelRatio) / pixelRatio;
}

/**
 * Measures the safe area with the deprecated probe only without `SafeAreaProvider` (or `SeedProvider`).
 * Reads the context in the Content subtree, not the Positioner body, so it sees the same Provider value as
 * Content.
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

function withPressTouch(handler: ViewProps["bindtouchstart"], press: TouchHandler): TouchHandler {
  if (!handler) return press;

  return (...args) => {
    "background only";
    handler(...args);
    press(...args);
  };
}

function getLayoutSize(event: Parameters<LayoutHandler>[0]) {
  const width = event.detail?.width ?? event.params?.width;
  const height = event.detail?.height ?? event.params?.height;
  if (!Number.isFinite(width) || !Number.isFinite(height)) return null;
  return { width: Math.max(0, width), height: Math.max(0, height) };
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

export interface PopoverRootProps extends UsePopoverProps {
  children?: React.ReactNode;
}

/**
 * @platform Lynx
 *
 * Passes the `usePopover` result to the parts. Renders no native element.
 */
export function PopoverRoot(props: PopoverRootProps): React.ReactElement {
  const { children, ...popoverProps } = props;
  const api = usePopover(popoverProps);
  return <PopoverProvider value={api}>{children}</PopoverProvider>;
}

PopoverRoot.displayName = "PopoverRoot";

////////////////////////////////////////////////////////////////////////////////////
// Anchor / Trigger
////////////////////////////////////////////////////////////////////////////////////

export interface PopoverAnchorProps extends ViewProps {}

/**
 * Native `<view>` used as the positioning reference. Tapping it does not toggle the popover, and it sets
 * no accessibility defaults. Takes precedence over the Trigger as the reference. Re-measures the position
 * when its layout changes.
 */
export const PopoverAnchor = React.forwardRef<unknown, PopoverAnchorProps>((props, ref) => {
  const { children, bindlayoutchange, ...nativeProps } = props;
  const { anchorRef, requestPositionUpdate } = usePopoverContext();

  const handleRef = React.useCallback(
    (node: NodesRef | null) => {
      anchorRef.current = node;
      assignNodeRef(ref, node);
    },
    [anchorRef, ref],
  );

  const handleLayoutChange = React.useCallback<LayoutHandler>(
    (...args) => {
      "background only";
      requestPositionUpdate();
      bindlayoutchange?.(...args);
    },
    [bindlayoutchange, requestPositionUpdate],
  );

  return (
    <view
      ref={handleRef as ViewProps["ref"]}
      bindlayoutchange={handleLayoutChange}
      {...nativeProps}
    >
      {children}
    </view>
  );
});

PopoverAnchor.displayName = "PopoverAnchor";

export interface PopoverTriggerProps extends ViewProps {}

/**
 * Native `<view>` that toggles the popover on tap. Announces the open state as `"expanded"` or
 * `"collapsed"` through `accessibility-value` and defaults to `accessibility-traits="button"`.
 * The user `bindtap` runs after the open state changes.
 */
export const PopoverTrigger = React.forwardRef<unknown, PopoverTriggerProps>((props, ref) => {
  const { children, bindlayoutchange, ...triggerProps } = props;
  const api = usePopoverContext();
  const { triggerRef, requestPositionUpdate } = api;
  const instance = getPopoverInstance(api);

  const { props: partProps } = popoverParts.usePart(
    "trigger",
    { instance, api: instance.api, options: instance.options(), state: instance.get() },
    triggerProps,
  );

  const handleRef = React.useCallback(
    (node: NodesRef | null) => {
      triggerRef.current = node;
      assignNodeRef(ref, node);
    },
    [triggerRef, ref],
  );

  const handleLayoutChange = React.useCallback<LayoutHandler>(
    (...args) => {
      "background only";
      requestPositionUpdate();
      bindlayoutchange?.(...args);
    },
    [bindlayoutchange, requestPositionUpdate],
  );

  return (
    <view ref={handleRef as ViewProps["ref"]} {...partProps} bindlayoutchange={handleLayoutChange}>
      {children}
    </view>
  );
});

PopoverTrigger.displayName = "PopoverTrigger";

////////////////////////////////////////////////////////////////////////////////////
// Positioner
////////////////////////////////////////////////////////////////////////////////////

export interface PopoverPositionerProps
  extends
    StyledViewProps,
    Pick<OverlayViewProps, "container" | "overlayLevel" | "overlayViewProps"> {}

/**
 * Layer that places the content at the computed position while open or during the exit transition.
 * Uses lynx-ui `OverlayView`.
 *
 * - Without `container`, a small `position: fixed` native `<view>` is the layer itself. It does not cover
 *   the whole screen, so elements underneath stay tappable.
 * - With `container`, renders into a native `<overlay>` that covers beyond the Lynx view and positions the
 *   content with `position: absolute` inside it. The layer passes taps through to the screen underneath;
 *   only the content receives taps with `event-through={false}`.
 *
 * With `closeOnInteractOutside`, receives page taps through `global-bindtap` and closes on a tap outside
 * the reference and the content. The tap is not intercepted, so the tapped element still receives it.
 */
export const PopoverPositioner = React.forwardRef<unknown, PopoverPositionerProps>((props, ref) => {
  const {
    children,
    className,
    style,
    container,
    overlayLevel,
    overlayViewProps,
    "global-bindtap": globalBindtap,
    ...nativeProps
  } = props;

  const api = usePopoverContext();
  const { layerRef, safeAreaRef, positionStore } = api;
  const popover = getPopoverInstance(api);
  const position = usePopoverPosition((snapshot) => snapshot.position);
  const layerRect = usePopoverPosition((snapshot) => snapshot.layerRect);
  const rootRect = usePopoverPosition((snapshot) => snapshot.rootRect);
  const handleGlobalTap = React.useCallback<TapHandler>(
    (event, instance) => {
      "background only";
      globalBindtap?.(event, instance);
      if (!api.closeOnInteractOutside || !api.open) return;
      // Reads the rects at tap time instead of subscribing to per-frame changes.
      const { position, referenceRect, rootRect } = positionStore.getSnapshot();
      if (!position || !referenceRect || !rootRect) return;
      // Tap coordinates are page-relative; measured rects are `relativeTo: "screen"`.
      const x = event.detail.x + rootRect.left;
      const y = event.detail.y + rootRect.top;

      const content = {
        left: position.left,
        top: position.top,
        right: position.left + position.width,
        bottom: position.top + position.height,
      };

      const tappedInside = [referenceRect, content].some(
        (rect) => x >= rect.left && x <= rect.right && y >= rect.top && y <= rect.bottom,
      );

      if (tappedInside) return;
      popover.api.setOpen(false, { reason: "interactOutside" });
    },
    [api.closeOnInteractOutside, api.open, globalBindtap, popover, positionStore],
  );

  const handleLayerRef = React.useCallback(
    (node: NodesRef | null) => {
      layerRef.current = node;
    },
    [layerRef],
  );

  if (!api.mounted) return null;

  const globalTapProps: Pick<ViewProps, "global-bindtap"> =
    api.closeOnInteractOutside && api.open
      ? { "global-bindtap": handleGlobalTap }
      : globalBindtap
        ? { "global-bindtap": globalBindtap }
        : {};

  if (!container) {
    // `position: fixed`는 Lynx view 기준이므로, Lynx view가 화면 원점에 있지 않으면 screen 좌표에서 root를 뺍니다.
    const rootLeft = rootRect?.left ?? 0;
    const rootTop = rootRect?.top ?? 0;
    return (
      <OverlayView overlayViewProps={overlayViewProps}>
        <SafeAreaProbeFallback nodesRef={safeAreaRef} position="fixed" />
        <view
          {...(ref ? { ref: ref as ViewProps["ref"] } : {})}
          className={className}
          style={{
            position: "fixed",
            left: toPixel(snapToDevicePixel((position?.left ?? 0) - rootLeft)),
            top: toPixel(snapToDevicePixel((position?.top ?? 0) - rootTop)),
            width: position ? toPixel(position.width) : undefined,
            ...style,
          }}
          {...nativeProps}
          {...globalTapProps}
        >
          {children}
        </view>
      </OverlayView>
    );
  }

  const layerLeft = layerRect?.left ?? 0;
  const layerTop = layerRect?.top ?? 0;

  return (
    <OverlaySafeAreaProvider container={container}>
      <OverlayView
        container={container}
        overlayLevel={overlayLevel}
        overlayViewProps={overlayViewProps}
        style={{ width: "100%", height: "100%" }}
      >
        <view
          ref={handleLayerRef as ViewProps["ref"]}
          style={{ width: "100%", height: "100%" }}
          {...globalTapProps}
        >
          <SafeAreaProbeFallback nodesRef={safeAreaRef} position="absolute" />
          <view
            {...(ref ? { ref: ref as ViewProps["ref"] } : {})}
            className={className}
            style={{
              position: "absolute",
              left: toPixel(snapToDevicePixel((position?.left ?? 0) - layerLeft)),
              top: toPixel(snapToDevicePixel((position?.top ?? 0) - layerTop)),
              width: position ? toPixel(position.width) : undefined,
              ...style,
            }}
            event-through={false}
            {...nativeProps}
          >
            {children}
          </view>
        </view>
      </OverlayView>
    </OverlaySafeAreaProvider>
  );
});

PopoverPositioner.displayName = "PopoverPositioner";

////////////////////////////////////////////////////////////////////////////////////
// Content
////////////////////////////////////////////////////////////////////////////////////

export interface PopoverContentProps extends StyledViewProps {}

/**
 * Content native `<view>` whose size is measured to compute the position. Place it inside the Positioner.
 *
 * 열리면 콘텐츠 크기, 기준 요소, 안전 영역을 뺀 root 경계를 비동기로 측정하고 위치가 안정될 때까지 매 frame
 * 추적합니다. 페이지 터치(`global-bindtouchstart`·`global-bindtouchend`·`global-bindtouchcancel`), 기준 요소·콘텐츠의
 * layout 변화, `requestPositionUpdate`가 추적을 다시 시작하고, 터치하는 동안은 멈추지 않습니다. 다시
 * 열리거나 `style`이 바뀌면 이전 측정 결과를 버리고 숨긴 뒤 다시 측정합니다. 따라서 `positioned` 같은 상태로
 * Content의 `style`을 바꾸지 말고, 표시 전환은 Positioner나 바깥 요소에 적용하세요. `className`은
 * 다시 측정하는 기준으로 쓰지 않습니다. 좌우 배치는 기준 요소 쪽으로 밀지 않고 가용 너비를 제한해 다시
 * 측정합니다. 상하 배치는 화면 가장자리에서 양 축으로 보정합니다.
 * 닫힌 뒤 `finishClose`가 호출되지 않으면 200ms 뒤 정리합니다.
 */
export const PopoverContent = React.forwardRef<unknown, PopoverContentProps>((props, ref) => {
  const {
    children,
    className,
    style,
    bindlayoutchange,
    "global-bindtouchstart": globalBindTouchStart,
    "global-bindtouchend": globalBindTouchEnd,
    "global-bindtouchcancel": globalBindTouchCancel,
    ...nativeProps
  } = props;
  const safeAreaInsets = React.useContext(SafeAreaContext);
  const api = usePopoverContext();

  const {
    open,
    mounted,
    openEpoch,
    isOpenRef,
    openEpochRef,
    positionRevisionRef,
    positionTrackerRef,
    positionStore,
    anchorRef,
    triggerRef,
    layerRef,
    safeAreaRef,
    arrowRef,
    placement,
    gutter,
    overflowPadding,
    arrowPadding,
    flip,
    setPosition,
    resetPosition,
    finishClose: finishPopoverClose,
  } = api;

  const measurementVersionRef = React.useRef(0);
  // Without a Provider, per-frame tracking re-measures the safe area only when the root size changes.
  const boundaryRef = React.useRef<FloatingBoundary | null>(null);
  const intrinsicWidthRef = React.useRef<number | null>(null);
  const measurementConfigRef = React.useRef(0);
  const configuredStyleRef = React.useRef(style);
  const contentNodeRef = React.useRef<NodesRef | null>(null);
  const touchingRef = React.useRef(false);
  const [intrinsicSize, setIntrinsicSize] = React.useState<{
    width: number;
    height: number;
    epoch: number;
    config: number;
  } | null>(null);

  const [widthConstraint, setWidthConstraint] = React.useState<number | null>(null);
  const closeFinishedRef = React.useRef(false);

  const finishClose = React.useCallback(() => {
    "background only";
    if (closeFinishedRef.current) return;
    closeFinishedRef.current = true;
    finishPopoverClose();
  }, [finishPopoverClose]);

  const measureIntrinsicSize = React.useCallback(async () => {
    "background only";
    const contentNode = contentNodeRef.current;
    const config = measurementConfigRef.current;
    if (!open || !contentNode) return;
    const version = ++measurementVersionRef.current;

    try {
      const rect = await getRectByRef({ current: contentNode }, true);

      if (
        version !== measurementVersionRef.current ||
        !isOpenRef.current ||
        openEpoch !== openEpochRef.current ||
        config !== measurementConfigRef.current
      ) {
        return;
      }

      if (intrinsicWidthRef.current === null) intrinsicWidthRef.current = rect.width;

      setIntrinsicSize((current) => {
        const width = intrinsicWidthRef.current ?? rect.width;

        if (
          current?.width === width &&
          current.height === rect.height &&
          current.epoch === openEpoch &&
          current.config === config
        ) {
          return current;
        }

        return { width, height: rect.height, epoch: openEpoch, config };
      });
    } catch {
      // A native ref can disappear while an async selector query is in flight.
    }
  }, [isOpenRef, open, openEpoch, openEpochRef]);

  /** 위치가 아직 움직일 수 있으면 `true`를 반환합니다. 측정할 수 없었으면 `false`입니다. */
  const measurePosition = React.useCallback(async (): Promise<boolean> => {
    "background only";
    const referenceNode = anchorRef.current ?? triggerRef.current;
    const layerNode = layerRef.current;
    const currentPositionRevision = positionRevisionRef.current;

    if (
      !open ||
      !referenceNode ||
      !intrinsicSize ||
      intrinsicSize.epoch !== openEpoch ||
      intrinsicSize.config !== measurementConfigRef.current
    ) {
      return false;
    }

    const version = ++measurementVersionRef.current;

    const isCurrent = () =>
      version === measurementVersionRef.current &&
      isOpenRef.current &&
      openEpoch === openEpochRef.current &&
      currentPositionRevision === positionRevisionRef.current;

    try {
      const [reference, root, layer, legacyBoundary] = await Promise.all([
        measureReferenceRect(referenceNode),
        measureRootRect(),
        layerNode ? getRectByRef({ current: layerNode }, true) : null,
        // TODO(next major): Remove the probe path used without a Provider.
        safeAreaInsets ? null : measureFloatingBoundary(safeAreaRef.current, boundaryRef.current),
      ]);
      if (!isCurrent()) return true;
      boundaryRef.current = legacyBoundary;

      // View mode draws with page-level `position: fixed` and no layer, so insets are relative to the root.
      const boundary =
        legacyBoundary?.boundary ?? getSafeAreaBoundary(root, layer ?? root, safeAreaInsets);

      const width = widthConstraint ?? intrinsicWidthRef.current ?? intrinsicSize.width;
      const arrow = arrowRef.current;

      const nextPosition = await computePosition({
        reference,
        boundary,
        width,
        height: intrinsicSize.height,
        placement,
        gutter,
        overflowPadding,
        flip: normalizePositioning({ flip }).flip,
        shift: {
          crossAxis: placement.startsWith("top") || placement.startsWith("bottom"),
          limit: true,
        },
        arrow: arrow ? { ...arrow, padding: arrowPadding } : undefined,
      });
      if (!isCurrent()) return true;
      if (nextPosition.availableWidth < width) {
        const constrainedWidth = nextPosition.availableWidth;

        if (widthConstraint !== constrainedWidth) {
          setWidthConstraint(constrainedWidth);
          setIntrinsicSize(null);
          resetPosition();
        }
        return true;
      }
      const previous = positionStore.getSnapshot();
      setPosition(nextPosition, reference, root, layer);
      return positionStore.getSnapshot() !== previous;
    } catch {
      // A native ref can disappear while an async selector query is in flight.
      // The current epoch stays unpositioned and therefore hidden.
      return false;
    }
  }, [
    anchorRef,
    arrowPadding,
    arrowRef,
    flip,
    gutter,
    intrinsicSize,
    isOpenRef,
    layerRef,
    open,
    openEpoch,
    openEpochRef,
    overflowPadding,
    placement,
    positionRevisionRef,
    positionStore,
    resetPosition,
    safeAreaInsets,
    safeAreaRef,
    setPosition,
    triggerRef,
    widthConstraint,
  ]);

  React.useEffect(() => {
    "background only";
    measurementVersionRef.current += 1;
    intrinsicWidthRef.current = null;
    boundaryRef.current = null;
    setWidthConstraint(null);
    setIntrinsicSize(null);
    resetPosition();
  }, [openEpoch, resetPosition]);

  React.useEffect(() => {
    "background only";
    if (areStylesEqual(configuredStyleRef.current, style)) return;
    measurementVersionRef.current += 1;
    intrinsicWidthRef.current = null;
    measurementConfigRef.current += 1;
    configuredStyleRef.current = style;
    setWidthConstraint(null);
    setIntrinsicSize(null);
    resetPosition();
  }, [resetPosition, style]);
  const hasIntrinsicSize =
    intrinsicSize?.epoch === openEpoch && intrinsicSize.config === measurementConfigRef.current;
  React.useEffect(() => {
    "background only";
    if (!open || hasIntrinsicSize) return;
    // A later measurement or a tracking restart can discard this one, and a reopen during the exit
    // transition sends no new `layoutchange`, so retry every frame until a size lands.
    let disposed = false;
    let frame: number | undefined;
    const measure = () => {
      "background only";
      void measureIntrinsicSize().finally(() => {
        if (!disposed) frame = requestAnimationFrame(measure);
      });
    };
    frame = requestAnimationFrame(measure);
    return () => {
      disposed = true;
      if (frame !== undefined) cancelAnimationFrame(frame);
    };
  }, [open, hasIntrinsicSize, measureIntrinsicSize]);
  React.useEffect(() => {
    "background only";
    if (!open) return;
    let disposed = false;
    let frame: number | undefined;
    let measuring = false;
    let settledCount = 0;
    const trackPosition = () => {
      "background only";
      frame = undefined;
      measuring = true;
      void measurePosition().then((moving) => {
        measuring = false;
        settledCount = moving ? 0 : settledCount + 1;
        if (disposed || !isOpenRef.current) return;
        if (touchingRef.current || settledCount < SETTLED_MEASUREMENTS) {
          frame = requestAnimationFrame(trackPosition);
        }
      });
    };
    const resumeTracking = () => {
      "background only";
      settledCount = 0;
      if (!disposed && !measuring && frame === undefined) {
        frame = requestAnimationFrame(trackPosition);
      }
    };
    positionTrackerRef.current = resumeTracking;
    trackPosition();

    return () => {
      disposed = true;
      measurementVersionRef.current += 1;
      if (positionTrackerRef.current === resumeTracking) positionTrackerRef.current = null;
      if (frame !== undefined) cancelAnimationFrame(frame);
    };
  }, [isOpenRef, open, openEpoch, measurePosition, positionTrackerRef]);
  React.useEffect(() => {
    "background only";

    if (open) {
      closeFinishedRef.current = false;
      return;
    }

    if (!mounted) return;

    const timer = setTimeout(() => {
      "background only";
      finishClose();
    }, EXIT_FALLBACK_MS);

    return () => clearTimeout(timer);
  }, [mounted, open, finishClose]);

  const handleRef = React.useCallback(
    (node: NodesRef | null) => {
      // ReactLynx may reapply the ref to the same element, so invalidate only on attach or detach.
      if ((node === null) !== (contentNodeRef.current === null)) {
        measurementVersionRef.current += 1;
      }

      contentNodeRef.current = node;
      assignNodeRef(ref, node);
    },
    [ref],
  );
  // 조상 스크롤은 기준 요소의 layoutchange를 보내지 않으므로, 페이지 터치로 추적을 다시 시작합니다.
  const handleGlobalTouchStart = React.useCallback<GlobalTouchHandler>(
    (...args) => {
      "background only";
      touchingRef.current = true;
      positionTrackerRef.current?.();
      globalBindTouchStart?.(...args);
    },
    [globalBindTouchStart, positionTrackerRef],
  );
  // 터치가 끝난 뒤의 관성 스크롤은 위치가 안정될 때까지 추적합니다.
  const handleGlobalTouchEnd = React.useCallback<GlobalTouchHandler>(
    (...args) => {
      "background only";
      touchingRef.current = false;
      positionTrackerRef.current?.();
      globalBindTouchEnd?.(...args);
    },
    [globalBindTouchEnd, positionTrackerRef],
  );
  const handleGlobalTouchCancel = React.useCallback<GlobalTouchHandler>(
    (...args) => {
      "background only";
      touchingRef.current = false;
      positionTrackerRef.current?.();
      globalBindTouchCancel?.(...args);
    },
    [globalBindTouchCancel, positionTrackerRef],
  );
  const handleLayoutChange = React.useCallback<LayoutHandler>(
    (event) => {
      "background only";
      const nextSize = getLayoutSize(event);

      if (nextSize && open) {
        measurementVersionRef.current += 1;
        if (intrinsicWidthRef.current === null) intrinsicWidthRef.current = nextSize.width;

        setIntrinsicSize((current) => {
          const width = intrinsicWidthRef.current ?? nextSize.width;

          if (
            current?.width === width &&
            current.height === nextSize.height &&
            current.epoch === openEpoch &&
            current.config === measurementConfigRef.current
          ) {
            return current;
          }

          return {
            width,
            height: nextSize.height,
            epoch: openEpoch,
            config: measurementConfigRef.current,
          };
        });
      }
      positionTrackerRef.current?.();
      bindlayoutchange?.(event);
    },
    [bindlayoutchange, open, openEpoch, positionTrackerRef],
  );

  return (
    <view
      ref={handleRef as ViewProps["ref"]}
      className={className}
      style={{
        ...(widthConstraint != null ? { width: toPixel(widthConstraint) } : {}),
        ...style,
      }}
      bindlayoutchange={handleLayoutChange}
      global-bindtouchstart={handleGlobalTouchStart}
      global-bindtouchend={handleGlobalTouchEnd}
      global-bindtouchcancel={handleGlobalTouchCancel}
      {...nativeProps}
    >
      {children}
    </view>
  );
});

PopoverContent.displayName = "PopoverContent";

////////////////////////////////////////////////////////////////////////////////////
// Arrow
////////////////////////////////////////////////////////////////////////////////////

export interface PopoverArrowProps extends StyledViewProps {
  /** Side length (px) of the rotated square arrow container. Used for position computation. */
  size: number;
  /** How far (px) the arrow tip sticks out of the content edge. Added to `gutter`. */
  tipHeight: number;
}

/**
 * Arrow native `<view>` inside Content that points at the reference. Attached with `position: absolute`
 * to the edge opposite the computed side. Apply the side-dependent rotation yourself with
 * `usePopoverContext().side`. While rendered, `size` and `tipHeight` feed into position computation.
 */
export const PopoverArrow = React.forwardRef<unknown, PopoverArrowProps>((props, ref) => {
  const { children, style, size, tipHeight, ...nativeProps } = props;
  const { side, arrowRef, requestPositionUpdate } = usePopoverParts();
  // Subscribes only to the arrow offset, so moving the layer with the reference does not re-render.
  const arrowLeft = usePopoverPosition((snapshot) => snapshot.position?.arrow?.left);
  const arrowTop = usePopoverPosition((snapshot) => snapshot.position?.arrow?.top);

  React.useEffect(() => {
    "background only";
    arrowRef.current = { size, tipHeight };
    requestPositionUpdate();

    return () => {
      arrowRef.current = null;
      requestPositionUpdate();
    };
  }, [arrowRef, requestPositionUpdate, size, tipHeight]);

  const crossLeft = toPixel(arrowLeft ?? 0);
  const crossTop = toPixel(arrowTop ?? 0);

  // Always set all four offsets so none from the previous side remain after the side changes.
  const geometryStyle =
    side === "top"
      ? { left: crossLeft, top: "100%", right: "auto", bottom: "auto" }
      : side === "bottom"
        ? { left: crossLeft, top: "auto", right: "auto", bottom: "100%" }
        : side === "right"
          ? { left: "auto", top: crossTop, right: "100%", bottom: "auto" }
          : { left: "100%", top: crossTop, right: "auto", bottom: "auto" };

  return (
    <view
      {...(ref ? { ref: ref as ViewProps["ref"] } : {})}
      {...nativeProps}
      style={{ position: "absolute", ...geometryStyle, ...style }}
    >
      {children}
    </view>
  );
});

PopoverArrow.displayName = "PopoverArrow";

////////////////////////////////////////////////////////////////////////////////////
// CloseButton
////////////////////////////////////////////////////////////////////////////////////

export interface PopoverCloseButtonProps
  extends UsePopoverCloseButtonProps, Omit<ViewProps, keyof UsePopoverCloseButtonProps> {}

/**
 * Native `<view>` that closes the popover on tap. The user `bindtap` runs first.
 * Provide `accessibility-label`.
 */
export const PopoverCloseButton = React.forwardRef<unknown, PopoverCloseButtonProps>(
  (props, ref) => {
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

    const { closeButtonProps } = usePopoverCloseButton({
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
        {...(ref ? { ref: ref as ViewProps["ref"] } : {})}
        {...closeButtonProps}
        {...nativeProps}
        bindtouchstart={withPressTouch(bindtouchstart, closeButtonProps.bindtouchstart)}
        bindtouchend={withPressTouch(bindtouchend, closeButtonProps.bindtouchend)}
        bindtouchcancel={withPressTouch(bindtouchcancel, closeButtonProps.bindtouchcancel)}
      >
        {children}
      </view>
    );
  },
);

PopoverCloseButton.displayName = "PopoverCloseButton";
