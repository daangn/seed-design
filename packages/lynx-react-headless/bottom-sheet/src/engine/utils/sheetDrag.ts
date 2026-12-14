// Shared module: main thread functions import it with `with { runtime: "shared" }`, so it must not
// use main-thread-only APIs or module-level state.

/** @internal */
export type SheetDragSide = "top" | "bottom" | "left" | "right";

/**
 * Who owns the current gesture, as children of the sheet content decide it.
 * @internal
 */
export type SheetDragOwner = "none" | "pending" | "child" | "sheet";

/**
 * `false` disables the rubber band, a number sets its coefficient.
 * @internal
 */
export type SheetRubberBand = boolean | number | { coeff?: number; max?: number };

/** @internal */
export interface SheetDragRelease {
  /** Snap target index when the drag started. */
  index: number;
  /** Sheet offset (opened size, px) at release. */
  offset: number;
  /** `offset` minus the offset at touchstart. Positive opens further. */
  delta: number;
  /** Velocity (px/s) at release. Positive opens further. */
  velocity: number;
  canceled: boolean;
}

/**
 * `undefined` falls back to the default release target.
 * @internal
 */
export type SheetDragReleaseDecision = { snap: number } | { close: true } | undefined;

/** @internal */
export interface SheetDragConfig {
  side: SheetDragSide;
  /**
   * Angle ranges (degrees of the touch delta, `atan2(dy, dx)`) the sheet claims. A range whose start
   * is greater than its end wraps around ±180.
   */
  claimedAngles: [number, number][];
  disabled: boolean;
  /** Resolved snap offsets (px). `-1` marks a fit point that is not measured yet. */
  snapOffsets: number[];
  /** Snap target index the sheet is at or animating to. */
  snapIndex: number;
  /** Measured sheet size (px) on the main axis. */
  sheetSize: number;
  viewportSize: number;
  rubberBand: SheetRubberBand;
  enableDragToClose: boolean;
  /** Fraction of `viewportSize` below the lowest snap point that closes the sheet on release. */
  dismissThreshold: number;
  flingEnabled: boolean;
  /** px/s² */
  flingDeceleration: number;
  /** px/s */
  flingMinVelocity: number;
  /** Called on release before the default target. */
  resolveRelease?: (release: SheetDragRelease) => SheetDragReleaseDecision;
}

/**
 * Whether the contact drags the sheet. A contact stays `pending` until it moves past the slop in a
 * claimed direction, and stays `rejected` until it ends.
 * @internal
 */
export type SheetDragDecision = "pending" | "accepted" | "rejected";

/** @internal */
export interface SheetDragSession {
  /** Touch position at touchstart. */
  x: number;
  y: number;
  /** Sheet offset at touchstart. */
  startOffset: number;
  decision: SheetDragDecision;
  /**
   * Set when an accepted contact starts dragging and cleared only by a release, so a contact that a
   * new touchstart interrupts still releases on the next end.
   */
  dragging: boolean;
  /** `snapIndex` when the drag started. */
  startIndex: number;
}

/** @internal */
export type SheetDragInput =
  | { type: "start"; x: number; y: number; offset: number }
  | { type: "move"; x: number; y: number; owner: SheetDragOwner }
  /** `offset` and `velocity` are read from the sheet position at release. */
  | { type: "end"; offset: number; velocity: number; canceled: boolean };

/**
 * Effects in the order the driver runs them.
 * - `dragStart`: the sheet starts following the finger; stop running animations.
 * - `offset`: move the sheet to `offset` at once.
 * - `snap`, `close`: animate the release.
 * @internal
 */
export type SheetDragEffect =
  | { type: "dragStart" }
  | { type: "offset"; offset: number }
  | { type: "snap"; index: number }
  | { type: "close" };

/** @internal */
export type SheetReleaseTarget = Extract<SheetDragEffect, { type: "snap" | "close" }>;

/** Distance (px) the finger must move before the direction is decided. */
const DRAG_SLOP = 8;

const CLOSED_OFFSET = 0;

/**
 * A sheet drag session. It holds no platform objects, so it can live in a main thread ref; the
 * driver turns touch events into `stepSheetDrag` inputs and runs the returned effects.
 * @internal
 */
export function createSheetDrag(): SheetDragSession {
  return { x: 0, y: 0, startOffset: 0, decision: "pending", dragging: false, startIndex: 0 };
}

/** @internal */
export function stepSheetDrag(
  session: SheetDragSession,
  config: SheetDragConfig,
  input: SheetDragInput,
): SheetDragEffect[] {
  switch (input.type) {
    case "start":
      session.x = input.x;
      session.y = input.y;
      session.startOffset = input.offset;
      session.decision = "pending";
      return [];
    case "move":
      return move(session, config, input);
    case "end":
      return end(session, config, input);
  }
}

/**
 * Sheet offset for a drag of `delta` px along the main axis from `startOffset`, resisted past the
 * highest snap point and, when the drag cannot close the sheet, below the lowest one.
 * @internal
 */
export function sheetDragOffset(
  config: Pick<
    SheetDragConfig,
    "side" | "snapOffsets" | "sheetSize" | "viewportSize" | "rubberBand" | "enableDragToClose"
  >,
  startOffset: number,
  delta: number,
): number {
  let next = nextSheetOffset(config.side, startOffset, delta);
  const valid = config.snapOffsets.filter((offset) => offset !== -1);
  const min = valid.length > 0 ? Math.min(...valid) : 0;
  const maxSnap = valid.length > 0 ? Math.max(...valid) : 0;
  const max = clampSheetOffset(maxSnap, Math.max(config.sheetSize, maxSnap));
  const rubberBand = resolveRubberBand(config.rubberBand, config.viewportSize, max);

  if (next > max) {
    next = rubberBand ? max + sheetRubberEffect(next - max, rubberBand.max, rubberBand.coeff) : max;
  }

  if (next < min && !config.enableDragToClose) {
    next = rubberBand ? min + sheetRubberEffect(next - min, rubberBand.max, rubberBand.coeff) : min;
  }

  return next;
}

/**
 * Where a released drag goes: close below the dismiss line, otherwise the snap point nearest to the
 * release offset or, for a fling, to the projected offset. When the chosen point has the same offset
 * as the one the drag started from, the start index wins.
 * @internal
 */
export function selectSheetReleaseTarget(
  config: Pick<
    SheetDragConfig,
    | "snapOffsets"
    | "sheetSize"
    | "viewportSize"
    | "enableDragToClose"
    | "dismissThreshold"
    | "flingEnabled"
    | "flingDeceleration"
    | "flingMinVelocity"
  >,
  release: { index: number; offset: number; velocity: number },
): SheetReleaseTarget {
  const offsets = config.snapOffsets;
  const { offset, velocity } = release;
  const valid = offsets.filter((value) => value !== -1);
  const min = valid.length > 0 ? Math.min(...valid) : 0;
  const dismissLine = Math.max(min - config.dismissThreshold * config.viewportSize, CLOSED_OFFSET);

  if (config.enableDragToClose && offset <= dismissLine) return { type: "close" };

  const keepStartOnTie = (index: number): SheetReleaseTarget => {
    const start = release.index;
    if (start < 0 || start >= offsets.length) return { type: "snap", index };
    return { type: "snap", index: offsets[start] === offsets[index] ? start : index };
  };

  if (!config.flingEnabled || Math.abs(velocity) < config.flingMinVelocity) {
    const nearest = findNearestSheetSnap(
      offset,
      offsets,
      Math.max(config.sheetSize, Math.max(...valid, 0)),
    );

    return keepStartOnTie(nearest.index);
  }

  const travel = (velocity * velocity) / (2 * config.flingDeceleration);
  const maxSnap = valid.length > 0 ? Math.max(...valid) : 0;
  const max = clampSheetOffset(maxSnap, Math.max(config.sheetSize, maxSnap));
  const projected = Math.min(Math.max(offset + Math.sign(velocity) * travel, 0), max);
  const candidates = config.enableDragToClose ? [...offsets, CLOSED_OFFSET] : offsets;
  const nearest = findNearestSheetSnap(projected, candidates, Math.max(config.sheetSize, maxSnap));
  if (nearest.value === CLOSED_OFFSET) return { type: "close" };
  return keepStartOnTie(nearest.index);
}

/**
 * Offset (px) for a drag of `delta` px from `startOffset`. Moving toward the screen edge the sheet
 * is attached to closes it.
 * @internal
 */
export function nextSheetOffset(side: SheetDragSide, startOffset: number, delta: number): number {
  return side === "top" || side === "left" ? startOffset + delta : startOffset - delta;
}

/**
 * Resists `original` px past a bound, approaching `max` asymptotically.
 * @internal
 */
export function sheetRubberEffect(original: number, max: number, coeff = 0.3): number {
  if (original === 0 || max === 0) return 0;
  const target = (1 - 1 / ((Math.abs(original) * coeff) / max + 1)) * max;
  return Math.sign(original) * target;
}

/**
 * Clamps `offset` to `[0, sheetSize]`, or to `[0, ∞)` before the sheet is measured.
 * @internal
 */
export function clampSheetOffset(offset: number, sheetSize: number): number {
  if (sheetSize <= 0) return Math.max(0, offset);
  return Math.min(Math.max(offset, 0), sheetSize);
}

/**
 * The first snap offset nearest to `value`, each clamped by `clampSheetOffset`.
 * @internal
 */
export function findNearestSheetSnap(
  value: number,
  snapOffsets: number[],
  sheetSize: number,
): { index: number; value: number } {
  if (snapOffsets.length === 0) return { index: 0, value: 0 };
  let index = 0;
  let best = Number.POSITIVE_INFINITY;

  for (let i = 0; i < snapOffsets.length; i++) {
    const distance = Math.abs(clampSheetOffset(snapOffsets[i], sheetSize) - value);
    if (distance >= best) continue;
    best = distance;
    index = i;
  }

  return { index, value: clampSheetOffset(snapOffsets[index], sheetSize) };
}

function draggable(config: SheetDragConfig): boolean {
  return !config.disabled && config.snapOffsets.length > 0;
}

function move(
  session: SheetDragSession,
  config: SheetDragConfig,
  input: Extract<SheetDragInput, { type: "move" }>,
): SheetDragEffect[] {
  if (session.decision === "rejected") return [];

  // A child that is still deciding or owns the gesture holds the decision regardless of distance.
  if (session.decision === "pending" && (input.owner === "pending" || input.owner === "child")) {
    return [];
  }

  const effects: SheetDragEffect[] = [];
  const dx = input.x - session.x;
  const dy = input.y - session.y;

  if (session.decision === "pending" && Math.sqrt(dx * dx + dy * dy) > DRAG_SLOP) {
    const angle = (Math.atan2(dy, dx) * 180) / Math.PI;

    if (!isAngleInRanges(angle, config.claimedAngles)) {
      session.decision = "rejected";
      return effects;
    }

    session.decision = "accepted";

    if (draggable(config)) {
      session.dragging = true;
      session.startIndex = config.snapIndex;
      effects.push({ type: "dragStart" });
    }
  }

  if (session.decision !== "accepted" || !draggable(config)) return effects;
  const delta = config.side === "left" || config.side === "right" ? dx : dy;
  effects.push({ type: "offset", offset: sheetDragOffset(config, session.startOffset, delta) });
  return effects;
}

function end(
  session: SheetDragSession,
  config: SheetDragConfig,
  input: Extract<SheetDragInput, { type: "end" }>,
): SheetDragEffect[] {
  const rejected = session.decision === "rejected";
  session.decision = "pending";
  if (rejected || !session.dragging) return [];
  session.dragging = false;
  if (!draggable(config)) return [];

  const decision = config.resolveRelease?.({
    index: session.startIndex,
    offset: input.offset,
    delta: input.offset - session.startOffset,
    velocity: input.velocity,
    canceled: input.canceled,
  });

  if (decision) {
    return ["close" in decision ? { type: "close" } : { type: "snap", index: decision.snap }];
  }

  return [
    selectSheetReleaseTarget(config, {
      index: session.startIndex,
      offset: input.offset,
      velocity: input.velocity,
    }),
  ];
}

function isAngleInRanges(angle: number, ranges: [number, number][]): boolean {
  return ranges.some(([start, end]) =>
    start <= end ? angle >= start && angle <= end : angle >= start || angle <= end,
  );
}

function resolveRubberBand(
  rubberBand: SheetRubberBand,
  viewportSize: number,
  maxOffset: number,
): { coeff: number; max: number } | null {
  if (rubberBand === false) return null;

  const coeff =
    typeof rubberBand === "number"
      ? rubberBand
      : typeof rubberBand === "object"
        ? (rubberBand.coeff ?? 0.5)
        : 0.5;

  const defaultMax = Math.max(0, Math.min(80, viewportSize - maxOffset));
  const max = typeof rubberBand === "object" ? (rubberBand.max ?? defaultMax) : defaultMax;
  return { coeff, max };
}
