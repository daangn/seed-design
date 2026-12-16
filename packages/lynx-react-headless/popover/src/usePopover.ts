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
import { normalizePositioning } from "@seed-design/headless-core";
import { popoverParts } from "./popoverParts.js";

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

  /**
   * 공간이 부족할 때 다른 방향으로 뒤집을지 정합니다. 배열을 넘기면 그 순서대로 대체 배치를 시도합니다.
   * 객체 형태(`{ fallbackStrategy, fallbackPlacements }`)는 deprecated이며 다음 major에서 제거합니다.
   * @default true
   */
  flip?: boolean | Placement[] | PopoverFlipOptions;

  /**
   * 공간이 부족할 때 배치한 변을 따라 콘텐츠를 밀어 화면 안에 둘지 정합니다. 기준 요소에서 완전히
   * 떨어지지 않을 만큼만 밀고, 기준 요소를 가리는 방향으로는 밀지 않습니다.
   * @default true
   */
  slide?: boolean;

  /**
   * `true`이면 기준 요소와 콘텐츠 밖을 탭했을 때 닫습니다. 탭을 가로채지 않으므로 그 탭은 아래 요소에도
   * 그대로 전달됩니다. 페이지의 탭을 `global-bindtap`으로 받아 탭 좌표로 판정합니다.
   * @default true
   */
  closeOnInteractOutside?: boolean;
}

/**
 * @deprecated `flip`에 `Placement[]`를 넘기세요. 다음 major에서 제거합니다.
 */
export interface PopoverFlipOptions {
  /** 어느 방향에도 다 들어가지 않을 때 고르는 방법입니다. @default "bestFit" */
  fallbackStrategy?: "bestFit" | "initialPlacement";
  /** 뒤집을 때 시도할 배치입니다. 생략하면 반대 방향입니다. */
  fallbackPlacements?: Placement[];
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
  placement: Placement;
  gutter: number;
  overflowPadding: number;
  arrowPadding: number;
  flip: NonNullable<UsePopoverProps["flip"]>;
  slide: boolean;
  setOpen: (open: boolean) => void;
  /**
   * 닫힘 전환이 끝났을 때 호출해 Positioner를 unmount합니다. 호출하지 않으면 `PopoverContent`가
   * 닫힌 뒤 200ms에 호출합니다.
   */
  finishClose: () => void;
  /**
   * 기준 요소의 크기·위치가 바뀌었을 때 다시 측정하도록 요청합니다. 진행 중인 측정을 버리고 다음 frame부터 위치가
   * 안정될 때까지 다시 잽니다. 스크롤·터치 없이 기준 요소를 옮기는 애니메이션이나 프로그램 스크롤 뒤에 호출하세요.
   * 다시 렌더링하지 않습니다.
   */
  requestPositionUpdate: () => void;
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
 * Popover의 열림 상태, 닫힘 전환 동안의 mount, 열림마다 바뀌는 측정 epoch와 위치 결과를 관리하는
 * headless 훅입니다. native 측정은 `PopoverContent`가 하고, 결과를 `setPosition`으로 저장합니다.
 */
export function usePopover(props: UsePopoverProps = {}): UsePopoverReturn {
  const {
    open: openProp,
    defaultOpen,
    onOpenChange,
    flip = true,
    slide = true,
    closeOnInteractOutside = true,
  } = props;

  const { placement, gutter, overflowPadding, arrowPadding } = normalizePositioning(props);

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

  // Changing state would make every context subscriber commit, even with identical measurements, so
  // only discard the in-flight measurement and wake PopoverContent's position tracking.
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
      slide,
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
      slide,
      setOpen,
      finishClose,
      requestPositionUpdate,
      openEpoch,
      setPosition,
      resetPosition,
    ],
  );
}
