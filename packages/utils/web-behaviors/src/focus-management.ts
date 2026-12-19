const FOCUSABLE_SELECTOR = [
  "a[href]",
  "area[href]",
  "button",
  "input:not([type='hidden'])",
  "select",
  "textarea",
  "iframe",
  "object",
  "embed",
  "audio[controls]",
  "video[controls]",
  "[contenteditable]:not([contenteditable='false'])",
  "[tabindex]",
  "details > summary:first-of-type",
].join(",");

function isElementHiddenOrInert(element: HTMLElement): boolean {
  if (element.hasAttribute("hidden") || element.hasAttribute("inert")) return true;
  if (element.closest("[hidden],[inert]")) return true;
  if ("disabled" in element && element.disabled === true) return true;

  const style =
    typeof window !== "undefined" && typeof window.getComputedStyle === "function"
      ? window.getComputedStyle(element)
      : null;

  if (style && (style.display === "none" || style.visibility === "hidden")) return true;

  return false;
}

/** @internal */
export function getFocusableElements(container: ParentNode | null): HTMLElement[] {
  if (!container) return [];

  return Array.from(container.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)).filter(
    (element) => !isElementHiddenOrInert(element),
  );
}

/** @internal */
export function getTabbableElements(container: ParentNode | null): HTMLElement[] {
  return getFocusableElements(container).filter((element) => {
    const tabIndexAttr = element.getAttribute("tabindex");

    if (tabIndexAttr !== null) {
      const parsed = Number.parseInt(tabIndexAttr, 10);
      if (Number.isNaN(parsed) || parsed < 0) return false;
    }

    return element.tabIndex >= 0;
  });
}

/** @internal */
export function getFirstTabbableElement(container: ParentNode | null): HTMLElement | null {
  return getTabbableElements(container)[0] ?? null;
}

/** @internal */
export function captureFocusRestore(
  ownerDocument?: Document,
  options?: { readonly preventScroll?: boolean },
): () => void {
  const doc = ownerDocument ?? (typeof document !== "undefined" ? document : null);
  const previouslyFocused = doc?.activeElement instanceof HTMLElement ? doc.activeElement : null;

  return () => {
    if (!previouslyFocused || !previouslyFocused.isConnected) return;
    if (isElementHiddenOrInert(previouslyFocused)) return;

    previouslyFocused.focus({ preventScroll: options?.preventScroll });
  };
}

/**
 * Checks whether `target` is inside `root`, traversing ShadowRoot host boundaries.
 *
 * @internal
 */
export function containsComposedTarget(root: Node | null, target: EventTarget | null): boolean {
  if (!root || !target || !(target instanceof Node)) return false;

  let current: Node | null = target;

  while (current) {
    if (current === root || root.contains(current)) return true;

    const rootNode = current.getRootNode();

    if (typeof ShadowRoot !== "undefined" && rootNode instanceof ShadowRoot) {
      current = rootNode.host;
      continue;
    }

    break;
  }

  return false;
}
