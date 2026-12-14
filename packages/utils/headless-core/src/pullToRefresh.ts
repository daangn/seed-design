import { createValue } from "./behaviors";
import { primitive } from "./compose";
import type { PullState } from "./pull";

/** @internal */
export interface PullToRefreshPrimitiveOptions {
  disabled?: boolean;
}

/** @internal */
export interface PullToRefreshPrimitiveState {
  /** Mirrors `PullSession.state`, which only the pull session changes. */
  phase: PullState;
}

/** @internal */
export interface PullToRefreshSlotState {
  phase: PullState;
  /** The finger holds the pull: `pulling` or `ready`. */
  dragging: boolean;
  /** The refresh runs: `loading`. */
  loading: boolean;
  disabled: boolean;
}

const slotState = (
  state: PullToRefreshPrimitiveState,
  options: PullToRefreshPrimitiveOptions,
): PullToRefreshSlotState => ({
  phase: state.phase,
  dragging: state.phase === "pulling" || state.phase === "ready",
  loading: state.phase === "loading",
  disabled: options.disabled ?? false,
});

/**
 * Progress the indicator shows on a 0–100 scale, or `undefined` for an indeterminate indicator
 * while the refresh runs.
 * @internal
 */
export function pullIndicatorValue(
  phase: PullState,
  displacementRatio: number,
): number | undefined {
  return phase === "loading" ? undefined : displacementRatio * 100;
}

/**
 * The pull session (`stepPull`) decides every transition and may run on another thread, so the
 * primitive only mirrors its `state` effects for rendering.
 * @internal
 */
export const pullToRefreshPrimitive = /*#__PURE__*/ (() =>
  primitive<PullToRefreshPrimitiveOptions>("pull-to-refresh")
    .use(
      createValue<"phase", PullToRefreshPrimitiveOptions, PullState>("phase", {
        value: () => undefined,
        defaultValue: () => undefined,
        onChange: () => undefined,
        fallback: "idle",
      }),
    )
    .define({
      api: ({ phase }) => ({
        /** Driver path: call with every `state` effect of `stepPull`. */
        syncPhase: phase.set,
      }),
      slots: { root: slotState, indicator: slotState, content: slotState },
    }))();
