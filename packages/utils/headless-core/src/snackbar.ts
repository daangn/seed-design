import type { Schedule } from "./behaviors";
import { primitive } from "./compose";

/** @internal */
export type SnackbarStrategy = "immediate" | "queued";

/**
 * `active` counts down the item's `timeout`, `paused` holds it while the user interacts, and
 * `dismissing` waits `removeDelay` for the exit before the item is removed.
 * @internal
 */
export type SnackbarPhase = "inactive" | "active" | "paused" | "dismissing";

/** @internal */
export interface SnackbarItem {
  /** @default 4000 */
  timeout?: number;
  /** @default 200 */
  removeDelay?: number;
  /** Called once when the item is removed after its exit. */
  onClose?: () => void;
  /** Overrides the primitive's `strategy` for this item. */
  strategy?: SnackbarStrategy;
}

/** @internal */
export interface SnackbarPrimitiveOptions {
  /**
   * `immediate` dismisses the current item and shows the new one next, dropping the queue. `queued`
   * shows the new item after the queued ones.
   * @default "immediate"
   */
  strategy?: SnackbarStrategy;
  /** @default true */
  pauseOnInteraction?: boolean;
}

/** @internal */
export interface SnackbarPrimitiveState<Item extends SnackbarItem = SnackbarItem> {
  phase: SnackbarPhase;
  current: Item | null;
  queue: readonly Item[];
}

/** @internal */
export interface SnackbarRegionSlotState {
  /** An item is shown, including while it exits. */
  mounted: boolean;
}

/** @internal */
export interface SnackbarRootSlotState {
  /** `active` or `paused`. */
  visible: boolean;
  dismissing: boolean;
  /** The current item's `timeout` with its default applied. */
  timeout: number;
}

const DEFAULT_TIMEOUT = 4000;
const DEFAULT_REMOVE_DELAY = 200;
const EMPTY_QUEUE: readonly never[] = [];
const NOOP = () => {};

/**
 * Builds the snackbar primitive: a queue of items shown one at a time. Timers run through
 * `schedule`, and `Item` carries whatever content each platform renders.
 * @internal
 */
export function createSnackbarPrimitive<Item extends SnackbarItem = SnackbarItem>(
  schedule: Schedule,
) {
  return primitive<SnackbarPrimitiveOptions>("snackbar")
    .use({
      name: "queue",
      state: (): SnackbarPrimitiveState<Item> => ({
        phase: "inactive",
        current: null,
        queue: EMPTY_QUEUE,
      }),
      api: () => ({}),
    })
    .define({
      api: (_uses, { options, get, set }) => {
        const transition = (from: readonly SnackbarPhase[], phase: SnackbarPhase) => {
          if (!from.includes(get().phase)) return false;
          set({ phase });
          return true;
        };

        // A timer only acts on the phase and item it was scheduled for, so a late or duplicate
        // timer never dismisses a later item or calls `onClose` twice.
        const scheduleFor = (ms: number, run: () => void) => {
          const { phase, current } = get();

          return schedule(() => {
            const state = get();
            if (state.phase === phase && state.current === current) run();
          }, ms);
        };

        return {
          push: (item: Item) => {
            const { phase, queue } = get();
            const strategy = item.strategy ?? options().strategy ?? "immediate";

            // An `inactive` snackbar still holds its queue until the next `advance` shows the head.
            if (strategy === "queued" && (phase !== "inactive" || queue.length > 0)) {
              set({ queue: [...queue, item] });
            } else if (phase === "inactive") {
              set({ phase: "active", current: item, queue: EMPTY_QUEUE });
            } else set({ phase: "dismissing", queue: [item] });
          },
          /** Holds an `active` item until `resume`. Does nothing unless `pauseOnInteraction`. */
          pause: () => (options().pauseOnInteraction ?? true) && transition(["active"], "paused"),
          /** Restarts the full `timeout` of a `paused` item. */
          resume: () => transition(["paused"], "active"),
          dismiss: () => transition(["active", "paused"], "dismissing"),
          /**
           * Starts what the current phase waits for: an `active` item dismisses after its `timeout`,
           * and a `dismissing` item calls `onClose` and is removed after its `removeDelay`. An
           * `inactive` snackbar with a queue shows the next item at once. Call after every commit
           * that changed `phase` or `current`, and call the returned function on cleanup.
           */
          advance: () => {
            const { phase, current, queue } = get();

            if (phase === "active") {
              return scheduleFor(current?.timeout ?? DEFAULT_TIMEOUT, () => {
                set({ phase: "dismissing" });
              });
            }

            if (phase === "dismissing") {
              return scheduleFor(current?.removeDelay ?? DEFAULT_REMOVE_DELAY, () => {
                current?.onClose?.();
                set({ phase: "inactive", current: null });
              });
            }

            if (phase === "inactive" && queue.length > 0) {
              const [next, ...rest] = queue;
              set({ phase: "active", current: next, queue: rest });
            }

            return NOOP;
          },
        };
      },
      slots: {
        region: (state): SnackbarRegionSlotState => ({ mounted: state.current !== null }),
        root: (state): SnackbarRootSlotState => ({
          visible: state.phase === "active" || state.phase === "paused",
          dismissing: state.phase === "dismissing",
          timeout: state.current?.timeout ?? DEFAULT_TIMEOUT,
        }),
      },
    });
}
