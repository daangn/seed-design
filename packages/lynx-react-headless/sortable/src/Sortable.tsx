import * as React from "@lynx-js/react";
import { runOnBackground, runOnMainThread, useCallback, useMainThreadRef } from "@lynx-js/react";
import type { IntrinsicElements } from "@lynx-js/types";
import { createSortSession, stepSort } from "@seed-design/headless-core" with { runtime: "shared" };
import type { SortInput, SortRect, SortSession } from "@seed-design/headless-core";

type ViewProps = IntrinsicElements["view"];
type TouchDragEvent = Parameters<NonNullable<ViewProps["main-thread:bindtouchmove"]>>[0];
type MouseDragEvent = Parameters<NonNullable<ViewProps["main-thread:bindmousemove"]>>[0];
type DragPointEvent = TouchDragEvent | MouseDragEvent;
type ScrollViewProps = IntrinsicElements["scroll-view"];
type ScrollEvent = Pick<Parameters<NonNullable<ScrollViewProps["bindscroll"]>>[0], "detail">;
type AccessibilityActionEvent = Parameters<NonNullable<ViewProps["bindaccessibilityaction"]>>[0];

function composeMainThreadHandlers<Args extends unknown[]>(
  userHandler: ((...args: Args) => void) | null | undefined,
  internalHandler: (...args: Args) => void,
) {
  if (!userHandler) return internalHandler;

  return (...args: Args) => {
    "main thread";
    userHandler(...args);
    internalHandler(...args);
  };
}

type DragLayout = { itemId: string; generation: number; rect: SortRect; offsetX: number };
type RectMeasurement = Partial<SortRect>;

type ScrollByResult = {
  consumedX?: number;
  unconsumedX?: number;
  detail?: { consumedX?: number; unconsumedX?: number };
};

type ScrollInfo = { scrollX?: number; scrollY?: number; scrollRange?: number };

type DragState = {
  activeId: string;
  lastMoveTimestamp: number;
  generation: number;
  pendingMeasurements: number;
};

export interface SortableRootRenderProps {
  /**
   * `scrollableBoundaryId` 요소의 `main-thread:bindscroll`에 연결합니다.
   * drag 중 scroll 변화를 위치 보정에 반영합니다.
   */
  onScroll: (event: ScrollEvent) => void;
  /**
   * 항목을 drag하는 동안 `true`입니다. drag 중에는 scroll 요소의 `enable-scroll`을 끕니다.
   */
  dragging: boolean;
}

export interface SortableRootProps<T> extends Omit<ViewProps, "children"> {
  items: readonly T[];
  /**
   * 항목마다 고유하고 순서가 바뀌어도 유지되는 key를 반환합니다. `Sortable.Item`의 `itemId`와 같아야 합니다.
   */
  getItemKey: (item: T, index: number) => string;
  /**
   * @default false
   */
  disabled?: boolean;
  /**
   * @default false
   */
  readOnly?: boolean;
  /**
   * Root `<view>`의 id이며 항목 id의 접두사입니다. 생략하면 인스턴스마다 생성합니다.
   */
  id?: string;
  /**
   * 항목을 감싸는 가로 `<scroll-view>`의 id입니다. drag 중 scroll 잠금과 가장자리 자동 scroll에 사용합니다.
   */
  scrollableBoundaryId: string;
  /**
   * scroll 요소 가장자리에서 자동 scroll을 시작하는 거리(px)입니다.
   * @default 24
   */
  scrollEdgeOffset?: number;
  /**
   * `true`이면 다른 항목이 자리를 비킬 때 transition을 쓰지 않습니다.
   * @default false
   */
  reducedMotion?: boolean;
  /**
   * 항목을 다른 위치에 놓았을 때 원래 index와 새 index로 호출합니다.
   * 취소, 같은 위치, drag 중 `items` 변경에서는 호출하지 않습니다. 목록 순서는 호출자가 바꿉니다.
   */
  onReorder: (fromIndex: number, toIndex: number) => void;
  onDragStateChange?: (dragging: boolean) => void;
  children: (props: SortableRootRenderProps) => React.ReactNode;
}

interface SortableContextValue {
  itemIds: readonly string[];
  rootId: string;
  boundaryId: string;
  disabled: boolean;
  reducedMotion: boolean;
  draggingItemId: string | null;
  dragLayout: DragLayout | null;
  onDragReady: (itemId: string, generation: number) => void;
  onScroll: (event: ScrollEvent) => void;
  onDragStart: (itemId: string, index: number, event: DragPointEvent) => void;
  onDragMove: (event: DragPointEvent) => void;
  onDragEnd: () => void;
  onDragCancel: () => void;
  moveItem: (fromIndex: number, toIndex: number) => void;
}

let nextSortableRootId = 0;

const SortableContext = React.createContext<SortableContextValue | null>(null);

function encodeIdPart(value: string) {
  "main thread";
  let encoded = "";

  for (let index = 0; index < value.length; index += 1) {
    encoded += value.charCodeAt(index).toString(16).padStart(4, "0");
  }

  return encoded || "empty";
}

function escapeSelectorId(value: string) {
  "main thread";
  return value.replace(/([!"#$%&'()*+,./:;<=>?@[\\\]^`{|}~])/g, "\\$1");
}

function getItemDomId(rootId: string, itemId: string) {
  "main thread";
  return `${rootId}-item-${encodeIdPart(itemId)}`;
}

function getPageX(event: DragPointEvent) {
  "main thread";
  if ("touches" in event) return event.touches[0]?.pageX ?? event.detail.x;
  return event.pageX;
}

function sameIds(first: readonly string[], second: readonly string[]) {
  "main thread";
  if (first.length !== second.length) return false;

  for (let index = 0; index < first.length; index += 1) {
    if (first[index] !== second[index]) return false;
  }

  return true;
}

function encodeIdPartForBackground(value: string) {
  let encoded = "";

  for (let index = 0; index < value.length; index += 1) {
    encoded += value.charCodeAt(index).toString(16).padStart(4, "0");
  }

  return encoded || "empty";
}

function getBackgroundItemDomId(rootId: string, itemId: string) {
  return `${rootId}-item-${encodeIdPartForBackground(itemId)}`;
}

function escapeSelectorIdForBackground(value: string) {
  return value.replace(/([!"#$%&'()*+,./:;<=>?@[\\\]^`{|}~])/g, "\\$1");
}

function setItemTransform(id: string, x: number, y = 0) {
  "main thread";

  lynx
    .querySelector(`#${escapeSelectorId(id)}`)
    ?.setStyleProperty("transform", `translate(${x}px, ${y}px)`);
}

function resetItemTransforms(rootId: string, ids: readonly string[], activeItemId: string) {
  "main thread";

  for (const itemId of ids) {
    if (itemId === activeItemId) continue;

    lynx.querySelector(`#${escapeSelectorId(getItemDomId(rootId, itemId))}`)?.setStyleProperties({
      transition: "none",
      transform: "translate(0px, 0px)",
    });
  }
}

function commitItemOrder(
  rootId: string,
  ids: readonly string[],
  fromIndex: number,
  toIndex: number,
) {
  "main thread";
  const activeId = getItemDomId(rootId, ids[fromIndex]);

  lynx
    .querySelector(`#${escapeSelectorId(`${activeId}-placeholder`)}`)
    ?.setStyleProperty("display", "none");

  for (let index = 0; index < ids.length; index += 1) {
    const element = lynx.querySelector(`#${escapeSelectorId(getItemDomId(rootId, ids[index]))}`);
    if (!element) continue;
    let order = index;

    if (index === fromIndex) order = toIndex;
    else if (fromIndex < toIndex && index > fromIndex && index <= toIndex) order -= 1;
    else if (toIndex < fromIndex && index >= toIndex && index < fromIndex) order += 1;

    element.setStyleProperties({
      transition: "none",
      order: `${order}`,
      transform: "translate(0px, 0px)",
    });

    if (index === fromIndex) {
      element.setStyleProperties({
        position: "relative",
        left: "0px",
        top: "0px",
        width: "auto",
        height: "auto",
        "z-index": "0",
      });
    }
  }
}

function setScrollEnabled(id: string, enabled: boolean) {
  "main thread";
  lynx.querySelector(`#${escapeSelectorId(id)}`)?.setAttribute("enable-scroll", enabled);
}

function getScrollAfter(result: ScrollByResult | null, previous: number) {
  "main thread";
  const consumed = result?.consumedX ?? result?.detail?.consumedX;
  return typeof consumed === "number" ? previous + consumed : null;
}

export interface SortableItemProps extends Omit<ViewProps, "children"> {
  /**
   * Root `getItemKey`가 이 항목에 반환하는 key입니다.
   */
  itemId: string;
  /**
   * 현재 목록에서의 index입니다.
   */
  index: number;
  /**
   * 스크린 리더의 사용자 지정 동작으로 한 칸 앞·뒤 이동을 제공할 때 쓸 동작 이름입니다.
   * 생략하거나 Root가 `disabled`·`readOnly`이면 이동 동작을 노출하지 않습니다.
   * 첫 항목에는 `previous`, 마지막 항목에는 `next`를 노출하지 않습니다.
   * 동작은 포커스를 받는 요소에만 노출되므로 `accessibility-element`와 `accessibility-label`을 함께 전달하세요.
   */
  moveActionLabels?: { previous: string; next: string };
  children: (dragging: boolean) => React.ReactNode;
}

/**
 * 스타일 없이 long-press drag와 스크린 리더 이동 동작을 연결하는 항목 `<view>`입니다.
 * `Sortable.Root` 안에서 렌더링합니다.
 */
export function SortableItem({
  itemId,
  index,
  moveActionLabels,
  children,
  ref,
  style,
  bindaccessibilityaction,
  "main-thread:bindlongpress": bindLongPress,
  "main-thread:bindmouselongpress": bindMouseLongPress,
  "main-thread:bindtouchmove": bindTouchMove,
  "main-thread:bindtouchend": bindTouchEnd,
  "main-thread:bindtouchcancel": bindTouchCancel,
  "main-thread:bindmousemove": bindMouseMove,
  "main-thread:bindmouseup": bindMouseUp,
  ...nativeProps
}: SortableItemProps) {
  const context = React.useContext(SortableContext);
  if (!context) throw new Error("Sortable.Item must be rendered inside Sortable.Root");
  const dragging = context.draggingItemId === itemId;
  const layout = dragging && context.dragLayout?.itemId === itemId ? context.dragLayout : null;
  const itemDomId = getBackgroundItemDomId(context.rootId, itemId);

  const previousAction =
    moveActionLabels && !context.disabled && index > 0 ? moveActionLabels.previous : undefined;

  const nextAction =
    moveActionLabels && !context.disabled && index < context.itemIds.length - 1
      ? moveActionLabels.next
      : undefined;

  const hasMoveAction = previousAction !== undefined || nextAction !== undefined;

  const actions = hasMoveAction
    ? [
        ...(previousAction === undefined ? [] : [previousAction]),
        ...(nextAction === undefined ? [] : [nextAction]),
      ]
    : undefined;

  const onAccessibilityAction = (event: AccessibilityActionEvent) => {
    bindaccessibilityaction?.(event);
    const name = event.detail.name;

    if (name === previousAction) context.moveItem(index, index - 1);
    else if (name === nextAction) context.moveItem(index, index + 1);
  };

  React.useEffect(() => {
    if (layout) runOnMainThread(context.onDragReady)(itemId, layout.generation);
  }, [context.onDragReady, itemId, layout]);

  const onDragStart = useCallback(
    (event: DragPointEvent) => {
      "main thread";
      if (context.disabled) return;
      context.onDragStart(itemId, index, event);
    },
    [context, index, itemId],
  );

  const onDragMove = useCallback(
    (event: DragPointEvent) => {
      "main thread";
      if (context.disabled) return;
      context.onDragMove(event);
    },
    [context],
  );

  const onDragEnd = useCallback(() => {
    "main thread";
    if (context.disabled) return;
    context.onDragEnd();
  }, [context]);

  const onDragCancel = useCallback(() => {
    "main thread";
    if (context.disabled) return;
    context.onDragCancel();
  }, [context]);

  return (
    <>
      {layout ? (
        <view
          key="placeholder"
          id={`${itemDomId}-placeholder`}
          accessibility-elements-hidden={true}
          style={{
            width: `${layout.rect.width}px`,
            height: `${layout.rect.height}px`,
            flexShrink: 0,
            order: index,
          }}
        />
      ) : null}
      <view
        key="item"
        id={itemDomId}
        accessibility-actions={actions}
        ios-enable-simultaneous-touch={true}
        {...nativeProps}
        {...(ref ? { ref } : {})}
        bindaccessibilityaction={onAccessibilityAction}
        main-thread:bindlongpress={composeMainThreadHandlers(bindLongPress, onDragStart)}
        main-thread:bindmouselongpress={composeMainThreadHandlers(bindMouseLongPress, onDragStart)}
        main-thread:bindtouchmove={composeMainThreadHandlers(bindTouchMove, onDragMove)}
        main-thread:bindtouchend={composeMainThreadHandlers(bindTouchEnd, onDragEnd)}
        main-thread:bindtouchcancel={composeMainThreadHandlers(bindTouchCancel, onDragCancel)}
        main-thread:bindmousemove={composeMainThreadHandlers(bindMouseMove, onDragMove)}
        main-thread:bindmouseup={composeMainThreadHandlers(bindMouseUp, onDragEnd)}
        style={
          typeof style === "string"
            ? style
            : {
                flexShrink: 0,
                order: index,
                overflow: "visible",
                // Keep the same item instance; a fixed view does not inherit scroll offsets.
                position: layout ? "fixed" : "relative",
                left: layout ? 0 : undefined,
                top: layout ? 0 : undefined,
                width: layout ? `${layout.rect.width}px` : "auto",
                height: layout ? `${layout.rect.height}px` : "auto",
                transition:
                  context.draggingItemId !== null && !dragging && !context.reducedMotion
                    ? "transform 250ms cubic-bezier(0.25, 1, 0.5, 1)"
                    : "none",
                transform: layout
                  ? `translate(${layout.rect.left + layout.offsetX}px, ${layout.rect.top}px)`
                  : "translate(0px, 0px)",
                zIndex: layout ? 10000 : 0,
                ...style,
              }
        }
      >
        {children(dragging)}
      </view>
    </>
  );
}

/**
 * 스타일 없이 가로 목록의 long-press 정렬 상태를 소유하는 `<view>`입니다.
 * `children`에 전달되는 `onScroll`과 `dragging`을 `scrollableBoundaryId`의 `<scroll-view>`에 연결하세요.
 */
export function SortableRoot<T>({
  items,
  getItemKey,
  disabled = false,
  readOnly = false,
  id,
  scrollableBoundaryId,
  scrollEdgeOffset = 24,
  reducedMotion = false,
  onReorder,
  onDragStateChange,
  children,
  ref,
  style,
  "main-thread:global-bindtouchmove": globalBindTouchMove,
  "main-thread:global-bindtouchend": globalBindTouchEnd,
  "main-thread:global-bindtouchcancel": globalBindTouchCancel,
  "main-thread:global-bindmousemove": globalBindMouseMove,
  "main-thread:global-bindmouseup": globalBindMouseUp,
  "main-thread:bindmouseleave": bindMouseLeave,
  ...nativeProps
}: SortableRootProps<T>) {
  const [instanceId] = React.useState(() => {
    nextSortableRootId += 1;
    return nextSortableRootId;
  });

  const rootId = id ?? `sortable-${instanceId}`;
  // Main thread handlers capture `itemIds`. Keep its reference across rerenders with the same keys,
  // even with an inline `getItemKey` or a new `items` array, so the handlers are not sent again.
  const previousItemIds = React.useRef<readonly string[]>([]);

  const itemIds = React.useMemo(() => {
    const nextItemIds = items.map((item, index) => getItemKey(item, index));
    const previous = previousItemIds.current;

    return nextItemIds.length === previous.length &&
      nextItemIds.every((itemId, index) => itemId === previous[index])
      ? previous
      : nextItemIds;
  }, [getItemKey, items]);

  previousItemIds.current = itemIds;
  const boundaryId = scrollableBoundaryId;

  const state = useMainThreadRef<DragState>({
    activeId: "",
    lastMoveTimestamp: -1,
    generation: 0,
    pendingMeasurements: 0,
  });

  const session = useMainThreadRef<SortSession | null>(null);
  const rects = useMainThreadRef<Record<string, SortRect>>({});
  const boundary = useMainThreadRef<SortRect | null>(null);
  const activeIds = useMainThreadRef<string[]>([]);
  const autoScrollOffset = useMainThreadRef(0);
  const autoScrollActive = useMainThreadRef(false);
  const autoScrollFrame = useMainThreadRef<(() => void) | null>(null);
  const [draggingItemId, setDraggingItemId] = React.useState<string | null>(null);
  const [dragLayout, setDragLayout] = React.useState<DragLayout | null>(null);
  const dragGeneration = React.useRef(0);
  const sortingDisabled = disabled || readOnly;

  const onDragStateChangeJS = useCallback(
    (dragging: boolean, itemId: string, generation: number) => {
      "background only";
      if (generation < dragGeneration.current) return;
      dragGeneration.current = generation;
      if (!dragging) setDragLayout(null);
      setDraggingItemId(dragging ? itemId : null);
      onDragStateChange?.(dragging);
    },
    [onDragStateChange],
  );

  const onReorderJS = useCallback(
    (fromIndex: number, toIndex: number, itemId: string, generation: number) => {
      "background only";

      try {
        onReorder(fromIndex, toIndex);
      } finally {
        onDragStateChangeJS(false, itemId, generation);
      }
    },
    [onDragStateChangeJS, onReorder],
  );

  const setDragLayoutJS = useCallback(
    (itemId: string, generation: number, rect: SortRect, offsetX: number) => {
      "background only";

      if (generation === dragGeneration.current)
        setDragLayout({ itemId, generation, rect, offsetX });
    },
    [],
  );

  const sort = useCallback(() => {
    "main thread";
    if (!session.current) session.current = createSortSession();
    return session.current;
  }, [session]);

  const stopAutoScroll = useCallback(() => {
    "main thread";
    autoScrollActive.current = false;
    autoScrollOffset.current = 0;
  }, [autoScrollActive, autoScrollOffset]);

  const finishDrag = useCallback(
    (cancelled: boolean) => {
      "main thread";

      const [effect] = stepSort(
        sort(),
        { edgeOffset: scrollEdgeOffset },
        { type: cancelled ? "cancel" : "end" },
      );

      if (!effect) return;
      const current = state.current;
      const activeItemId = current.activeId;
      const ids = activeIds.current;
      current.pendingMeasurements = 0;
      current.generation += 1;
      stopAutoScroll();

      if (effect.type === "drop" && sameIds(ids, itemIds)) {
        // Commit the visual order before the background render removes the drag layout.
        commitItemOrder(rootId, ids, effect.from, effect.to);
        runOnBackground(onReorderJS)(effect.from, effect.to, activeItemId, current.generation);
      } else {
        resetItemTransforms(rootId, ids, activeItemId);
        runOnBackground(onDragStateChangeJS)(false, activeItemId, current.generation);
      }

      setScrollEnabled(boundaryId, true);
      activeIds.current = [];
    },
    [
      activeIds,
      boundaryId,
      itemIds,
      onDragStateChangeJS,
      onReorderJS,
      rootId,
      scrollEdgeOffset,
      sort,
      state,
      stopAutoScroll,
    ],
  );

  const onMeasurementFailure = useCallback(
    (generation: number) => {
      "main thread";
      if (sort().dragging && state.current.generation === generation) finishDrag(true);
    },
    [finishDrag, sort, state],
  );

  const acceptMeasurement = useCallback(
    (generation: number, itemId: string, rect: SortRect, isBoundary: boolean) => {
      "main thread";
      if (!sort().dragging || state.current.generation !== generation) return;

      if (isBoundary) boundary.current = rect;
      else rects.current[itemId] = rect;

      state.current.pendingMeasurements -= 1;

      if (state.current.pendingMeasurements === 0) {
        const activeId = state.current.activeId;

        runOnBackground(setDragLayoutJS)(
          activeId,
          generation,
          rects.current[activeId],
          sort().pointerX - sort().startX,
        );
      }
    },
    [boundary, rects, setDragLayoutJS, sort, state],
  );

  const measureInBackground = useCallback(
    (
      generation: number,
      currentRootId: string,
      ids: readonly string[],
      currentBoundaryId: string,
    ) => {
      "background only";

      const measure = (id: string, itemId: string, isBoundary: boolean) => {
        const ref = lynx.createSelectorQuery().select(`#${escapeSelectorIdForBackground(id)}`);

        ref
          .invoke({
            method: "boundingClientRect",
            params: {},
            success: (result: RectMeasurement | null) => {
              if (
                !result ||
                typeof result.left !== "number" ||
                typeof result.top !== "number" ||
                typeof result.width !== "number" ||
                typeof result.height !== "number" ||
                result.width <= 0 ||
                result.height <= 0
              ) {
                runOnMainThread(onMeasurementFailure)(generation);
                return;
              }

              runOnMainThread(acceptMeasurement)(
                generation,
                itemId,
                {
                  left: result.left,
                  top: result.top,
                  width: result.width,
                  height: result.height,
                },
                isBoundary,
              );
            },
            fail: () => {
              runOnMainThread(onMeasurementFailure)(generation);
            },
          })
          .exec();
      };

      for (const itemId of ids)
        measure(getBackgroundItemDomId(currentRootId, itemId), itemId, false);

      measure(currentBoundaryId, "", true);
    },
    [acceptMeasurement, onMeasurementFailure],
  );

  const onScroll = useCallback(
    (event: ScrollEvent) => {
      "main thread";

      stepSort(
        sort(),
        { edgeOffset: scrollEdgeOffset },
        { type: "scroll", scrollLeft: event.detail.scrollLeft },
      );
    },
    [scrollEdgeOffset, sort],
  );

  const applyDragPosition = useCallback(
    (input: SortInput) => {
      "main thread";
      const effects = stepSort(sort(), { edgeOffset: scrollEdgeOffset }, input);
      const ids = activeIds.current;
      if (!sameIds(ids, itemIds)) return;

      for (const effect of effects) {
        if (effect.type === "autoScroll") {
          autoScrollOffset.current = effect.offset;
          autoScrollActive.current = effect.offset !== 0;
        } else if (effect.type === "drag") {
          setItemTransform(getItemDomId(rootId, state.current.activeId), effect.x, effect.y);
        } else if (effect.type === "shift") {
          for (let index = 0; index < ids.length; index += 1) {
            if (index === sort().from) continue;
            setItemTransform(getItemDomId(rootId, ids[index]), effect.offsets[index]);
          }
        }
      }
    },
    [activeIds, autoScrollActive, autoScrollOffset, itemIds, rootId, scrollEdgeOffset, sort, state],
  );

  const runAutoScrollFrame = useCallback(() => {
    "main thread";
    if (!autoScrollActive.current || !sort().dragging) return;
    const offset = autoScrollOffset.current;

    if (offset === 0) {
      autoScrollActive.current = false;
      return;
    }

    const generation = state.current.generation;
    const element = lynx.querySelector(`#${escapeSelectorId(boundaryId)}`);
    if (!element) return;
    const previousScrollLeft = sort().scrollLeft;

    const scrollTo = (scrollLeft: number) => {
      "main thread";
      stepSort(sort(), { edgeOffset: scrollEdgeOffset }, { type: "scroll", scrollLeft });
      applyDragPosition({ type: "move", x: sort().pointerX });

      if (autoScrollActive.current && autoScrollFrame.current)
        setTimeout(autoScrollFrame.current, 8);
    };

    element.invoke("scrollBy", { offset }).then((result: ScrollByResult | null) => {
      "main thread";
      if (!sort().dragging || state.current.generation !== generation) return;
      const nextScrollLeft = getScrollAfter(result, previousScrollLeft);

      if (nextScrollLeft === null) {
        element.invoke("getScrollInfo").then((info: ScrollInfo | null) => {
          "main thread";
          if (!sort().dragging || state.current.generation !== generation) return;
          const measuredScrollLeft = info?.scrollX;

          if (typeof measuredScrollLeft !== "number") {
            autoScrollActive.current = false;
            return;
          }

          scrollTo(measuredScrollLeft);
        });

        return;
      }

      scrollTo(nextScrollLeft);
    });
  }, [applyDragPosition, boundaryId, scrollEdgeOffset, sort, state]);

  const onDragStart = useCallback(
    (itemId: string, index: number, event: DragPointEvent) => {
      "main thread";
      if (sortingDisabled || sort().dragging || index < 0 || index >= itemIds.length) return;
      const generation = state.current.generation + 1;

      stepSort(
        sort(),
        { edgeOffset: scrollEdgeOffset },
        { type: "start", index, x: getPageX(event) },
      );

      state.current = {
        activeId: itemId,
        lastMoveTimestamp: -1,
        generation,
        pendingMeasurements: itemIds.length + 1,
      };

      activeIds.current = [...itemIds];
      rects.current = {};
      boundary.current = null;
      autoScrollActive.current = false;
      setScrollEnabled(boundaryId, false);
      runOnBackground(onDragStateChangeJS)(true, itemId, generation);
      runOnBackground(measureInBackground)(generation, rootId, itemIds, boundaryId);
    },
    [
      activeIds,
      boundaryId,
      itemIds,
      measureInBackground,
      onDragStateChangeJS,
      rects,
      rootId,
      scrollEdgeOffset,
      sort,
      sortingDisabled,
      state,
    ],
  );

  const onDragMove = useCallback(
    (event: DragPointEvent) => {
      "main thread";
      const current = state.current;

      if (sortingDisabled || !sort().dragging || event.timestamp === current.lastMoveTimestamp)
        return;

      current.lastMoveTimestamp = event.timestamp;
      autoScrollFrame.current = runAutoScrollFrame;
      const wasAutoScrolling = autoScrollActive.current;
      applyDragPosition({ type: "move", x: getPageX(event) });
      if (!wasAutoScrolling && autoScrollActive.current) setTimeout(runAutoScrollFrame, 8);
    },
    [applyDragPosition, autoScrollFrame, runAutoScrollFrame, sort, sortingDisabled, state],
  );

  const onDragReady = useCallback(
    (itemId: string, generation: number) => {
      "main thread";
      const current = state.current;

      if (
        !sort().dragging ||
        sort().layout ||
        !boundary.current ||
        current.activeId !== itemId ||
        current.generation !== generation ||
        current.pendingMeasurements !== 0
      )
        return;

      autoScrollFrame.current = runAutoScrollFrame;

      applyDragPosition({
        type: "layout",
        rects: activeIds.current.map((id) => rects.current[id]),
        boundary: boundary.current,
      });

      if (autoScrollActive.current) setTimeout(runAutoScrollFrame, 8);
    },
    [
      activeIds,
      applyDragPosition,
      autoScrollActive,
      autoScrollFrame,
      boundary,
      rects,
      runAutoScrollFrame,
      sort,
      state,
    ],
  );

  const onDragEnd = useCallback(() => {
    "main thread";
    if (sortingDisabled) return;
    finishDrag(false);
  }, [finishDrag, sortingDisabled]);

  const onDragCancel = useCallback(() => {
    "main thread";
    if (sortingDisabled) return;
    finishDrag(true);
  }, [finishDrag, sortingDisabled]);

  React.useEffect(() => {
    if (sortingDisabled) runOnMainThread(finishDrag)(true);
  }, [finishDrag, sortingDisabled]);

  React.useEffect(
    () => () => {
      runOnMainThread(finishDrag)(true);
    },
    [],
  );

  const moveItem = useCallback(
    (fromIndex: number, toIndex: number) => {
      if (sortingDisabled || draggingItemId !== null) return;
      if (fromIndex === toIndex || fromIndex < 0 || fromIndex >= itemIds.length) return;
      if (toIndex < 0 || toIndex >= itemIds.length) return;
      onReorder(fromIndex, toIndex);
    },
    [draggingItemId, itemIds.length, onReorder, sortingDisabled],
  );

  const contextValue = React.useMemo<SortableContextValue>(
    () => ({
      itemIds,
      rootId,
      boundaryId,
      disabled: sortingDisabled,
      reducedMotion,
      draggingItemId,
      dragLayout,
      onDragReady,
      onScroll,
      onDragStart,
      onDragMove,
      onDragEnd,
      onDragCancel,
      moveItem,
    }),
    [
      boundaryId,
      draggingItemId,
      dragLayout,
      onDragReady,
      itemIds,
      onDragCancel,
      moveItem,
      onDragEnd,
      onDragMove,
      onDragStart,
      onScroll,
      rootId,
      reducedMotion,
      sortingDisabled,
    ],
  );

  return (
    <SortableContext.Provider value={contextValue}>
      <view
        id={rootId}
        {...nativeProps}
        {...(ref ? { ref } : {})}
        main-thread:global-bindtouchmove={composeMainThreadHandlers(
          globalBindTouchMove,
          onDragMove,
        )}
        main-thread:global-bindtouchend={composeMainThreadHandlers(globalBindTouchEnd, onDragEnd)}
        main-thread:global-bindtouchcancel={composeMainThreadHandlers(
          globalBindTouchCancel,
          onDragCancel,
        )}
        main-thread:global-bindmousemove={composeMainThreadHandlers(
          globalBindMouseMove,
          onDragMove,
        )}
        main-thread:global-bindmouseup={composeMainThreadHandlers(globalBindMouseUp, onDragEnd)}
        main-thread:bindmouseleave={composeMainThreadHandlers(bindMouseLeave, onDragCancel)}
        style={
          typeof style === "string"
            ? style
            : {
                display: "flex",
                flexDirection: "row",
                flexShrink: 0,
                ...style,
              }
        }
      >
        {children({ onScroll, dragging: draggingItemId !== null })}
      </view>
    </SortableContext.Provider>
  );
}
