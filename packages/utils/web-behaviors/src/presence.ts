/** @internal */
export type PresenceState = "mounted" | "unmountSuspended" | "unmounted";

/** @internal */
export type PresenceEvent = "MOUNT" | "UNMOUNT" | "ANIMATION_OUT" | "ANIMATION_END";

/** @internal */
export function stepPresenceState(state: PresenceState, event: PresenceEvent): PresenceState {
  switch (state) {
    case "mounted":
      if (event === "UNMOUNT") return "unmounted";
      if (event === "ANIMATION_OUT") return "unmountSuspended";
      return state;
    case "unmountSuspended":
      if (event === "MOUNT") return "mounted";
      if (event === "ANIMATION_END") return "unmounted";
      return state;
    case "unmounted":
      if (event === "MOUNT") return "mounted";
      return state;
  }
}

/** @internal */
export function getElementAnimationName(styles: CSSStyleDeclaration | null): string {
  return styles?.animationName || "none";
}

/** @internal */
export interface ObservePresenceAnimationHandlers {
  readonly onAnimationStart?: (animationName: string) => void;
  readonly onAnimationEnd?: (animationName: string) => void;
}

/** @internal */
export function observePresenceAnimation(
  node: HTMLElement | null,
  handlers: ObservePresenceAnimationHandlers,
): () => void {
  if (!node) return () => {};

  const handleStart = (event: AnimationEvent) => {
    if (event.target !== node) return;
    handlers.onAnimationStart?.(event.animationName);
  };

  const handleEnd = (event: AnimationEvent) => {
    if (event.target !== node) return;
    handlers.onAnimationEnd?.(event.animationName);
  };

  node.addEventListener("animationstart", handleStart);
  node.addEventListener("animationend", handleEnd);
  node.addEventListener("animationcancel", handleEnd);

  return () => {
    node.removeEventListener("animationstart", handleStart);
    node.removeEventListener("animationend", handleEnd);
    node.removeEventListener("animationcancel", handleEnd);
  };
}
