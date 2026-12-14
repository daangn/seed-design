/**
 * Why an overlay closes, shared by every component. Platform packages map their public reason
 * values onto these at their boundary. `programmatic` is a close without a reason.
 * @internal
 */
export type DismissReason =
  | "trigger"
  | "close-button"
  | "outside-press"
  | "focus-out"
  | "escape"
  | "back"
  | "cascade"
  | "item-select"
  | "drag"
  | "programmatic";

/** @internal */
export interface DismissDetails<Reason extends string = DismissReason> {
  reason?: Reason;
}

/**
 * Whether a close with each reason is allowed. Reasons left out are allowed, and `programmatic`
 * closes cannot be blocked.
 * @internal
 */
export type DismissPolicy<Options, Reason extends string = DismissReason> = {
  [R in Exclude<Reason, "programmatic">]?: (options: Options) => boolean;
};

/**
 * Judges a close by its reason with `policy`. Opening and reason-less closes are always allowed.
 *
 * A reason only one component reports widens `Reason` instead of joining `DismissReason`, e.g.
 * `dismissGuard<Options, DismissReason | "handle-press">(...)`.
 * @internal
 */
export function dismissGuard<Options, Reason extends string = DismissReason>(
  policy: DismissPolicy<Options, Reason>,
): (next: boolean, details: DismissDetails<Reason> | undefined, options: Options) => boolean {
  return (next, details, options) => {
    if (next || details?.reason === undefined) return true;
    return policy[details.reason as Exclude<Reason, "programmatic">]?.(options) ?? true;
  };
}
