import type { Behavior } from "../compose";

/** @internal */
export type PresencePhase = "entering" | "entered" | "leaving" | "left";

/**
 * Runs `callback` after `ms` and returns a function that cancels it.
 * @internal
 */
export type Schedule = (callback: () => void, ms: number) => () => void;

/** @internal */
export interface PresenceConfig {
  /**
   * Settles the exit this long after `scheduleExitFallback` when no exit end signal arrives. Without
   * it, `scheduleExitFallback` needs an explicit `ms`.
   */
  exitFallbackMs?: number;
  schedule: Schedule;
}

/** @internal */
export interface PresenceState {
  mounted: boolean;
  phase: PresencePhase;
  openEpoch: number;
}

/** @internal */
export interface PresenceApi {
  /**
   * Reports that the enter or exit animation of `epoch` ended: `entering` becomes `entered`, and
   * `leaving` becomes `left` and unmounts. Ignored when `epoch` is not the current `openEpoch`. Call
   * only for a phase that has been rendered: a settle for an unrendered pending change is kept even if
   * the controlled owner rejects that change.
   */
  settle: (epoch: number) => boolean;
  /** Unmounts without waiting for the exit animation. Returns `false` while open. */
  unmount: () => boolean;
  /**
   * Settles the current exit after `ms` (default `exitFallbackMs`) unless it settles first. Call after
   * commit while `leaving` and call the returned function on cleanup. Does nothing without a config
   * or a wait time.
   */
  scheduleExitFallback: (ms?: number) => () => void;
}

const NOOP = () => {};

/** @internal */
export function createPresence<Of extends string>(
  of: Of,
  config?: PresenceConfig,
): Behavior<unknown, Record<Of, boolean>, PresenceState, PresenceApi, undefined, "presence"> {
  return {
    name: "presence",
    state: (_options, base) => ({
      mounted: base[of],
      phase: base[of] ? "entering" : "left",
      openEpoch: 0,
    }),
    // The kernel re-derives a controlled change on every read until `syncControlled`, so a phase that
    // already moved past the edge (a settle before sync) must not restart it.
    derive: (previous, next) => {
      const opening = next.phase === "entering" || next.phase === "entered";

      if (!previous[of] && next[of] && !opening) {
        return { mounted: true, phase: "entering", openEpoch: previous.openEpoch + 1 };
      }

      if (previous[of] && !next[of] && opening) return { phase: "leaving" };
      return undefined;
    },
    api: (context) => {
      // `Of` is generic, so TypeScript cannot rule out `of === "phase"` and narrows `phase` to `never`.
      const set = (patch: Partial<PresenceState>) =>
        context.set(patch as Partial<Record<Of, boolean> & PresenceState>);

      const settle = (epoch: number) => {
        const { phase, openEpoch } = context.get();
        if (epoch !== openEpoch) return false;

        // Writes `openEpoch` too because it may exist only as a derived value before `syncControlled`.
        if (phase === "entering") set({ phase: "entered", mounted: true, openEpoch });
        else if (phase === "leaving") set({ phase: "left", mounted: false, openEpoch });
        else return false;

        return true;
      };

      return {
        settle,
        unmount: () => {
          if (context.get()[of]) return false;
          set({ phase: "left", mounted: false });
          return true;
        },
        scheduleExitFallback: (ms = config?.exitFallbackMs) => {
          const { phase, openEpoch } = context.get();
          if (!config || ms === undefined || phase !== "leaving") return NOOP;

          return config.schedule(() => {
            settle(openEpoch);
          }, ms);
        },
      };
    },
  };
}
