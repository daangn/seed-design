/**
 * Why an overlay closes, shared by every component on both platforms. Internal only: public
 * callbacks keep reporting each component's own reason values, which map onto these.
 * `programmatic` is a close without a public reason.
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
export interface DismissDetails<PublicReason extends string = string> {
  reason?: PublicReason;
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
 * Maps a public reason onto a core reason through `reasons` and judges the close with `policy`.
 * Opening and reason-less (`programmatic`) closes are always allowed.
 *
 * A reason only one component reports widens `Reason` instead of joining `DismissReason`, e.g.
 * `dismissGuard<Options, SelectReason, DismissReason | "keyboard-close">(...)`.
 * @internal
 */
export function dismissGuard<
  Options,
  PublicReason extends string,
  Reason extends string = DismissReason,
>(
  reasons: Record<PublicReason, Exclude<Reason, "programmatic">>,
  policy: DismissPolicy<Options, Reason>,
): (next: boolean, details: DismissDetails<PublicReason> | undefined, options: Options) => boolean {
  return (next, details, options) => {
    if (next || details?.reason === undefined) return true;
    return policy[reasons[details.reason]]?.(options) ?? true;
  };
}
