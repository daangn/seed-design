/** @internal */
export function isDisabledOptionElement(element: HTMLElement | null): boolean {
  return element == null || element.getAttribute("aria-disabled") === "true";
}

/** @internal */
export function getOptionValue(element: HTMLElement | null): string | null {
  return element?.getAttribute("data-value") ?? null;
}

/** @internal */
export function getOptionLabelText(element: HTMLElement | null): string {
  if (!element) return "";
  const explicit = element.getAttribute("data-text");
  if (explicit != null) return explicit.trim();
  return (element.textContent ?? "").trim();
}

/** @internal */
export function findSelectedIndex(
  elements: ReadonlyArray<HTMLElement | null>,
  value: readonly string[],
): number | null {
  if (value.length === 0) return null;

  const index = elements.findIndex((element) => {
    const optionValue = getOptionValue(element);
    return optionValue != null && value.includes(optionValue);
  });

  return index === -1 ? null : index;
}

/** @internal */
export function findFirstEnabledIndex(elements: ReadonlyArray<HTMLElement | null>): number | null {
  const index = elements.findIndex((element) => !isDisabledOptionElement(element));
  return index === -1 ? null : index;
}

/** @internal */
export function findLastEnabledIndex(elements: ReadonlyArray<HTMLElement | null>): number | null {
  for (let index = elements.length - 1; index >= 0; index--) {
    if (!isDisabledOptionElement(elements[index] ?? null)) return index;
  }

  return null;
}

/** @internal */
export function findEnabledIndex(
  elements: ReadonlyArray<HTMLElement | null>,
  from: number,
  delta: 1 | -1,
): number | null {
  const { length } = elements;
  if (length === 0) return null;

  for (let step = 1; step <= length; step++) {
    const index = (((from + delta * step) % length) + length) % length;
    if (!isDisabledOptionElement(elements[index] ?? null)) return index;
  }

  return null;
}

/** @internal */
export interface TypeaheadItem {
  readonly label: string;
  readonly disabled?: boolean;
}

/**
 * Matches the next enabled item whose normalized label starts with `query`.
 * Repeating the same single character (e.g. `"aa"`) cycles to the next matching
 * item after `currentIndex`.
 *
 * @internal
 */
export function matchTypeaheadIndex(
  items: readonly TypeaheadItem[],
  query: string,
  currentIndex: number,
): number | null {
  const normalizedQuery = query.trim().toLowerCase();
  if (normalizedQuery.length === 0 || items.length === 0) return null;

  const isRepeatedSingleChar =
    normalizedQuery.length > 1 &&
    normalizedQuery.split("").every((char) => char === normalizedQuery[0]);

  const effectiveQuery = isRepeatedSingleChar ? (normalizedQuery[0] ?? "") : normalizedQuery;

  const startIndex =
    isRepeatedSingleChar || normalizedQuery.length === 1
      ? currentIndex >= 0
        ? (currentIndex + 1) % items.length
        : 0
      : currentIndex >= 0
        ? currentIndex
        : 0;

  for (let step = 0; step < items.length; step++) {
    const index = (startIndex + step) % items.length;
    const item = items[index];
    if (!item || item.disabled) continue;

    if (item.label.trim().toLowerCase().startsWith(effectiveQuery)) {
      return index;
    }
  }

  return null;
}

/** @internal */
export function stepTypeaheadBuffer(
  prevBuffer: string,
  key: string,
  elapsedMs: number,
  timeoutMs = 500,
): string {
  const base = elapsedMs > timeoutMs ? "" : prevBuffer;
  return base + key;
}

/**
 * Only real mouse movement should move pointer hover highlight: touch taps fire
 * compatibility mousemove after touchend, and touch scrolling fires pointermove
 * under the finger, which would leave a highlight stuck as a pressed state.
 *
 * @internal
 */
export function shouldHighlightOnPointerMove(pointerType: string): boolean {
  return pointerType === "mouse";
}

/** @internal */
export function isActivationKey(key: string): boolean {
  return key === "Enter" || key === " ";
}

/**
 * Scrolls `item` into view inside `container` along the requested axis without
 * scrolling ancestor viewports, accounting for container `scroll-padding` and
 * item `scroll-margin`.
 *
 * @internal
 */
export function scrollElementIntoContainerView(
  container: HTMLElement,
  item: HTMLElement,
  options: { readonly axis?: "vertical" | "horizontal"; readonly behavior?: ScrollBehavior } = {},
): void {
  const axis =
    options.axis ??
    (container.getAttribute("aria-orientation") === "vertical" ? "vertical" : "horizontal");

  const behavior = options.behavior ?? "smooth";

  const containerStyle = getComputedStyle(container);
  const itemStyle = getComputedStyle(item);
  const toPx = (value: string) => Number.parseFloat(value) || 0;

  if (axis === "horizontal") {
    const itemLeft = item.offsetLeft - toPx(itemStyle.scrollMarginLeft);
    const itemRight = item.offsetLeft + item.offsetWidth + toPx(itemStyle.scrollMarginRight);
    const scrollLeft = container.scrollLeft;
    const clientWidth = container.clientWidth;
    const insetLeft = toPx(containerStyle.scrollPaddingLeft);
    const insetRight = toPx(containerStyle.scrollPaddingRight);

    if (itemLeft < scrollLeft + insetLeft) {
      container.scrollTo({ left: Math.max(0, itemLeft - insetLeft), behavior });
    } else if (itemRight > scrollLeft + clientWidth - insetRight) {
      container.scrollTo({ left: itemRight - clientWidth + insetRight, behavior });
    }
  } else {
    const itemTop = item.offsetTop - toPx(itemStyle.scrollMarginTop);
    const itemBottom = item.offsetTop + item.offsetHeight + toPx(itemStyle.scrollMarginBottom);
    const scrollTop = container.scrollTop;
    const clientHeight = container.clientHeight;
    const insetTop = toPx(containerStyle.scrollPaddingTop);
    const insetBottom = toPx(containerStyle.scrollPaddingBottom);

    if (itemTop < scrollTop + insetTop) {
      container.scrollTo({ top: Math.max(0, itemTop - insetTop), behavior });
    } else if (itemBottom > scrollTop + clientHeight - insetBottom) {
      container.scrollTo({ top: itemBottom - clientHeight + insetBottom, behavior });
    }
  }
}
