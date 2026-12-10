import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type MutableRefObject,
} from "@lynx-js/react";
import type { NodesRef } from "@lynx-js/types";
import type {
  Placement,
  Position,
  Rect,
  SafeAreaProbeNodes,
  Side,
} from "@seed-design/lynx-react-floating";
import { popoverParts } from "./popoverParts.js";

export interface UsePopoverProps {
  open?: boolean;

  defaultOpen?: boolean;

  /** Called when a user action changes the open state, including while controlled. */
  onOpenChange?: (open: boolean) => void;

  /** @default "bottom" */
  placement?: Placement;

  /** Gap (px) between the reference and the content. The arrow tip height is added to it. @default 0 */
  gutter?: number;

  /** Minimum gap (px) kept from the screen edges. @default 8 */
  overflowPadding?: number;

  /** Minimum gap (px) between the arrow and the content corners. @default 4 */
  arrowPadding?: number;

  /** Whether to flip to the opposite side when space runs out. @default true */
  flip?:
    | boolean
    | {
        fallbackStrategy?: "bestFit" | "initialPlacement";
        fallbackPlacements?: Placement[];
      };

  /**
   * When `true`, closes on a tap outside the reference and the content. The tap is not intercepted, so
   * the element underneath still receives it. Page taps are received with `global-bindtap` and judged by
   * their coordinates.
   * @default true
   */
  closeOnInteractOutside?: boolean;
}

/** Arrow size that `PopoverArrow` registers for position computation. */
export interface PopoverArrowGeometry {
  /** Side length (px) of the rotated square arrow container. */
  size: number;
  /** How far (px) the arrow tip sticks out of the content edge. Added to `gutter`. */
  tipHeight: number;
}

/** Last computed position and measured rects. All `null` before the first computation. */
export interface PopoverPositionSnapshot {
  /** In `boundingClientRect` `relativeTo: "screen"` coordinates, as are the rects below. */
  position: Position | null;
  referenceRect: Rect | null;
  /** Rect of the Lynx root used as the measurement boundary. Converts page-relative tap coordinates. */
  rootRect: Rect | null;
  /** Rect of the overlay-mode layer. `null` in view mode. */
  layerRect: Rect | null;
}

/**
 * Keeps the position, which can change every frame while open, outside React state. A change does not
 * re-render the component calling `usePopover`; only elements subscribed with `usePopoverPosition` do.
 */
export interface PopoverPositionStore {
  getSnapshot: () => PopoverPositionSnapshot;
  subscribe: (listener: () => void) => () => void;
}

export interface UsePopoverReturn {
  open: boolean;
  /** `true` while the Positioner is rendered, including until the exit transition ends. */
  mounted: boolean;
  /** `true` once the position is computed for the current open. Hide the content until then. */
  positioned: boolean;
  /** Side of the computed placement; the side of `placement` before computation. */
  side: Side;
  /** Computed position and measured rects. Subscribe with `usePopoverPosition` to render them. */
  positionStore: PopoverPositionStore;
  closeOnInteractOutside: boolean;
  placement: Placement;
  gutter: number;
  overflowPadding: number;
  arrowPadding: number;
  flip: NonNullable<UsePopoverProps["flip"]>;
  setOpen: (open: boolean) => void;
  /**
   * Call when the exit transition ends to unmount the Positioner. Otherwise `PopoverContent` calls it
   * 200ms after closing.
   */
  finishClose: () => void;
  /**
   * 기준 요소의 크기·위치가 바뀌었을 때 다시 측정하도록 요청합니다. 진행 중인 측정을 버리고 다음 frame부터 위치가
   * 안정될 때까지 다시 잽니다. 스크롤·터치 없이 기준 요소를 옮기는 애니메이션이나 프로그램 스크롤 뒤에 호출하세요.
   * 다시 렌더링하지 않습니다.
   */
  requestPositionUpdate: () => void;
  /** Increments on each open. Used to discard measurements that finish late. */
  openEpoch: number;
  /**
   * @deprecated Always `0` because `requestPositionUpdate` does not re-render. Read the request count
   * from `positionRevisionRef`.
   */
  positionRevision: number;
  anchorRef: MutableRefObject<NodesRef | null>;
  triggerRef: MutableRefObject<NodesRef | null>;
  layerRef: MutableRefObject<NodesRef | null>;
  /**
   * `SafeAreaProbe` nodes that bound position computation. Used only without `SafeAreaProvider` (or
   * `SeedProvider`).
   *
   * @deprecated Removed in the next major version; the boundary comes from the Provider insets.
   */
  safeAreaRef: MutableRefObject<SafeAreaProbeNodes>;
  arrowRef: MutableRefObject<PopoverArrowGeometry | null>;
  isOpenRef: MutableRefObject<boolean>;
  openEpochRef: MutableRefObject<number>;
  positionRevisionRef: MutableRefObject<number>;
  /** `PopoverContent`가 열린 동안 등록하는 함수입니다. 멈춘 위치 추적을 다시 시작합니다. */
  positionTrackerRef: MutableRefObject<(() => void) | null>;
  setPosition: (
    position: Position,
    referenceRect: Rect,
    rootRect: Rect,
    layerRect: Rect | null,
  ) => void;
  resetPosition: () => void;
}

function isSameRect(left: Rect | null, right: Rect | null) {
  return (
    left !== null &&
    right !== null &&
    left.left === right.left &&
    left.top === right.top &&
    left.right === right.right &&
    left.bottom === right.bottom &&
    left.width === right.width &&
    left.height === right.height
  );
}

function isSamePosition(left: Position | null, right: Position) {
  return (
    left !== null &&
    left.left === right.left &&
    left.top === right.top &&
    left.width === right.width &&
    left.height === right.height &&
    left.placement === right.placement &&
    left.transformOrigin === right.transformOrigin &&
    left.availableWidth === right.availableWidth &&
    left.availableHeight === right.availableHeight &&
    left.arrow?.left === right.arrow?.left &&
    left.arrow?.top === right.arrow?.top &&
    left.arrow?.centerOffset === right.arrow?.centerOffset
  );
}

const EMPTY_POSITION: PopoverPositionSnapshot = {
  position: null,
  referenceRect: null,
  rootRect: null,
  layerRect: null,
};

function createPositionStore() {
  let snapshot = EMPTY_POSITION;
  const listeners = new Set<() => void>();

  const store: PopoverPositionStore = {
    getSnapshot: () => snapshot,
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };

  function set(next: PopoverPositionSnapshot) {
    if (next === snapshot) return;
    snapshot = next;
    for (const listener of listeners) listener();
  }

  return { store, set };
}

/**
 * @platform Lynx
 *
 * Headless hook managing the popover's open state, its mount during the exit transition, the per-open
 * measurement epoch, and the position result. `PopoverContent` measures natively and stores the result
 * with `setPosition`.
 */
export function usePopover(props: UsePopoverProps = {}): UsePopoverReturn {
  const {
    open: openProp,
    defaultOpen,
    onOpenChange,
    placement = "bottom",
    gutter = 0,
    overflowPadding = 8,
    arrowPadding = 4,
    flip = true,
    closeOnInteractOutside = true,
  } = props;

  const { instance, api, state } = popoverParts.useRoot({
    open: openProp,
    defaultOpen,
    // The public callback receives only the open state.
    onOpenChange: onOpenChange && ((nextOpen) => onOpenChange(nextOpen)),
    closeOnInteractOutside,
  });

  const { open, openEpoch } = state;
  const [positionedEpoch, setPositionedEpoch] = useState<number | null>(null);
  const [measuredPlacement, setMeasuredPlacement] = useState<Placement | null>(null);
  const [{ store: positionStore, set: setPositionSnapshot }] = useState(createPositionStore);
  const positionRevisionRef = useRef(0);
  const isOpenRef = useRef(open);
  const openEpochRef = useRef(openEpoch);
  const anchorRef = useRef<NodesRef | null>(null);
  const triggerRef = useRef<NodesRef | null>(null);
  const layerRef = useRef<NodesRef | null>(null);
  const safeAreaRef = useRef<SafeAreaProbeNodes>({ start: null, end: null });
  const arrowRef = useRef<PopoverArrowGeometry | null>(null);
  const positionTrackerRef = useRef<(() => void) | null>(null);

  useState(() => popoverParts.attachInstance(isOpenRef, instance));
  isOpenRef.current = open;
  openEpochRef.current = openEpoch;
  const positioned = positionedEpoch === openEpoch;

  useEffect(() => {
    "background only";
    // Closing before the first position skips the exit transition.
    if (!open && !positioned) api.unmount();
  }, [api, open, positioned]);

  const setOpen = useCallback(
    (nextOpen: boolean) => {
      "background only";
      api.setOpen(nextOpen);
    },
    [api],
  );

  const resetPosition = useCallback(() => {
    setPositionSnapshot(EMPTY_POSITION);
    setMeasuredPlacement(null);
    setPositionedEpoch(null);
  }, [setPositionSnapshot]);

  // Resets in the same notification as the unmount so both land in one commit, whichever of
  // `finishClose`, the exit fallback, or an early close unmounts.
  useEffect(() => {
    "background only";

    return instance.subscribe(() => {
      if (!instance.get().mounted) resetPosition();
    });
  }, [instance, resetPosition]);

  const finishClose = useCallback(() => {
    "background only";
    if (instance.get().open) return;
    api.settle(openEpochRef.current);
  }, [api, instance]);

  const setPosition = useCallback(
    (
      nextPosition: Position,
      nextReferenceRect: Rect,
      nextRootRect: Rect,
      nextLayerRect: Rect | null,
    ) => {
      const previous = positionStore.getSnapshot();

      const next: PopoverPositionSnapshot = {
        position: isSamePosition(previous.position, nextPosition)
          ? previous.position
          : nextPosition,
        referenceRect: isSameRect(previous.referenceRect, nextReferenceRect)
          ? previous.referenceRect
          : nextReferenceRect,
        rootRect: isSameRect(previous.rootRect, nextRootRect) ? previous.rootRect : nextRootRect,
        layerRect:
          previous.layerRect === nextLayerRect || isSameRect(previous.layerRect, nextLayerRect)
            ? previous.layerRect
            : nextLayerRect,
      };

      const changed = (Object.keys(next) as (keyof PopoverPositionSnapshot)[]).some(
        (key) => next[key] !== previous[key],
      );

      if (changed) setPositionSnapshot(next);
      setMeasuredPlacement(nextPosition.placement);
      setPositionedEpoch(openEpochRef.current);
    },
    [positionStore, setPositionSnapshot],
  );
  // state를 바꾸면 측정값이 같아도 context를 구독한 부품마다 빈 commit이 생기므로, 진행 중인 측정을 버리고
  // PopoverContent의 위치 추적만 깨운다.
  const requestPositionUpdate = useCallback(() => {
    positionRevisionRef.current += 1;
    positionTrackerRef.current?.();
  }, []);

  const side = (measuredPlacement ?? placement).split("-")[0] as Side;

  return useMemo(
    () => ({
      open,
      mounted: state.mounted,
      positioned,
      side,
      positionStore,
      closeOnInteractOutside,
      placement,
      gutter,
      overflowPadding,
      arrowPadding,
      flip,
      setOpen,
      finishClose,
      requestPositionUpdate,
      openEpoch,
      positionRevision: 0,
      anchorRef,
      triggerRef,
      layerRef,
      safeAreaRef,
      arrowRef,
      isOpenRef,
      openEpochRef,
      positionRevisionRef,
      positionTrackerRef,
      setPosition,
      resetPosition,
    }),
    [
      open,
      state.mounted,
      positioned,
      side,
      positionStore,
      closeOnInteractOutside,
      placement,
      gutter,
      overflowPadding,
      arrowPadding,
      flip,
      setOpen,
      finishClose,
      requestPositionUpdate,
      openEpoch,
      setPosition,
      resetPosition,
    ],
  );
}
