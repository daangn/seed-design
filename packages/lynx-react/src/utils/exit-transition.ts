import type { LynxViewProps } from "../types";

/** @internal */
export type TransitionEndHandler = NonNullable<LynxViewProps["bindtransitionend"]>;

/**
 * Whether the event is the opacity exit transition of the element that handles it, not of a descendant.
 * @internal
 */
export function hasExitTransition(event: Parameters<TransitionEndHandler>[0]): boolean {
  if (event.target.uid !== event.currentTarget.uid) return false;

  return (
    event.params.animation_type === "transition-opacity" ||
    event.params.animation_name === "opacity"
  );
}
