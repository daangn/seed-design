import { createValue } from "./behaviors";
import { primitive } from "./compose";

/** @internal */
export interface LoopScrollIndexChangeDetails {
  /** Steps from the previously settled item to the new one; positive toward later items. */
  stepDelta: number;
}

/** @internal */
export interface LoopScrollPrimitiveOptions {
  itemCount: number;
  index?: number;
  /** @default 0 */
  defaultIndex?: number;
  onIndexChange?: (index: number, details: LoopScrollIndexChangeDetails) => void;
}

/** @internal */
export interface LoopScrollPrimitiveState {
  /** As given; read the clamped index from the `root` slot. */
  index: number;
}

/** @internal */
export interface LoopScrollRootSlotState {
  /** The index rounded and clamped to the items, or `0` without items or a finite index. */
  index: number;
}

function clampIndex(index: number, itemCount: number) {
  if (!Number.isFinite(index)) return 0;
  const maxIndex = Math.max(Math.floor(itemCount) - 1, 0);
  return Math.min(Math.max(Math.round(index), 0), maxIndex);
}

/**
 * Settled index of a loop scroll. The scroll engine owns positions and motion and reports the item
 * a user interaction came to rest on.
 * @internal
 */
export const loopScrollPrimitive = /*#__PURE__*/ (() =>
  primitive<LoopScrollPrimitiveOptions>("loop-scroll")
    .use(createValue("index", { fallback: 0 }))
    .define({
      api: ({ index }) => ({
        /** User input path: a user interaction came to rest on `next`. */
        settle: index.set,
      }),
      slots: {
        root: (state, options): LoopScrollRootSlotState => ({
          index: clampIndex(state.index, options.itemCount),
        }),
      },
    }))();
