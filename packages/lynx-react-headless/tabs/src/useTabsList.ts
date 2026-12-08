import * as React from "@lynx-js/react";
import type { IntrinsicElements, MainThread, NodesRef } from "@lynx-js/types";
import { runOnMainThread } from "@lynx-js/react";
import { useTabsContext } from "./useTabsContext.js";
import { areTabsTriggersMeasured, getTabsLayoutWidth, getTabsScrollOffset } from "./Tabs.utils.js";
type NativeViewProps = IntrinsicElements["view"];
type LayoutChangeHandler = NonNullable<NativeViewProps["bindlayoutchange"]>;
type NativeScrollViewProps = IntrinsicElements["scroll-view"];
type ScrollViewLayoutChangeHandler = NonNullable<NativeScrollViewProps["bindlayoutchange"]>;
type ScrollViewHandler = NonNullable<NativeScrollViewProps["bindscroll"]>;
type ContentSizeChangedHandler = NonNullable<NativeScrollViewProps["bindcontentsizechanged"]>;

type ComputedStyleElement = MainThread.Element & {
  getComputedStyleProperty?: (name: string) => string;
};

interface TabsContentInsets {
  start: number;
  end: number;
  viewportStart: number;
  viewportEnd: number;
}

interface TabsScrollMetrics {
  currentOffset: number;
  viewportWidth: number | null;
  contentWidth: number | null;
  insets: TabsContentInsets | null;
}

function getTabsContentInsets(
  contentRef: React.RefObject<ComputedStyleElement | null>,
  startInsetRef: React.RefObject<ComputedStyleElement | null>,
  endInsetRef: React.RefObject<ComputedStyleElement | null>,
  measureViewport: boolean,
): TabsContentInsets | null {
  "main thread";

  const content = contentRef.current;
  if (!content || typeof content.getComputedStyleProperty !== "function") return null;
  // Read used values so Rootage tokens and consumer style overrides share the
  // same scroll-content origin as the trigger rectangles; do not invent a fallback.

  const start = Number.parseFloat(content.getComputedStyleProperty("padding-left"));
  const end = Number.parseFloat(content.getComputedStyleProperty("padding-right"));
  if (!Number.isFinite(start) || !Number.isFinite(end) || start < 0 || end < 0) return null;
  if (!measureViewport) return { start, end, viewportStart: 0, viewportEnd: 0 };

  const startInset = startInsetRef.current;
  const endInset = endInsetRef.current;
  if (
    typeof startInset?.getComputedStyleProperty !== "function" ||
    typeof endInset?.getComputedStyleProperty !== "function"
  )
    return null;

  const viewportStart = Number.parseFloat(startInset.getComputedStyleProperty("margin-left"));
  const viewportEnd = Number.parseFloat(endInset.getComputedStyleProperty("margin-right"));
  if (
    !Number.isFinite(viewportStart) ||
    !Number.isFinite(viewportEnd) ||
    viewportStart < 0 ||
    viewportEnd < 0
  )
    return null;
  return { start, end, viewportStart, viewportEnd };
}
function invokeScrollToOffset(list: NodesRef | null, offset: number, smooth: boolean) {
  "background only";
  if (!list || offset < 0) return;
  try {
    list.invoke({ method: "scrollTo", params: { offset, smooth } }).exec();
  } catch {
    // ReactLynx Testing Library의 NodesRef는 UI method를 구현하지 않는다.
  }
}
function getTabsTriggerValues(children: React.ReactNode): string[] {
  const values: string[] = [];

  function visit(node: React.ReactNode) {
    if (Array.isArray(node)) {
      node.forEach(visit);
      return;
    }
    if (!React.isValidElement<{ value?: string; children?: React.ReactNode }>(node)) return;
    if (typeof node.props.value === "string") {
      values.push(node.props.value);
      return;
    }
    if (node.type === React.Fragment) visit(node.props.children);
  }

  visit(children);
  return values;
}

export interface UseTabsListProps {
  children?: React.ReactNode;
  /** @platform Lynx 선택한 탭의 가로 스크롤 정렬 방식을 지정합니다. */
  scrollAlign?: "nearest" | "start" | "center" | "end";
  /**
   * 스크롤 영역의 좌우에서 가려지는 길이입니다. CSS 길이와 `env()`를 native layout으로 해석합니다.
   * 목록의 콘텐츠 padding과 별개이며, 생략하면 전체 스크롤 영역을 보이는 범위로 사용합니다.
   */
  viewportInsets?: { start: string; end: string };
}
export function useTabsList({ children, scrollAlign = "start", viewportInsets }: UseTabsListProps) {
  const viewportInsetStart = viewportInsets?.start;
  const viewportInsetEnd = viewportInsets?.end;
  const hasViewportInsets = viewportInsets !== undefined;
  const { items, setListHidden, syncTriggerOrder, triggerRects, value } = useTabsContext();
  const scrollRef = React.useRef<NodesRef | null>(null);
  const contentRef = React.useMainThreadRef<ComputedStyleElement | null>(null);
  const startInsetRef = React.useMainThreadRef<ComputedStyleElement | null>(null);
  const endInsetRef = React.useMainThreadRef<ComputedStyleElement | null>(null);
  const metricsRef = React.useRef<TabsScrollMetrics>({
    currentOffset: 0,
    viewportWidth: null,
    contentWidth: null,
    insets: null,
  });
  const contentInsetRequestRef = React.useRef(0);
  const hadViewportInsetsRef = React.useRef(false);
  const selectedValueRef = React.useRef(value);
  const skipsNextScrollAnimationRef = React.useRef(true);
  // scroll 이벤트로 반영을 확인하기 전까지의 마지막 `scrollTo` 호출이다.
  const pendingScrollRef = React.useRef<{ offset: number; smooth: boolean } | null>(null);
  const [geometryRevision, setGeometryRevision] = React.useState(0);
  const triggerOrder = React.useMemo(() => getTabsTriggerValues(children), [children]);

  selectedValueRef.current = value;

  React.useEffect(() => {
    "background only";
    syncTriggerOrder(triggerOrder);
  }, [items, syncTriggerOrder, triggerOrder]);

  const requestContentInsets = React.useCallback(() => {
    "background only";
    const request = ++contentInsetRequestRef.current;
    metricsRef.current.insets = null;

    void runOnMainThread<TabsContentInsets | null, typeof getTabsContentInsets>(
      getTabsContentInsets,
    )(contentRef, startInsetRef, endInsetRef, hasViewportInsets).then(
      (insets) => {
        "background only";
        if (request !== contentInsetRequestRef.current || !insets) return;

        metricsRef.current.insets = insets;
        setGeometryRevision((revision) => revision + 1);
      },
      () => {
        // Missing native measurement intentionally leaves alignment pending.
      },
    );
  }, [
    contentRef,
    startInsetRef,
    endInsetRef,
    hasViewportInsets,
    viewportInsetStart,
    viewportInsetEnd,
  ]);

  React.useEffect(() => {
    "background only";
    const shouldMeasure = hasViewportInsets || hadViewportInsetsRef.current;
    hadViewportInsetsRef.current = hasViewportInsets;
    if (shouldMeasure) requestContentInsets();
  }, [requestContentInsets, hasViewportInsets]);

  const handleListLayoutChange = React.useCallback<ScrollViewLayoutChangeHandler>(
    (event) => {
      "background only";
      const width = getTabsLayoutWidth(event);
      if (width === 0) {
        // 조상이 `display: none`이면 native scroll-view가 스크롤 위치를 0으로 되돌린다. 다시 보일 때의 폭을
        // 새 측정으로 받아 선택한 trigger로 애니메이션 없이 다시 정렬한다.
        setListHidden(true);
        metricsRef.current.viewportWidth = null;
        skipsNextScrollAnimationRef.current = true;
      } else if (width !== null && metricsRef.current.viewportWidth !== width) {
        setListHidden(false);
        metricsRef.current.viewportWidth = width;
        setGeometryRevision((revision) => revision + 1);
      }
    },
    [setListHidden],
  );

  const handleContentLayoutChange = React.useCallback<LayoutChangeHandler>(
    (event) => {
      "background only";
      const width = getTabsLayoutWidth(event);
      if (width !== null && width > 0 && metricsRef.current.contentWidth !== width) {
        // Layout width is the ListContent border box until scrollWidth reports
        // the scroll-view content width; the latter replaces this value below.
        metricsRef.current.contentWidth = width;
        setGeometryRevision((revision) => revision + 1);
      }
      requestContentInsets();
    },
    [requestContentInsets],
  );

  const updateScrollMetrics = React.useCallback(
    (scrollLeft: number, scrollWidth: number) => {
      "background only";
      if (Number.isFinite(scrollLeft)) metricsRef.current.currentOffset = Math.max(0, scrollLeft);
      if (
        Number.isFinite(scrollWidth) &&
        scrollWidth > 0 &&
        metricsRef.current.contentWidth !== scrollWidth
      ) {
        metricsRef.current.contentWidth = scrollWidth;
        requestContentInsets();
        setGeometryRevision((revision) => revision + 1);
        return true;
      }
      return false;
    },
    [requestContentInsets],
  );

  const handleScroll = React.useCallback<ScrollViewHandler>(
    (event) => {
      "background only";
      pendingScrollRef.current = null;
      updateScrollMetrics(event.detail.scrollLeft, event.detail.scrollWidth);
    },
    [updateScrollMetrics],
  );

  const handleContentSizeChanged = React.useCallback<ContentSizeChangedHandler>(
    (event) => {
      "background only";
      // 내용 폭이 바뀌면 정렬 effect가 목표를 다시 계산한다.
      if (updateScrollMetrics(event.detail.scrollLeft, event.detail.scrollWidth)) return;

      // Android는 내용 크기를 알기 전의 `scrollTo`를 무시할 때가 있다. 이때 scroll 이벤트 없이
      // `scrollLeft`가 NaN인 이 이벤트만 오고 정렬 입력은 그대로라, 같은 호출을 다시 보낸다.
      const pending = pendingScrollRef.current;
      if (pending && metricsRef.current.currentOffset !== pending.offset)
        invokeScrollToOffset(scrollRef.current, pending.offset, pending.smooth);
    },
    [updateScrollMetrics],
  );

  React.useEffect(() => {
    "background only";
    pendingScrollRef.current = null;
    const selectedRect = value === undefined ? undefined : triggerRects[value];
    const isSelectedMeasured =
      selectedRect !== undefined &&
      areTabsTriggersMeasured(
        items,
        triggerRects,
        items.findIndex((item) => item.value === value),
      );
    if (!isSelectedMeasured) skipsNextScrollAnimationRef.current = true;

    const { currentOffset, viewportWidth, contentWidth, insets } = metricsRef.current;
    if (
      !scrollRef.current ||
      value === undefined ||
      !selectedRect ||
      !isSelectedMeasured ||
      viewportWidth === null ||
      contentWidth === null ||
      insets === null
    ) {
      return;
    }

    const targetOffset = getTabsScrollOffset({
      scrollAlign,
      currentOffset,
      viewportWidth,
      contentWidth,
      contentInsetStart: insets.start,
      contentInsetEnd: insets.end,
      viewportInsetStart: insets.viewportStart,
      viewportInsetEnd: insets.viewportEnd,
      triggerRect: selectedRect,
    });
    if (selectedValueRef.current !== value) return;

    // 조상이 `display: none`인 동안 native scroll-view는 스크롤 위치를 0으로 되돌린다. 측정이 끝난 직후의
    // 정렬까지 smooth로 하면 다시 보일 때 처음부터 선택한 trigger까지 미끄러지는 스크롤이 보인다.
    const smooth = !skipsNextScrollAnimationRef.current;
    skipsNextScrollAnimationRef.current = false;
    if (targetOffset === currentOffset) return;

    pendingScrollRef.current = { offset: targetOffset, smooth };
    invokeScrollToOffset(scrollRef.current, targetOffset, smooth);
  }, [geometryRevision, items, scrollAlign, triggerRects, value]);

  return React.useMemo(
    () => ({
      listProps: {
        ref: scrollRef,
        bindlayoutchange: handleListLayoutChange,
        bindscroll: handleScroll,
        bindcontentsizechanged: handleContentSizeChanged,
        "scroll-orientation": "horizontal" as const,
        "scroll-bar-enable": false,
        "accessibility-element": false,
        "accessibility-traits": "tabbar" as const,
      },
      listContentProps: {
        "main-thread:ref": contentRef,
        bindlayoutchange: handleContentLayoutChange,
      },
      viewportStartProps: viewportInsets
        ? {
            "main-thread:ref": startInsetRef,
            bindlayoutchange: requestContentInsets,
            "accessibility-elements-hidden": true,
            "user-interaction-enabled": false,
            style: {
              position: "absolute" as const,
              top: 0,
              left: 0,
              width: 0,
              height: 0,
              marginLeft: viewportInsets.start,
            },
          }
        : undefined,
      viewportEndProps: viewportInsets
        ? {
            "main-thread:ref": endInsetRef,
            bindlayoutchange: requestContentInsets,
            "accessibility-elements-hidden": true,
            "user-interaction-enabled": false,
            style: {
              position: "absolute" as const,
              top: 0,
              right: 0,
              width: 0,
              height: 0,
              marginRight: viewportInsets.end,
            },
          }
        : undefined,
    }),
    [
      contentRef,
      handleListLayoutChange,
      handleScroll,
      handleContentSizeChanged,
      handleContentLayoutChange,
      viewportInsets,
      startInsetRef,
      endInsetRef,
      requestContentInsets,
    ],
  );
}
export type UseTabsListReturn = ReturnType<typeof useTabsList>;
