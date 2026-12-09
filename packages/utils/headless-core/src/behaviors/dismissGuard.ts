export interface DismissDetails {
  reason?: string;
}

const OUTSIDE_REASONS: ReadonlyArray<string | undefined> = ["interactOutside", "focusOut"];

export function dismissGuard<Options>(policy: {
  outside?: (options: Options) => boolean;
  escape?: (options: Options) => boolean;
}): (next: boolean, details: DismissDetails | undefined, options: Options) => boolean {
  return (next, details, options) => {
    if (next) return true;
    const reason = details?.reason;
    if (OUTSIDE_REASONS.includes(reason)) return policy.outside?.(options) ?? true;
    if (reason === "escapeKeyDown") return policy.escape?.(options) ?? true;
    return true;
  };
}
