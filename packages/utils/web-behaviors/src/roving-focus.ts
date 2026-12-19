/** @internal */
export type RovingOrientation = "horizontal" | "vertical" | "both";

/** @internal */
export type RovingDirection = "ltr" | "rtl";

/** @internal */
export type RovingAction = "prev" | "next" | "first" | "last";

/** @internal */
export interface StepRovingOptions {
  readonly loop?: boolean;
}

/** @internal */
export function isElementDisabled(element: Element): boolean {
  if (element.hasAttribute("disabled")) return true;
  if (element.getAttribute("aria-disabled") === "true") return true;
  if (element.hasAttribute("hidden")) return true;
  if ("disabled" in element && element.disabled === true) return true;
  return false;
}

function escapeAttributeValue(value: string): string {
  if (typeof CSS !== "undefined" && typeof CSS.escape === "function") {
    return CSS.escape(value);
  }

  return value.replaceAll("\\", "\\\\").replaceAll('"', '\\"');
}

/** @internal */
export function queryOwnedEnabledElements(
  container: ParentNode | null,
  ownerId?: string,
): HTMLElement[] {
  if (!container) return [];

  const selector =
    ownerId != null
      ? `[data-ownedby="${escapeAttributeValue(ownerId)}"][data-value]`
      : "[data-value]";

  return Array.from(container.querySelectorAll<HTMLElement>(selector)).filter(
    (element) => !isElementDisabled(element),
  );
}

/** @internal */
export function getEnabledElementValues(container: ParentNode | null, ownerId?: string): string[] {
  return queryOwnedEnabledElements(container, ownerId)
    .map((element) => element.getAttribute("data-value"))
    .filter((value): value is string => value != null && value.length > 0);
}

/** @internal */
export function findOwnedElementByValue(
  container: ParentNode | null,
  value: string,
  ownerId?: string,
): HTMLElement | null {
  return (
    queryOwnedEnabledElements(container, ownerId).find(
      (element) => element.getAttribute("data-value") === value,
    ) ?? null
  );
}

/** @internal */
export function resolveRovingDirection(
  key: string,
  orientation: RovingOrientation,
  dir: RovingDirection = "ltr",
): RovingAction | null {
  switch (key) {
    case "Home":
      return "first";
    case "End":
      return "last";
    case "ArrowLeft":
      if (orientation === "vertical") return null;
      return dir === "rtl" ? "next" : "prev";
    case "ArrowRight":
      if (orientation === "vertical") return null;
      return dir === "rtl" ? "prev" : "next";
    case "ArrowUp":
      return orientation === "horizontal" ? null : "prev";
    case "ArrowDown":
      return orientation === "horizontal" ? null : "next";
    default:
      return null;
  }
}

/** @internal */
export function stepRovingIndex(
  currentIndex: number,
  length: number,
  delta: 1 | -1,
  options?: StepRovingOptions,
): number {
  if (length <= 0) return -1;

  const loop = options?.loop ?? true;
  const nextIndex = currentIndex + delta;

  if (loop) {
    return ((nextIndex % length) + length) % length;
  }

  return Math.max(0, Math.min(length - 1, nextIndex));
}

/** @internal */
export function stepRovingValue(
  values: readonly string[],
  currentValue: string | null | undefined,
  action: RovingAction,
  options?: StepRovingOptions,
): string | null {
  if (values.length === 0) return null;

  switch (action) {
    case "first":
      return values[0] ?? null;
    case "last":
      return values[values.length - 1] ?? null;
    case "prev":
    case "next": {
      if (currentValue == null) return null;
      const currentIndex = values.indexOf(currentValue);
      if (currentIndex === -1) return null;

      const nextIndex = stepRovingIndex(
        currentIndex,
        values.length,
        action === "next" ? 1 : -1,
        options,
      );

      return values[nextIndex] ?? null;
    }
  }
}

/** @internal */
export function focusRovingElement(
  element: HTMLElement | null,
  options?: { readonly preventScroll?: boolean; readonly focusVisible?: boolean },
): void {
  if (!element) return;

  const focusOptions: FocusOptions & { focusVisible?: boolean } = {};
  if (options?.preventScroll !== undefined) focusOptions.preventScroll = options.preventScroll;
  if (options?.focusVisible !== undefined) focusOptions.focusVisible = options.focusVisible;

  element.focus(focusOptions);
}
