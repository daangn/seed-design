import type { Behavior } from "../compose";

export type PresencePhase = "entering" | "entered" | "leaving" | "left";

/** Runs `callback` after `ms` and returns a function that cancels it. */
export type Schedule = (callback: () => void, ms: number) => () => void;

export interface PresenceConfig {
  /** Settles the exit this long after `scheduleExitFallback` when no exit end signal arrives. */
  exitFallbackMs: number;
  schedule: Schedule;
}

export interface PresenceState {
  mounted: boolean;
  phase: PresencePhase;
  openEpoch: number;
}

export interface PresenceApi {
  /**
   * Reports that the enter or exit animation of `epoch` ended: `entering` becomes `entered`, and
   * `leaving` becomes `left` and unmounts. Ignored when `epoch` is not the current `openEpoch`.
   */
  settle: (epoch: number) => boolean;
  /** Unmounts without waiting for the exit animation. Returns `false` while open. */
  unmount: () => boolean;
  /**
   * Settles the current exit after `exitFallbackMs` unless it settles first. Call after commit while
   * `leaving` and call the returned function on cleanup. Does nothing without a config.
   */
  scheduleExitFallback: () => () => void;
}

const NOOP = () => {};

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
    derive: (previous, next) => {
      if (!previous[of] && next[of]) {
        return { mounted: true, phase: "entering", openEpoch: previous.openEpoch + 1 };
      }

      if (previous[of] && !next[of]) return { phase: "leaving" };
      return undefined;
    },
    api: (context) => {
      // `Of` is generic, so TypeScript cannot rule out `of === "phase"` and narrows `phase` to `never`.
      const set = (patch: Partial<PresenceState>) =>
        context.set(patch as Partial<Record<Of, boolean> & PresenceState>);

      const settle = (epoch: number) => {
        const { phase, openEpoch } = context.get();
        if (epoch !== openEpoch) return false;

        if (phase === "entering") set({ phase: "entered" });
        else if (phase === "leaving") set({ phase: "left", mounted: false });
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
        scheduleExitFallback: () => {
          const { phase, openEpoch } = context.get();
          if (!config || phase !== "leaving") return NOOP;

          return config.schedule(() => {
            settle(openEpoch);
          }, config.exitFallbackMs);
        },
      };
    },
  };
}
