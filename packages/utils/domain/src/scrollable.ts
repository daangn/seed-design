/** @internal */
export interface ScrollMetrics {
  readonly scrollTop: number;
  readonly scrollLeft: number;
  readonly scrollHeight: number;
  readonly scrollWidth: number;
  readonly clientHeight: number;
  readonly clientWidth: number;
}

/** @internal */
export interface ScrollEdges {
  readonly hasVerticalScroll: boolean;
  readonly hasHorizontalScroll: boolean;
  readonly canScrollTop: boolean;
  readonly canScrollBottom: boolean;
  readonly canScrollLeft: boolean;
  readonly canScrollRight: boolean;
  readonly isAtTop: boolean;
  readonly isAtBottom: boolean;
  readonly isAtLeft: boolean;
  readonly isAtRight: boolean;
}

/** @internal */
export function computeScrollEdges(metrics: ScrollMetrics, tolerance = 1): ScrollEdges {
  const { scrollTop, scrollLeft, scrollHeight, scrollWidth, clientHeight, clientWidth } = metrics;

  const hasVerticalScroll = scrollHeight > clientHeight;
  const isAtTop = !hasVerticalScroll || scrollTop <= 0;

  const isAtBottom =
    !hasVerticalScroll || Math.abs(scrollHeight - clientHeight - scrollTop) < tolerance;

  const canScrollTop = hasVerticalScroll && !isAtTop;
  const canScrollBottom = hasVerticalScroll && !isAtBottom;

  const hasHorizontalScroll = scrollWidth > clientWidth;
  const isAtLeft = !hasHorizontalScroll || scrollLeft <= 0;

  const isAtRight =
    !hasHorizontalScroll || Math.abs(scrollWidth - clientWidth - scrollLeft) < tolerance;

  const canScrollLeft = hasHorizontalScroll && !isAtLeft;
  const canScrollRight = hasHorizontalScroll && !isAtRight;

  return {
    hasVerticalScroll,
    hasHorizontalScroll,
    canScrollTop,
    canScrollBottom,
    canScrollLeft,
    canScrollRight,
    isAtTop,
    isAtBottom,
    isAtLeft,
    isAtRight,
  };
}
