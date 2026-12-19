import { computeScrollEdges, type ScrollEdges } from "@seed-design/domain/scrollable";

/** @internal */
export interface ElementBorderSize {
  readonly width: number;
  readonly height: number;
}

/** @internal */
export function readBorderBoxSize(
  element: Element,
  entry?: ResizeObserverEntry,
): ElementBorderSize {
  const borderBox = entry?.borderBoxSize?.[0];

  if (borderBox) {
    return { width: borderBox.inlineSize, height: borderBox.blockSize };
  }

  if (element instanceof HTMLElement) {
    return { width: element.offsetWidth, height: element.offsetHeight };
  }

  const rect = element.getBoundingClientRect();
  return { width: rect.width, height: rect.height };
}

/** @internal */
export function observeElementSize(
  element: Element | null,
  onChange: (size: ElementBorderSize) => void,
): () => void {
  if (!element) return () => {};

  onChange(readBorderBoxSize(element));

  if (typeof ResizeObserver === "undefined") return () => {};

  const observer = new ResizeObserver((entries) => {
    const entry = entries[0];
    onChange(readBorderBoxSize(element, entry));
  });

  observer.observe(element);

  return () => observer.disconnect();
}

/** @internal */
export function observeElementsSizeMap<K>(
  entries: ReadonlyMap<K, HTMLElement>,
  onChange: (sizes: ReadonlyMap<K, ElementBorderSize>) => void,
): () => void {
  const sizes = new Map<K, ElementBorderSize>();
  const elementToKey = new Map<Element, K>();

  for (const [key, element] of entries) {
    sizes.set(key, readBorderBoxSize(element));
    elementToKey.set(element, key);
  }

  onChange(new Map(sizes));

  if (typeof ResizeObserver === "undefined" || entries.size === 0) return () => {};

  const observer = new ResizeObserver((observerEntries) => {
    let changed = false;

    for (const entry of observerEntries) {
      const key = elementToKey.get(entry.target);
      if (key === undefined) continue;

      const next = readBorderBoxSize(entry.target, entry);
      const prev = sizes.get(key);

      if (!prev || prev.width !== next.width || prev.height !== next.height) {
        sizes.set(key, next);
        changed = true;
      }
    }

    if (changed) onChange(new Map(sizes));
  });

  for (const element of entries.values()) {
    observer.observe(element);
  }

  return () => observer.disconnect();
}

/** @internal */
export function observeScrollEdges(
  element: HTMLElement | null,
  onChange: (edges: ScrollEdges) => void,
  options: { readonly tolerance?: number } = {},
): () => void {
  if (!element) return () => {};

  const tolerance = options.tolerance ?? 1;

  const update = () => {
    onChange(
      computeScrollEdges(
        {
          scrollTop: element.scrollTop,
          scrollLeft: element.scrollLeft,
          scrollHeight: element.scrollHeight,
          scrollWidth: element.scrollWidth,
          clientHeight: element.clientHeight,
          clientWidth: element.clientWidth,
        },
        tolerance,
      ),
    );
  };

  update();
  element.addEventListener("scroll", update, { passive: true });

  const observer = typeof ResizeObserver !== "undefined" ? new ResizeObserver(update) : null;
  observer?.observe(element);

  return () => {
    element.removeEventListener("scroll", update);
    observer?.disconnect();
  };
}

/**
 * Computes the vertical bottom offset needed so a floating region (e.g. snackbar)
 * avoids overlapping bottom-anchored elements within `viewportHeight`.
 *
 * @internal
 */
export function computeAvoidedOverlapOffset(
  regionRect: Pick<DOMRectReadOnly, "height">,
  avoidedRects: readonly DOMRectReadOnly[],
  viewportHeight: number,
): number {
  const elementHeight = regionRect.height;

  const sorted = avoidedRects
    .filter((rect) => rect.top < viewportHeight)
    .sort((a, b) => b.bottom - a.bottom);

  if (sorted.length === 0) return 0;

  const bottomGap = viewportHeight - (sorted[0]?.bottom ?? viewportHeight);
  if (bottomGap > elementHeight) return 0;

  for (let i = 0; i < sorted.length - 1; i++) {
    const current = sorted[i];
    const next = sorted[i + 1];
    if (!current || !next) continue;

    if (current.top - next.bottom > elementHeight) {
      return viewportHeight - current.top;
    }
  }

  const highest = sorted[sorted.length - 1];

  if (highest && highest.top > elementHeight) {
    return viewportHeight - highest.top;
  }

  return 0;
}

/** @internal */
export interface BinarySearchMiddleTruncateOptions {
  readonly text: string;
  readonly end?: number;
  readonly ellipsis?: string;
  readonly fits: (candidate: string) => boolean;
}

/** @internal */
export function binarySearchMiddleTruncate(options: BinarySearchMiddleTruncateOptions): {
  readonly text: string;
  readonly truncated: boolean;
} {
  const { text, end = 0, ellipsis = "…", fits } = options;

  if (!text || fits(text)) {
    return { text, truncated: false };
  }

  const safeEnd = Math.min(Math.abs(end), text.length);
  const endFragment = safeEnd > 0 ? text.slice(-safeEnd) : "";
  const startSource = safeEnd > 0 ? text.slice(0, -safeEnd) : text;

  if (!fits(ellipsis + endFragment)) {
    let eLow = 0;
    let eHigh = endFragment.length;

    while (eLow <= eHigh) {
      const eMid = Math.floor((eLow + eHigh) / 2);
      const candidate = ellipsis + (eMid > 0 ? endFragment.slice(-eMid) : "");

      if (fits(candidate)) {
        eLow = eMid + 1;
      } else {
        eHigh = eMid - 1;
      }
    }

    const trimmedEnd = eHigh > 0 ? endFragment.slice(-eHigh) : "";
    return { text: ellipsis + trimmedEnd, truncated: true };
  }

  let low = 0;
  let high = startSource.length;

  while (low <= high) {
    const mid = Math.floor((low + high) / 2);
    const candidate = startSource.slice(0, mid) + ellipsis + endFragment;

    if (fits(candidate)) {
      low = mid + 1;
    } else {
      high = mid - 1;
    }
  }

  const startFragment = startSource.slice(0, Math.max(high, 0));
  return { text: startFragment + ellipsis + endFragment, truncated: true };
}

/** @internal */
export interface MeasureMiddleTruncateOptions {
  readonly text: string;
  readonly end?: number;
  readonly ellipsis?: string;
  readonly maxLines?: number;
}

/** @internal */
export function measureMiddleTruncate(
  element: HTMLElement | null,
  options: MeasureMiddleTruncateOptions,
): { readonly displayText: string | null; readonly truncated: boolean } {
  const { text, end = 0, ellipsis = "…", maxLines = 1 } = options;
  if (!element || !text) return { displayText: null, truncated: false };

  const parent = element.parentElement;
  if (!parent) return { displayText: null, truncated: false };

  const computed = getComputedStyle(parent);

  const contentWidth = Math.floor(
    parent.clientWidth -
      (Number.parseFloat(computed.paddingLeft) || 0) -
      (Number.parseFloat(computed.paddingRight) || 0),
  );

  if (contentWidth <= 0) return { displayText: null, truncated: false };

  const doc = element.ownerDocument ?? document;
  const measurer = doc.createElement("span");

  measurer.style.cssText = [
    "position:absolute",
    "visibility:hidden",
    "pointer-events:none",
    "display:block",
    `width:${contentWidth}px`,
    `font:${computed.font}`,
    `letter-spacing:${computed.letterSpacing}`,
    "word-break:break-all",
    `line-height:${computed.lineHeight}`,
    "white-space:nowrap",
  ].join(";");

  measurer.textContent = text;
  doc.body.appendChild(measurer);

  try {
    const lineHeight = measurer.scrollHeight;
    const maxHeight = lineHeight * maxLines;
    measurer.style.whiteSpace = "normal";

    const result = binarySearchMiddleTruncate({
      text,
      end,
      ellipsis,
      fits(candidate) {
        measurer.textContent = candidate;
        return measurer.scrollHeight <= maxHeight + 1;
      },
    });

    return { displayText: result.text, truncated: result.truncated };
  } finally {
    measurer.remove();
  }
}
