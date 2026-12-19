/** @internal */
export const DISMISSIBLE_LAYER_UPDATE_EVENT = "seed:dismissible-update";

/** @internal */
export interface CascadeDismissDetail {
  readonly dismissedParent: HTMLElement;
}

/** @internal */
export interface DismissibleLayerEntry {
  readonly node: HTMLElement;
  readonly dismiss: (detail: CascadeDismissDetail) => void;
  readonly parentNode?: HTMLElement | null;
}

/** @internal */
export interface LayerStack {
  readonly layers: DismissibleLayerEntry[];
  readonly branches: HTMLElement[];
  readonly recentlyRemoved: Set<HTMLElement>;
  addLayer(layer: DismissibleLayerEntry): void;
  removeLayer(node: HTMLElement): void;
  addBranch(node: HTMLElement): void;
  removeBranch(node: HTMLElement): void;
  isTopMost(node: HTMLElement): boolean;
  isInNestedLayer(node: HTMLElement, target: EventTarget | null): boolean;
  isInBranch(target: EventTarget | null): boolean;
  subscribe(listener: () => void, ownerDocument?: Document): () => void;
}

function nodeContains(parent: HTMLElement | null, child: EventTarget | null): boolean {
  if (!parent || !child || !(child instanceof Node)) return false;
  return parent.contains(child);
}

/** @internal */
export function createLayerStack(ownerDocument?: Document): LayerStack {
  const layers: DismissibleLayerEntry[] = [];
  const branches: HTMLElement[] = [];
  const recentlyRemoved = new Set<HTMLElement>();
  const subscribers = new Set<() => void>();

  const notify = (doc?: Document) => {
    for (const listener of subscribers) {
      listener();
    }

    const targetDoc = doc ?? ownerDocument ?? (typeof document !== "undefined" ? document : null);

    if (targetDoc) {
      targetDoc.dispatchEvent(new CustomEvent(DISMISSIBLE_LAYER_UPDATE_EVENT));
    }
  };

  const stack: LayerStack = {
    layers,
    branches,
    recentlyRemoved,

    addLayer(layer) {
      const existing = layers.findIndex((entry) => entry.node === layer.node);
      if (existing >= 0) layers.splice(existing, 1);

      layers.push(layer);
      notify(layer.node.ownerDocument);
    },

    removeLayer(node) {
      const index = layers.findIndex((entry) => entry.node === node);
      if (index < 0) return;

      // Track recently removed to prevent focus transitions during cleanup from
      // triggering parent dismissals.
      recentlyRemoved.add(node);
      queueMicrotask(() => recentlyRemoved.delete(node));

      const children = layers.filter((entry) => entry.parentNode === node);

      for (const child of children) {
        child.dismiss({ dismissedParent: node });
      }

      const freshIndex = layers.findIndex((entry) => entry.node === node);
      if (freshIndex >= 0) layers.splice(freshIndex, 1);
      notify(node.ownerDocument);
    },

    addBranch(node) {
      branches.push(node);
    },

    removeBranch(node) {
      const index = branches.indexOf(node);
      if (index >= 0) branches.splice(index, 1);
    },

    isTopMost(node) {
      return layers[layers.length - 1]?.node === node;
    },

    isInNestedLayer(node, target) {
      const index = layers.findIndex((entry) => entry.node === node);
      if (index === -1) return false;

      const nested = layers.slice(index + 1);
      if (nested.some((layer) => nodeContains(layer.node, target))) return true;
      if (recentlyRemoved.size > 0) return true;

      return false;
    },

    isInBranch(target) {
      return branches.some((branch) => nodeContains(branch, target));
    },

    subscribe(listener, doc) {
      subscribers.add(listener);
      const targetDoc = doc ?? ownerDocument ?? (typeof document !== "undefined" ? document : null);

      const handleEvent = () => listener();
      targetDoc?.addEventListener(DISMISSIBLE_LAYER_UPDATE_EVENT, handleEvent);

      return () => {
        subscribers.delete(listener);
        targetDoc?.removeEventListener(DISMISSIBLE_LAYER_UPDATE_EVENT, handleEvent);
      };
    },
  };

  return stack;
}

/** @internal */
export function listenEscapeKeydown(
  ownerDocument: Document,
  onEscapeKeyDown: (event: KeyboardEvent) => void,
): () => void {
  const handleKeyDown = (event: KeyboardEvent) => {
    if (event.key === "Escape") {
      onEscapeKeyDown(event);
    }
  };

  ownerDocument.addEventListener("keydown", handleKeyDown);
  return () => ownerDocument.removeEventListener("keydown", handleKeyDown);
}

/** @internal */
export type PointerDownOutsidePressBehavior = "eager" | "confirm" | "drag";

/** @internal */
export interface ListenPointerDownOutsideOptions {
  readonly stack: LayerStack;
  readonly enabled?: boolean;
  readonly exclude?: (target: HTMLElement) => boolean;
  readonly pressBehavior?: PointerDownOutsidePressBehavior;
  readonly onPressOutside: (event: PointerEvent | TouchEvent) => void;
}

/** @internal */
export interface PointerDownOutsideController {
  readonly cleanup: () => void;
  readonly markPointerInsideTree: () => void;
  readonly markTouchInsideTree: () => void;
}

interface TouchDragState {
  startX: number;
  startY: number;
  dismissOnTouchEnd: boolean;
  startedOnExcluded: boolean;
}

/** @internal */
export function listenPointerDownOutside(
  node: HTMLElement | null,
  options: ListenPointerDownOutsideOptions,
): PointerDownOutsideController {
  const noop = () => {};

  if (!node || options.enabled === false) {
    return { cleanup: noop, markPointerInsideTree: noop, markTouchInsideTree: noop };
  }

  const { stack, exclude, onPressOutside } = options;
  const pressBehavior = options.pressBehavior ?? "confirm";
  const ownerDocument = node.ownerDocument ?? document;
  const ownerWindow = ownerDocument.defaultView ?? window;

  let isPointerInsideTree = false;
  let isTouchInsideTree = false;
  let handleClick: () => void = noop;
  let touchState: TouchDragState | null = null;
  let suppressPointer = false;
  let suppressTimer: ReturnType<typeof setTimeout> | undefined;

  const isOutsideLayer = (target: HTMLElement): boolean => {
    if (node.contains(target)) return false;
    if (!stack.isTopMost(node)) return false;
    if (stack.isInBranch(target)) return false;
    if (stack.isInNestedLayer(node, target)) return false;
    return true;
  };

  const isOutsideTarget = (target: HTMLElement): boolean => {
    if (!isOutsideLayer(target)) return false;
    if (exclude?.(target)) return false;
    return true;
  };

  const deferToClick = (fn: () => void) => {
    ownerDocument.removeEventListener("click", handleClick);
    handleClick = fn;
    ownerDocument.addEventListener("click", handleClick, { once: true });
  };

  const handlePointerDown = (event: PointerEvent) => {
    const target = event.target instanceof HTMLElement ? event.target : null;

    if (target && !isPointerInsideTree) {
      if (!isOutsideTarget(target)) {
        isPointerInsideTree = false;
        return;
      }

      if (pressBehavior === "drag" && suppressPointer) {
        isPointerInsideTree = false;
        return;
      }

      const dispatch = () => onPressOutside(event);

      if (pressBehavior === "confirm") {
        deferToClick(dispatch);
      } else if (pressBehavior === "drag") {
        if (event.pointerType === "touch") {
          isPointerInsideTree = false;
          return;
        }

        dispatch();
      } else if (event.pointerType === "touch") {
        deferToClick(dispatch);
      } else {
        dispatch();
      }
    } else {
      ownerDocument.removeEventListener("click", handleClick);
    }

    isPointerInsideTree = false;
  };

  const handleTouchStartCapture = () => {
    isTouchInsideTree = true;
  };

  const handleTouchStart = (event: TouchEvent) => {
    if (pressBehavior !== "drag") return;

    if (isTouchInsideTree) {
      isTouchInsideTree = false;
      return;
    }

    const target = event.target instanceof HTMLElement ? event.target : null;
    if (!target || !isOutsideLayer(target)) return;

    const touch = event.touches[0];
    if (!touch) return;

    touchState = {
      startX: touch.clientX,
      startY: touch.clientY,
      dismissOnTouchEnd: false,
      startedOnExcluded: Boolean(exclude?.(target)),
    };

    suppressPointer = true;
    clearTimeout(suppressTimer);

    suppressTimer = setTimeout(() => {
      suppressPointer = false;
      if (touchState) touchState.dismissOnTouchEnd = false;
    }, 1000);
  };

  const handleTouchMove = (event: TouchEvent) => {
    if (pressBehavior !== "drag" || !touchState) return;

    const target = event.target instanceof HTMLElement ? event.target : null;
    if (target && node.contains(target)) return;

    const touch = event.touches[0];
    if (!touch) return;

    const deltaX = Math.abs(touch.clientX - touchState.startX);
    const deltaY = Math.abs(touch.clientY - touchState.startY);
    const distance = Math.sqrt(deltaX * deltaX + deltaY * deltaY);

    if (distance > 5) {
      touchState.dismissOnTouchEnd = true;
    }

    if (distance > 10) {
      onPressOutside(event);
      clearTimeout(suppressTimer);

      suppressTimer = setTimeout(() => {
        suppressPointer = false;
      }, 1000);

      touchState = null;
    }
  };

  const handleTouchEnd = () => {
    if (pressBehavior !== "drag" || !touchState) return;

    if (touchState.dismissOnTouchEnd) {
      onPressOutside(new PointerEvent("pointerdown"));
      clearTimeout(suppressTimer);

      suppressTimer = setTimeout(() => {
        suppressPointer = false;
      }, 1000);
    } else if (!touchState.startedOnExcluded) {
      suppressPointer = false;
      clearTimeout(suppressTimer);
      deferToClick(() => onPressOutside(new PointerEvent("pointerdown")));
    } else {
      suppressPointer = false;
      clearTimeout(suppressTimer);
    }

    touchState = null;
  };

  // Defer listener attachment by a macrotask so the opening pointerdown does not
  // immediately dismiss the newly mounted layer.
  const timerId = ownerWindow.setTimeout(() => {
    ownerDocument.addEventListener("pointerdown", handlePointerDown);

    if (pressBehavior === "drag") {
      ownerDocument.addEventListener("touchstart", handleTouchStart);
      ownerDocument.addEventListener("touchmove", handleTouchMove);
      ownerDocument.addEventListener("touchend", handleTouchEnd);
    }
  }, 0);

  if (pressBehavior === "drag") {
    node.addEventListener("touchstart", handleTouchStartCapture, true);
  }

  return {
    markPointerInsideTree() {
      isPointerInsideTree = true;
    },
    markTouchInsideTree() {
      isTouchInsideTree = true;
    },
    cleanup() {
      ownerWindow.clearTimeout(timerId);
      clearTimeout(suppressTimer);
      ownerDocument.removeEventListener("pointerdown", handlePointerDown);
      ownerDocument.removeEventListener("click", handleClick);
      ownerDocument.removeEventListener("touchstart", handleTouchStart);
      ownerDocument.removeEventListener("touchmove", handleTouchMove);
      ownerDocument.removeEventListener("touchend", handleTouchEnd);
      node.removeEventListener("touchstart", handleTouchStartCapture, true);
      touchState = null;
      suppressPointer = false;
    },
  };
}

/** @internal */
export interface ListenFocusOutsideOptions {
  readonly stack: LayerStack;
  readonly enabled?: boolean;
  readonly exclude?: (target: HTMLElement) => boolean;
  readonly onFocusOutside: (event: FocusEvent) => void;
}

/** @internal */
export interface FocusOutsideController {
  readonly cleanup: () => void;
  readonly markFocusInsideTree: () => void;
  readonly clearFocusInsideTree: () => void;
}

/** @internal */
export function listenFocusOutside(
  node: HTMLElement | null,
  options: ListenFocusOutsideOptions,
): FocusOutsideController {
  const noop = () => {};

  if (!node || options.enabled === false) {
    return { cleanup: noop, markFocusInsideTree: noop, clearFocusInsideTree: noop };
  }

  const { stack, exclude, onFocusOutside } = options;
  const ownerDocument = node.ownerDocument ?? document;
  let isFocusInsideTree = false;

  const handleFocusIn = (event: FocusEvent) => {
    const target = event.target;

    if (target && !isFocusInsideTree) {
      if (target instanceof Node && node.contains(target)) return;
      if (stack.isInBranch(target)) return;
      if (stack.isInNestedLayer(node, target)) return;
      if (target instanceof HTMLElement && exclude?.(target)) return;
      onFocusOutside(event);
    }
  };

  ownerDocument.addEventListener("focusin", handleFocusIn);

  return {
    markFocusInsideTree() {
      isFocusInsideTree = true;
    },
    clearFocusInsideTree() {
      isFocusInsideTree = false;
    },
    cleanup() {
      ownerDocument.removeEventListener("focusin", handleFocusIn);
      isFocusInsideTree = false;
    },
  };
}
