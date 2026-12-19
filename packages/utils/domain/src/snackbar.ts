/** @internal */
export type SnackbarStrategy = "immediate" | "queued";

/** @internal */
export type SnackbarPhase = "inactive" | "active" | "persist" | "paused" | "dismissing";

/** @internal */
export interface SnackbarState<TItem> {
  readonly phase: SnackbarPhase;
  readonly current: TItem | null;
  readonly queue: readonly TItem[];
}

/** @internal */
export type SnackbarEvent<TItem> =
  | { readonly type: "enqueue"; readonly item: TItem; readonly strategy?: SnackbarStrategy }
  | { readonly type: "pause"; readonly enabled?: boolean }
  | { readonly type: "resume" }
  | { readonly type: "dismiss" }
  | { readonly type: "removeComplete" };

/** @internal */
export function createInitialSnackbarState<TItem>(): SnackbarState<TItem> {
  return {
    phase: "inactive",
    current: null,
    queue: [],
  };
}

/**
 * Pure state machine for snackbar lifecycle transitions.
 * - `"immediate"` transitions an active/paused/persist snackbar through `"dismissing"`
 *   with the incoming item queued as the sole replacement.
 * - `"queued"` appends incoming items FIFO and promotes the head on `"removeComplete"`.
 *
 * @internal
 */
export function stepSnackbar<TItem>(
  state: SnackbarState<TItem>,
  event: SnackbarEvent<TItem>,
): SnackbarState<TItem> {
  switch (event.type) {
    case "enqueue": {
      const strategy = event.strategy ?? "immediate";

      if (strategy === "immediate") {
        if (state.phase === "inactive") {
          return { phase: "active", current: event.item, queue: [] };
        }

        if (state.phase === "dismissing") {
          return { ...state, queue: [event.item] };
        }

        return { ...state, phase: "dismissing", queue: [event.item] };
      }

      if (state.phase === "inactive") {
        return { phase: "active", current: event.item, queue: [] };
      }

      return { ...state, queue: [...state.queue, event.item] };
    }

    case "pause": {
      if (event.enabled === false) return state;
      if (state.phase !== "active") return state;
      return { ...state, phase: "paused" };
    }

    case "resume": {
      if (state.phase !== "paused" && state.phase !== "persist") return state;
      return { ...state, phase: "active" };
    }

    case "dismiss": {
      if (state.phase === "active" || state.phase === "paused" || state.phase === "persist") {
        return { ...state, phase: "dismissing" };
      }

      return state;
    }

    case "removeComplete": {
      if (state.phase !== "dismissing") return state;

      if (state.queue.length === 0) {
        return { phase: "inactive", current: null, queue: [] };
      }

      const [next, ...rest] = state.queue;
      return { phase: "active", current: next ?? null, queue: rest };
    }
  }
}
