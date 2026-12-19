// Portions derived from adobe/react-spectrum (Apache-2.0)

/** @internal */
export function isScrollable(node: Element | null, checkForOverflow?: boolean): boolean {
  if (!node) return false;

  const style = window.getComputedStyle(node);
  let scrollable = /(auto|scroll)/.test(style.overflow + style.overflowX + style.overflowY);

  if (scrollable && checkForOverflow) {
    scrollable = node.scrollHeight !== node.clientHeight || node.scrollWidth !== node.clientWidth;
  }

  return scrollable;
}

/** @internal */
export function getScrollParent(node: Element, checkForOverflow?: boolean): Element {
  let scrollableNode: Element | null = node;

  if (isScrollable(scrollableNode, checkForOverflow)) {
    scrollableNode = scrollableNode.parentElement;
  }

  while (scrollableNode && !isScrollable(scrollableNode, checkForOverflow)) {
    scrollableNode = scrollableNode.parentElement;
  }

  return scrollableNode || document.scrollingElement || document.documentElement;
}

/** @internal */
export function isIOS(): boolean {
  if (typeof window === "undefined" || typeof navigator === "undefined") return false;

  const isIPhone = /iPhone/i.test(navigator.platform);

  const isIPad =
    /iPad/i.test(navigator.platform) ||
    (/Mac/i.test(navigator.platform) && navigator.maxTouchPoints > 1);

  return isIPhone || isIPad;
}

type ScrollLockStyleKey = "scrollbarGutter" | "paddingRight" | "overflow";

function setElementStyle(element: HTMLElement, key: ScrollLockStyleKey, value: string): () => void {
  const prev = element.style[key];
  element.style[key] = value;

  return () => {
    element.style[key] = prev;
  };
}

function lockScrollStandard(doc: Document): () => void {
  const root = doc.documentElement;
  const win = doc.defaultView ?? window;
  const scrollbarWidth = win.innerWidth - root.clientWidth;
  const cleanups: Array<() => void> = [];

  if (scrollbarWidth > 0) {
    cleanups.push(
      "scrollbarGutter" in root.style
        ? setElementStyle(root, "scrollbarGutter", "stable")
        : setElementStyle(root, "paddingRight", `${scrollbarWidth}px`),
    );
  }

  cleanups.push(setElementStyle(root, "overflow", "hidden"));

  return () => {
    for (let i = cleanups.length - 1; i >= 0; i--) {
      cleanups[i]?.();
    }
  };
}

function lockScrollMobileSafari(doc: Document): () => void {
  const root = doc.documentElement;
  const restoreOverflow = setElementStyle(root, "overflow", "hidden");

  let scrollable: Element | undefined;
  let allowTouchMove = false;

  const onTouchStart = (event: TouchEvent) => {
    const target = event.target;
    if (!(target instanceof Element)) return;

    scrollable = isScrollable(target) ? target : getScrollParent(target, true);
    allowTouchMove = false;

    const selection = target.ownerDocument.defaultView?.getSelection();

    if (selection && !selection.isCollapsed && selection.containsNode(target, true)) {
      allowTouchMove = true;
    }

    if (event.composedPath().some((el) => el instanceof HTMLInputElement && el.type === "range")) {
      allowTouchMove = true;
    }

    if (
      (target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement) &&
      target.selectionStart != null &&
      target.selectionEnd != null &&
      target.selectionStart < target.selectionEnd &&
      target.ownerDocument.activeElement === target
    ) {
      allowTouchMove = true;
    }
  };

  const onTouchMove = (event: TouchEvent) => {
    if (event.touches.length === 2 || allowTouchMove) return;

    if (!scrollable || scrollable === root || scrollable === doc.body) {
      event.preventDefault();
      return;
    }

    if (
      scrollable.scrollHeight === scrollable.clientHeight &&
      scrollable.scrollWidth === scrollable.clientWidth
    ) {
      event.preventDefault();
    }
  };

  doc.addEventListener("touchstart", onTouchStart, { passive: false, capture: true });
  doc.addEventListener("touchmove", onTouchMove, { passive: false, capture: true });

  return () => {
    doc.removeEventListener("touchstart", onTouchStart, { capture: true });
    doc.removeEventListener("touchmove", onTouchMove, { capture: true });
    restoreOverflow();
  };
}

interface DocumentLockEntry {
  count: number;
  restore: (() => void) | null;
}

const activeDocumentLocks = new WeakMap<Document, DocumentLockEntry>();

/** @internal */
export interface LockScrollOptions {
  readonly isDisabled?: boolean;
  readonly document?: Document;
}

/**
 * Reference-counted document scroll lock. Nested callers share one lock per
 * document; styles and listeners are restored only when the last unlock runs.
 *
 * @internal
 */
export function lockScroll(options: LockScrollOptions = {}): () => void {
  if (options.isDisabled) return () => {};

  const doc = options.document ?? (typeof document !== "undefined" ? document : null);
  if (!doc) return () => {};

  let entry = activeDocumentLocks.get(doc);

  if (!entry) {
    entry = { count: 0, restore: null };
    activeDocumentLocks.set(doc, entry);
  }

  entry.count++;

  if (entry.count === 1) {
    entry.restore = isIOS() ? lockScrollMobileSafari(doc) : lockScrollStandard(doc);
  }

  let released = false;

  return () => {
    if (released) return;
    released = true;

    const current = activeDocumentLocks.get(doc);
    if (!current) return;

    current.count = Math.max(0, current.count - 1);

    if (current.count === 0) {
      current.restore?.();
      current.restore = null;
      activeDocumentLocks.delete(doc);
    }
  };
}
