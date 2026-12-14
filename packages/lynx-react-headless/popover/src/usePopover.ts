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
import { useControllableState } from "@seed-design/lynx-react-use-controllable-state";

export interface UsePopoverProps {
  open?: boolean;

  defaultOpen?: boolean;

  /** 사용자 동작으로 열림 상태를 바꿀 때 호출합니다. controlled 상태에서도 호출합니다. */
  onOpenChange?: (open: boolean) => void;

  /** @default "bottom" */
  placement?: Placement;

  /** 기준 요소와 콘텐츠 사이 간격(px)입니다. 화살표 돌출 길이는 여기에 더합니다. @default 0 */
  gutter?: number;

  /** 화면 가장자리와 유지할 최소 간격(px)입니다. @default 8 */
  overflowPadding?: number;

  /** 화살표와 콘텐츠 모서리 사이의 최소 간격(px)입니다. @default 4 */
  arrowPadding?: number;

  /** 공간이 부족할 때 반대 방향으로 뒤집을지 정합니다. @default true */
  flip?:
    | boolean
    | {
        fallbackStrategy?: "bestFit" | "initialPlacement";
        fallbackPlacements?: Placement[];
      };

  /**
   * `true`이면 기준 요소와 콘텐츠 밖을 탭했을 때 닫습니다. 탭을 가로채지 않으므로 그 탭은 아래 요소에도
   * 그대로 전달됩니다. 페이지의 탭을 `global-bindtap`으로 받아 탭 좌표로 판정합니다.
   * @default true
   */
  closeOnInteractOutside?: boolean;

  /**
   * 열린 동안 위치를 다시 재는 방식입니다.
   *
   * - `"auto"`: 위치가 바뀔 수 있을 때만 잽니다. 열릴 때, 기준 요소·콘텐츠의 layout이나 Lynx view 크기가 바뀔 때,
   *   페이지를 터치하거나 휠을 굴릴 때, `requestPositionUpdate()`를 호출할 때 다시 재고, 위치가 더 바뀌지 않으면
   *   멈춥니다.
   * - `"always"`: 매 frame 잽니다. 자동으로 넘어가는 캐러셀이나 애니메이션처럼 사용자 입력 없이 움직이는 기준
   *   요소를 따라가야 할 때만 쓰세요. 화면이 멈춰 있어도 native 측정을 계속합니다.
   *
   * @default "auto"
   */
  positionTracking?: "auto" | "always";
}

/** `PopoverArrow`가 위치 계산에 등록하는 화살표 크기입니다. */
export interface PopoverArrowGeometry {
  /** 회전하는 정사각형 화살표 컨테이너의 한 변(px)입니다. */
  size: number;
  /** 콘텐츠 가장자리에서 화살표 끝이 튀어나온 길이(px)입니다. `gutter`에 더합니다. */
  tipHeight: number;
}

/** 마지막으로 계산한 위치와 측정 rect입니다. 위치 계산 전에는 모두 `null`입니다. */
export interface PopoverPositionSnapshot {
  /** `boundingClientRect`의 `relativeTo: "screen"` 좌표입니다. 아래 rect도 같은 좌표계입니다. */
  position: Position | null;
  referenceRect: Rect | null;
  /** 측정 경계로 쓴 Lynx root의 rect입니다. 탭 좌표(page 기준)를 같은 좌표계로 바꾸는 데 씁니다. */
  rootRect: Rect | null;
  /** overlay 모드 레이어의 rect입니다. view 모드에서는 `null`입니다. */
  layerRect: Rect | null;
}

/**
 * 열린 동안 매 frame 바뀔 수 있는 위치를 React 상태 밖에 둡니다. 값이 바뀌어도 `usePopover`를 쓴
 * 컴포넌트는 다시 렌더링되지 않고, `usePopoverPosition`으로 구독한 요소만 다시 렌더링됩니다.
 */
export interface PopoverPositionStore {
  getSnapshot: () => PopoverPositionSnapshot;
  subscribe: (listener: () => void) => () => void;
}

export interface UsePopoverReturn {
  open: boolean;
  /** Positioner를 렌더링하는 동안 `true`입니다. 닫힘 전환이 끝날 때까지 유지합니다. */
  mounted: boolean;
  /** 현재 열림에서 위치 계산을 마쳤으면 `true`입니다. 그 전에는 콘텐츠를 숨기세요. */
  positioned: boolean;
  /** 계산된 배치의 방향입니다. 계산 전에는 `placement`의 방향입니다. */
  side: Side;
  /** 계산한 위치와 측정 rect입니다. 렌더링에는 `usePopoverPosition`으로 구독해 읽습니다. */
  positionStore: PopoverPositionStore;
  closeOnInteractOutside: boolean;
  positionTracking: NonNullable<UsePopoverProps["positionTracking"]>;
  placement: Placement;
  gutter: number;
  overflowPadding: number;
  arrowPadding: number;
  flip: NonNullable<UsePopoverProps["flip"]>;
  setOpen: (open: boolean) => void;
  /**
   * 닫힘 전환이 끝났을 때 호출해 Positioner를 unmount합니다. 호출하지 않으면 `PopoverContent`가
   * 닫힌 뒤 200ms에 호출합니다.
   */
  finishClose: () => void;
  /**
   * 기준 요소의 크기·위치가 바뀌었을 때 다시 측정하도록 요청합니다. 진행 중인 측정을 버리고, 멈춰 있던 측정도 다음
   * frame부터 다시 잽니다. 다시 렌더링하지 않습니다. `scrollTo`처럼 사용자 입력 없이 기준 요소를 움직였다면
   * 직접 호출하세요.
   */
  requestPositionUpdate: () => void;
  /**
   * `requestPositionUpdate`가 호출될 때마다 `listener`를 부릅니다. 반환한 함수로 구독을 끝냅니다.
   * `PopoverContent`가 멈춘 측정을 다시 시작하는 데 씁니다.
   */
  subscribePositionUpdate: (listener: () => void) => () => void;
  /** 열릴 때마다 1씩 늘어납니다. 늦게 끝난 측정을 버리는 데 씁니다. */
  openEpoch: number;
  /**
   * @deprecated `requestPositionUpdate`가 다시 렌더링하지 않으므로 항상 `0`입니다. 측정 요청 횟수는
   * `positionRevisionRef`로 읽습니다.
   */
  positionRevision: number;
  anchorRef: MutableRefObject<NodesRef | null>;
  triggerRef: MutableRefObject<NodesRef | null>;
  layerRef: MutableRefObject<NodesRef | null>;
  /**
   * 위치 계산 경계를 정하는 `SafeAreaProbe` node입니다. `SafeAreaProvider`(또는 `SeedProvider`)가 없을 때만
   * 씁니다.
   *
   * @deprecated Provider의 inset으로 경계를 계산하므로 다음 메이저 버전에서 제거합니다.
   */
  safeAreaRef: MutableRefObject<SafeAreaProbeNodes>;
  arrowRef: MutableRefObject<PopoverArrowGeometry | null>;
  isOpenRef: MutableRefObject<boolean>;
  openEpochRef: MutableRefObject<number>;
  positionRevisionRef: MutableRefObject<number>;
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
 * Popover의 열림 상태, 닫힘 전환 동안의 mount, 열림마다 바뀌는 측정 epoch와 위치 결과를 관리하는
 * headless 훅입니다. native 측정은 `PopoverContent`가 하고, 결과를 `setPosition`으로 저장합니다.
 */
export function usePopover(props: UsePopoverProps = {}): UsePopoverReturn {
  const {
    open: openProp,
    defaultOpen = false,
    onOpenChange,
    placement = "bottom",
    gutter = 0,
    overflowPadding = 8,
    arrowPadding = 4,
    flip = true,
    closeOnInteractOutside = true,
    positionTracking = "auto",
  } = props;
  const [open, setOpenState] = useControllableState({
    value: openProp,
    defaultValue: defaultOpen,
  });
  const [mounted, setMounted] = useState(open);
  const [positionedEpoch, setPositionedEpoch] = useState<number | null>(null);
  const [measuredPlacement, setMeasuredPlacement] = useState<Placement | null>(null);
  const [{ store: positionStore, set: setPositionSnapshot }] = useState(createPositionStore);
  const [positionUpdateListeners] = useState(() => new Set<() => void>());
  const positionRevisionRef = useRef(0);
  const isOpenRef = useRef(open);
  const openEpochRef = useRef(0);
  const anchorRef = useRef<NodesRef | null>(null);
  const triggerRef = useRef<NodesRef | null>(null);
  const layerRef = useRef<NodesRef | null>(null);
  const safeAreaRef = useRef<SafeAreaProbeNodes>({ start: null, end: null });
  const arrowRef = useRef<PopoverArrowGeometry | null>(null);

  if (open && !isOpenRef.current) openEpochRef.current += 1;
  isOpenRef.current = open;
  const openEpoch = openEpochRef.current;
  const positioned = positionedEpoch === openEpoch;

  useEffect(() => {
    "background only";
    if (open) {
      setMounted(true);
      return;
    }
    if (!positioned) setMounted(false);
  }, [open, positioned]);

  const isControlled = openProp !== undefined;
  const onOpenChangeRef = useRef(onOpenChange);
  onOpenChangeRef.current = onOpenChange;
  const setOpen = useCallback(
    (nextOpen: boolean) => {
      "background only";
      if (nextOpen === isOpenRef.current) return;
      // 열림과 mount를 같은 렌더에 반영한다. effect에서 mount하면 Root와 구독 부품이 한 번 더 렌더된다.
      // controlled이면 부모가 열지 않을 수 있으므로 `open`을 따라 effect가 mount한다.
      if (nextOpen && !isControlled) setMounted(true);
      setOpenState(nextOpen);
      onOpenChangeRef.current?.(nextOpen);
    },
    [isControlled, setOpenState],
  );
  const resetPosition = useCallback(() => {
    setPositionSnapshot(EMPTY_POSITION);
    setMeasuredPlacement(null);
    setPositionedEpoch(null);
  }, [setPositionSnapshot]);
  const finishClose = useCallback(() => {
    "background only";
    if (isOpenRef.current) return;
    setMounted(false);
    resetPosition();
  }, [resetPosition]);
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
  // Notifies listeners instead of setting state: a state change commits once per context consumer
  // even when the measured position stays the same.
  const requestPositionUpdate = useCallback(() => {
    positionRevisionRef.current += 1;
    for (const listener of positionUpdateListeners) listener();
  }, [positionUpdateListeners]);
  const subscribePositionUpdate = useCallback(
    (listener: () => void) => {
      positionUpdateListeners.add(listener);
      return () => {
        positionUpdateListeners.delete(listener);
      };
    },
    [positionUpdateListeners],
  );
  const side = (measuredPlacement ?? placement).split("-")[0] as Side;
  // controlled `open`이 바뀐 렌더에서도 바로 mount한다. 상태는 effect가 뒤따라 맞춘다.
  const isMounted = mounted || open;

  return useMemo(
    () => ({
      open,
      mounted: isMounted,
      positioned,
      side,
      positionStore,
      closeOnInteractOutside,
      positionTracking,
      placement,
      gutter,
      overflowPadding,
      arrowPadding,
      flip,
      setOpen,
      finishClose,
      requestPositionUpdate,
      subscribePositionUpdate,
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
      setPosition,
      resetPosition,
    }),
    [
      open,
      isMounted,
      positioned,
      side,
      positionStore,
      closeOnInteractOutside,
      positionTracking,
      placement,
      gutter,
      overflowPadding,
      arrowPadding,
      flip,
      setOpen,
      finishClose,
      requestPositionUpdate,
      subscribePositionUpdate,
      openEpoch,
      setPosition,
      resetPosition,
    ],
  );
}
