// Shared module: main thread functions import it with `with { runtime: "shared" }`, so it must not
// use main-thread-only APIs or module-level state.

/** @internal */
export interface SortRect {
  left: number;
  top: number;
  width: number;
  height: number;
}

/** @internal */
export interface SortTargetInput {
  /** Item rects in list order, measured when the drag starts. */
  rects: readonly SortRect[];
  /** Index the dragged item started from. */
  from: number;
  /** Horizontal distance the dragged item moved, including the scroll during the drag. */
  offset: number;
}

/** @internal */
export interface SortLayout {
  rects: readonly SortRect[];
  /** Rect of the scroll container that bounds the list. */
  boundary: SortRect;
}

/** @internal */
export interface SortSession {
  dragging: boolean;
  from: number;
  target: number;
  /** Pointer x when the drag started. */
  startX: number;
  pointerX: number;
  /** Last scroll offset of the container, tracked between drags too. */
  scrollLeft: number;
  /** Scroll distance since the drag started. */
  scrollCompensation: number;
  /** Layout measured for this drag, or `null` until the driver lays the drag out. */
  layout: SortLayout | null;
}

/** @internal */
export interface SortConfig {
  /** Distance (px) from a container edge where auto scroll starts. */
  edgeOffset: number;
}

/** @internal */
export type SortInput =
  | { type: "start"; index: number; x: number }
  /** The dragged item is laid out for dragging; positions apply from now on. */
  | { type: "layout"; rects: readonly SortRect[]; boundary: SortRect }
  | { type: "move"; x: number }
  | { type: "scroll"; scrollLeft: number }
  | { type: "end" }
  | { type: "cancel" };

/**
 * Effects in the order the driver runs them.
 * - `autoScroll`: scroll the container by `offset` px per frame; 0 stops it.
 * - `drag`: translate the dragged item to `x`, `y`.
 * - `shift`: the target changed; translate each other item by `offsets[index]`.
 * - `drop`: the drag ended at another index.
 * - `reset`: the drag ended without a reorder; put the items back.
 * @internal
 */
export type SortEffect =
  | { type: "autoScroll"; offset: number }
  | { type: "drag"; x: number; y: number }
  | { type: "shift"; offsets: number[] }
  | { type: "drop"; from: number; to: number }
  | { type: "reset" };

const AUTO_SCROLL_STEP = 12;

/**
 * A horizontal sort drag session. It holds no timers or platform objects, so it can live in a main
 * thread ref; the driver turns events into `stepSort` inputs and runs the returned effects.
 * @internal
 */
export function createSortSession(): SortSession {
  return {
    dragging: false,
    from: -1,
    target: -1,
    startX: 0,
    pointerX: 0,
    scrollLeft: 0,
    scrollCompensation: 0,
    layout: null,
  };
}

/** @internal */
export function stepSort(session: SortSession, config: SortConfig, input: SortInput): SortEffect[] {
  switch (input.type) {
    case "start":
      if (session.dragging) return [];
      session.dragging = true;
      session.from = input.index;
      session.target = input.index;
      session.startX = input.x;
      session.pointerX = input.x;
      session.scrollCompensation = 0;
      session.layout = null;
      return [];
    case "layout":
      if (!session.dragging) return [];
      session.layout = { rects: input.rects, boundary: input.boundary };
      return position(session, config);
    case "move":
      if (!session.dragging) return [];
      session.pointerX = input.x;
      return position(session, config);
    case "scroll":
      if (session.dragging) session.scrollCompensation += input.scrollLeft - session.scrollLeft;
      session.scrollLeft = input.scrollLeft;
      return [];
    case "end":
    case "cancel": {
      if (!session.dragging) return [];
      const { from, target } = session;
      session.dragging = false;
      session.layout = null;
      if (input.type === "end" && from !== target) return [{ type: "drop", from, to: target }];
      return [{ type: "reset" }];
    }
  }
}

/**
 * Index the dragged item should take: the farthest item, in the direction of the drag, whose center
 * the dragged item's center has passed.
 * @internal
 */
export function sortTargetIndex(input: SortTargetInput): number {
  const { rects, from, offset } = input;
  const active = rects[from];
  const center = active.left + active.width / 2 + offset;
  let target = from;

  if (offset > 0) {
    for (let index = from + 1; index < rects.length; index += 1) {
      if (center > rects[index].left + rects[index].width / 2) target = index;
    }
  } else if (offset < 0) {
    for (let index = from - 1; index >= 0; index -= 1) {
      if (center < rects[index].left + rects[index].width / 2) target = index;
    }
  }

  return target;
}

/**
 * Horizontal offset (px) for each item while the dragged item sits at `target`. Items between `from`
 * and `target` move into their neighbor's slot; the dragged item and the rest stay at 0.
 * @internal
 */
export function sortOffsets(
  input: Pick<SortTargetInput, "rects" | "from">,
  target: number,
): number[] {
  const { rects, from } = input;
  const offsets: number[] = [];

  for (let index = 0; index < rects.length; index += 1) {
    if (from < target && index > from && index <= target) {
      offsets.push(rects[index - 1].left - rects[index].left);
    } else if (target < from && index >= target && index < from) {
      offsets.push(rects[index + 1].left - rects[index].left);
    } else {
      offsets.push(0);
    }
  }

  return offsets;
}

function position(session: SortSession, config: SortConfig): SortEffect[] {
  const layout = session.layout;
  if (!layout) return [];

  const deltaX = session.pointerX - session.startX;
  const offset = deltaX + session.scrollCompensation;
  const input = { rects: layout.rects, from: session.from, offset };
  const target = sortTargetIndex(input);
  const active = layout.rects[session.from];

  const effects: SortEffect[] = [
    { type: "autoScroll", offset: autoScrollOffset(session.pointerX, offset, layout, config) },
    { type: "drag", x: active.left + deltaX, y: active.top },
  ];

  if (target !== session.target) {
    session.target = target;
    effects.push({ type: "shift", offsets: sortOffsets(input, target) });
  }

  return effects;
}

function autoScrollOffset(x: number, offset: number, layout: SortLayout, config: SortConfig) {
  const { boundary } = layout;
  if (x < boundary.left + config.edgeOffset && offset < 0) return -AUTO_SCROLL_STEP;
  if (x > boundary.left + boundary.width - config.edgeOffset && offset > 0) return AUTO_SCROLL_STEP;
  return 0;
}
