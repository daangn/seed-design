import type { Behavior } from "../compose";

export interface PresenceState {
  mounted: boolean;
  openEpoch: number;
}

export interface PresenceApi {
  unmount: () => boolean;
}

export function createPresence<Of extends string>(
  of: Of,
): Behavior<unknown, Record<Of, boolean>, PresenceState, PresenceApi, undefined, "presence"> {
  return {
    name: "presence",
    state: (_options, base) => ({ mounted: base[of], openEpoch: 0 }),
    derive: (previous, next) =>
      !previous[of] && next[of] ? { mounted: true, openEpoch: previous.openEpoch + 1 } : undefined,
    api: (context) => ({
      unmount: () => {
        if (context.get()[of]) return false;
        const patch: Partial<Record<Of, boolean> & PresenceState> = {};
        patch.mounted = false;
        context.set(patch);
        return true;
      },
    }),
  };
}
