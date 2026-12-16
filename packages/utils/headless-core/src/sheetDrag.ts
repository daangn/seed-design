/** @internal */
export type SheetDragSide = "top" | "bottom" | "left" | "right";

/**
 * Who owns the current gesture, as the driver reads it from the touch target.
 * - `block`: the target never drags the sheet.
 * - `pending`: a child is still deciding. The sheet waits without starting the scroll lock.
 * - `child`: a scrolled or scrolling child owns the gesture.
 * - `sheet`, `none`: nothing under the touch claims the gesture.
 * @internal
 */
export type SheetDragOwner = "none" | "pending" | "child" | "block" | "sheet";

/** @internal */
export type SheetDragPointer = "touch" | "mouse";

/** @internal */
export interface SheetDragRelease {
  /** Snap target index when the drag started. */
  index: number;
  /** Sheet offset (opened size, px) at release. */
  offset: number;
  /** `offset` minus the offset at the contact start. Positive opens further. */
  delta: number;
  /** Average main axis pointer velocity (px/s) from the contact start to release. Positive opens. */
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
  disabled: boolean;
  /**
   * Resolved snap offsets (px) in any order. `-1` marks a fit point that is not measured yet. One
   * offset drags the sheet in single snap mode, more drag it in snap mode. A release picks its target
   * by offset, and of several snaps at the target offset it keeps `snapIndex`.
   */
  snapOffsets: number[];
  /** Snap target index the sheet is at or animating to. */
  snapIndex: number;
  /**
   * Measured sheet size (px) on the main axis. The sheet is fully open at the larger of this and
   * the highest snap offset, and a sheet drawn more than `SHEET_LAYOUT_TOLERANCE` below that
   * position is displaced.
   */
  sheetSize: number;
  /** Viewport size (px) on the main axis. */
  viewportSize: number;
  /**
   * Whether a drag can close the sheet. In single snap mode a sheet that cannot close does not
   * drag.
   */
  closable: boolean;
  /**
   * Fraction of `min(snap offset, viewportSize)` a slow release must travel toward closing to close
   * the sheet in single snap mode.
   */
  closeThreshold: number;
  /** A fast release in snap mode moves at most one snap point. */
  sequential: boolean;
  /**
   * Time (ms) after a blocked drag during which a sheet drawn at its fully open position, within
   * `SHEET_LAYOUT_TOLERANCE`, keeps blocking drags.
   */
  scrollLockTimeout: number;
  /**
   * Input `time` from which a vertical sheet waits `SHEET_OPEN_LOCK_MS` before it drags: when the
   * sheet last started opening or snapped to its highest point.
   */
  openedAt: number | null;
  /** Called on release before the default target. */
  resolveRelease?: (release: SheetDragRelease) => SheetDragReleaseDecision;
}

/**
 * - `pending`: the contact has not passed the direction test or the drag gate yet.
 * - `accepted`: the contact passed both and drags the sheet.
 * - `rejected`: the contact failed the direction test past the slop and is ignored until it ends.
 * @internal
 */
export type SheetDragDecision = "pending" | "accepted" | "rejected";

/** @internal */
export interface SheetDragSession {
  /** Pointer position at the contact start. */
  x: number;
  y: number;
  /** Input `time` at the contact start. */
  startTime: number;
  /** Sheet offset at the contact start that the drag moves from. */
  startOffset: number;
  /** Sheet offset drawn at the contact start. The drag gate reads it to tell a displaced sheet. */
  drawnOffset: number;
  /** `snapIndex` when the drag started. */
  startIndex: number;
  pointer: SheetDragPointer;
  decision: SheetDragDecision;
  /** Stays `true` until the contact ends once the direction test passes. */
  directionPassed: boolean;
  /**
   * Set when an accepted contact starts dragging and cleared only by a release, so a contact that a
   * new start input interrupts still releases on the next end.
   */
  dragging: boolean;
  /** Main axis pointer displacement of the last drag move. Positive opens further. */
  delta: number;
  /** Last offset the session emitted. */
  offset: number;
  /** Input `time` the drag gate last recorded a blocked drag. Kept across contacts. */
  preventedAt: number | null;
}

/** @internal */
export type SheetDragInput =
  | {
      type: "start";
      x: number;
      y: number;
      time: number;
      /** Offset the drag moves from. */
      offset: number;
      /**
       * Offset the sheet is drawn at. It differs from `offset` when the drag moves from the target
       * of a running animation.
       */
      drawnOffset: number;
      pointer: SheetDragPointer;
      /** The contact started on a handle that skips the direction test. */
      handle: boolean;
    }
  | { type: "move"; x: number; y: number; time: number; owner: SheetDragOwner }
  | { type: "end"; time: number; canceled: boolean };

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

/**
 * Default `closeThreshold`.
 * @internal
 */
export const SHEET_CLOSE_THRESHOLD = 0.25;

/**
 * Default `scrollLockTimeout` (ms).
 * @internal
 */
export const SHEET_SCROLL_LOCK_TIMEOUT = 100;

/**
 * Distance (px) within which a drawn offset counts as the fully open position. Layout rounds a
 * measured `sheetSize` to device pixels while snap offsets such as `90%` of the viewport are
 * computed, so a sheet drawn at its highest snap can measure up to one device pixel larger.
 */
const SHEET_LAYOUT_TOLERANCE = 1;

/** Main axis distance (px) toward closing within which the direction test checks the angle. */
const SHEET_SLOP: Record<SheetDragPointer, number> = { touch: 10, mouse: 2 };

/** Time (ms) after `openedAt` during which a vertical sheet does not drag. */
const SHEET_OPEN_LOCK_MS = 500;

/**
 * Release speed (px/s) above which the sheet closes in single snap mode or moves one snap point.
 */
const SHEET_STEP_VELOCITY = 400;

/** Release speed (px/s) above which a snap mode sheet jumps to its highest point or closes. */
const SHEET_JUMP_VELOCITY = 2000;

/** Fraction of `viewportSize` below which a fast release moves one snap point. */
const SHEET_STEP_DISTANCE = 0.4;

/**
 * A sheet drag session. It holds no platform objects, so it can live in a main thread ref; the
 * driver turns touch events into `stepSheetDrag` inputs and runs the returned effects.
 * @internal
 */
export function createSheetDrag(): SheetDragSession {
  return {
    x: 0,
    y: 0,
    startTime: 0,
    startOffset: 0,
    drawnOffset: 0,
    startIndex: 0,
    pointer: "touch",
    decision: "pending",
    directionPassed: false,
    dragging: false,
    delta: 0,
    offset: 0,
    preventedAt: null,
  };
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
      session.startTime = input.time;
      session.startOffset = input.offset;
      session.drawnOffset = input.drawnOffset;
      session.offset = input.offset;
      session.delta = 0;
      session.pointer = input.pointer;
      session.decision = "pending";
      session.directionPassed = input.handle;
      return [];
    case "move":
      return move(session, config, input);
    case "end":
      return end(session, config, input);
  }
}

/**
 * Offset (px) for a drag of `delta` px from `startOffset`. Moving toward the screen edge the sheet
 * is attached to closes it.
 */
function nextSheetOffset(side: SheetDragSide, startOffset: number, delta: number): number {
  return side === "top" || side === "left" ? startOffset + delta : startOffset - delta;
}

/**
 * Clamps `offset` to `[0, sheetSize]`, or to `[0, ∞)` before the sheet is measured.
 * @internal
 */
export function clampSheetOffset(offset: number, sheetSize: number): number {
  if (sheetSize <= 0) return Math.max(0, offset);
  return Math.min(Math.max(offset, 0), sheetSize);
}

function isHorizontal(side: SheetDragSide): boolean {
  return side === "left" || side === "right";
}

function lowestSnap(snapOffsets: number[]): number {
  let lowest = Number.POSITIVE_INFINITY;

  for (const offset of snapOffsets) {
    if (offset !== -1 && offset < lowest) lowest = offset;
  }

  return lowest;
}

function highestSnap(snapOffsets: number[]): number {
  let highest = Number.NEGATIVE_INFINITY;

  for (const offset of snapOffsets) {
    if (offset !== -1 && offset > highest) highest = offset;
  }

  return highest;
}

function draggable(config: SheetDragConfig): boolean {
  if (config.disabled || highestSnap(config.snapOffsets) === Number.NEGATIVE_INFINITY) return false;
  return config.snapOffsets.length > 1 || config.closable;
}

function move(
  session: SheetDragSession,
  config: SheetDragConfig,
  input: Extract<SheetDragInput, { type: "move" }>,
): SheetDragEffect[] {
  if (session.decision === "rejected" || !draggable(config)) return [];

  const dx = input.x - session.x;
  const dy = input.y - session.y;
  const horizontal = isHorizontal(config.side);
  const delta = nextSheetOffset(config.side, 0, horizontal ? dx : dy);

  if (session.decision === "pending") {
    if (!session.directionPassed) {
      const slop = SHEET_SLOP[session.pointer];
      const main = Math.abs(horizontal ? dx : dy);
      const cross = Math.abs(horizontal ? dy : dx);

      if (delta > 0 || main > slop || (horizontal ? main > cross : main >= cross)) {
        session.directionPassed = true;
      } else {
        if (cross > slop) session.decision = "rejected";
        return [];
      }
    }

    if (!allowed(session, config, input, delta)) return [];
    session.decision = "accepted";
    session.dragging = true;
    session.startIndex = config.snapIndex;
    session.delta = delta;
    session.offset = dragOffset(config, session.startOffset, delta);
    return [{ type: "dragStart" }, { type: "offset", offset: session.offset }];
  }

  session.delta = delta;
  session.offset = dragOffset(config, session.startOffset, delta);
  return [{ type: "offset", offset: session.offset }];
}

/** The drag gate. It runs on each move until it passes once for the contact. */
function allowed(
  session: SheetDragSession,
  config: SheetDragConfig,
  input: Extract<SheetDragInput, { type: "move" }>,
  delta: number,
): boolean {
  if (input.owner === "block") return false;
  if (isHorizontal(config.side)) return true;
  if (config.openedAt !== null && input.time - config.openedAt < SHEET_OPEN_LOCK_MS) return false;

  const gap = Math.max(config.sheetSize, highestSnap(config.snapOffsets)) - session.drawnOffset;
  if (gap > SHEET_LAYOUT_TOLERANCE) return true;
  if (input.owner === "pending") return false;

  if (
    (session.preventedAt !== null &&
      gap >= -SHEET_LAYOUT_TOLERANCE &&
      input.time - session.preventedAt < config.scrollLockTimeout) ||
    delta > 0 ||
    input.owner === "child"
  ) {
    session.preventedAt = input.time;
    return false;
  }

  return true;
}

function dragOffset(config: SheetDragConfig, startOffset: number, delta: number): number {
  if (config.snapOffsets.length === 1) {
    if (delta <= 0) return Math.max(0, startOffset + delta);
    return startOffset + Math.max(0, 8 * (Math.log(delta + 1) - 2));
  }

  const min = config.closable ? 0 : lowestSnap(config.snapOffsets);
  return Math.min(Math.max(startOffset + delta, min), highestSnap(config.snapOffsets));
}

function end(
  session: SheetDragSession,
  config: SheetDragConfig,
  input: Extract<SheetDragInput, { type: "end" }>,
): SheetDragEffect[] {
  session.decision = "pending";
  if (!session.dragging) return [];
  session.dragging = false;
  if (!draggable(config)) return [];

  const duration = input.time - session.startTime;
  const velocity = duration > 0 ? (1000 * session.delta) / duration : 0;

  const decision = config.resolveRelease?.({
    index: session.startIndex,
    offset: session.offset,
    delta: session.offset - session.startOffset,
    velocity,
    canceled: input.canceled,
  });

  if (decision) {
    return ["close" in decision ? { type: "close" } : { type: "snap", index: decision.snap }];
  }

  return [release(config, session.startIndex, session.startOffset, session.delta, velocity)];
}

function release(
  config: SheetDragConfig,
  index: number,
  startOffset: number,
  delta: number,
  velocity: number,
): SheetDragEffect {
  const offsets = config.snapOffsets;
  const speed = Math.abs(velocity);

  if (offsets.length === 1) {
    if (delta > 0) return { type: "snap", index: 0 };
    if (speed > SHEET_STEP_VELOCITY) return { type: "close" };
    const distance = config.closeThreshold * Math.min(offsets[0], config.viewportSize);
    return -delta >= distance ? { type: "close" } : { type: "snap", index: 0 };
  }

  const top: SheetDragEffect = {
    type: "snap",
    index: nearestSnap(offsets, highestSnap(offsets), index),
  };

  const bottom: SheetDragEffect = config.closable
    ? { type: "close" }
    : { type: "snap", index: nearestSnap(offsets, lowestSnap(offsets), index) };

  if (!config.sequential && speed > SHEET_JUMP_VELOCITY) return delta > 0 ? top : bottom;

  if (speed > SHEET_STEP_VELOCITY && Math.abs(delta) < SHEET_STEP_DISTANCE * config.viewportSize) {
    const current = offsets[index];
    const from = current === undefined || current === -1 ? startOffset : current;
    const next = adjacentSnap(offsets, from, delta > 0);
    if (next !== -1) return { type: "snap", index: nearestSnap(offsets, next, index) };
    return delta > 0 ? top : bottom;
  }

  return { type: "snap", index: nearestSnap(offsets, startOffset + delta, index) };
}

/** The measured snap offset nearest to `from` strictly above it (`up`) or below it, or `-1`. */
function adjacentSnap(snapOffsets: number[], from: number, up: boolean): number {
  let found = -1;

  for (const offset of snapOffsets) {
    if (offset === -1 || (up ? offset <= from : offset >= from)) continue;
    if (found === -1 || (up ? offset < found : offset > found)) found = offset;
  }

  return found;
}

/** The first measured snap nearest to `value`, or `startIndex` when it has the same offset. */
function nearestSnap(snapOffsets: number[], value: number, startIndex: number): number {
  let index = -1;
  let best = Number.POSITIVE_INFINITY;

  for (let i = 0; i < snapOffsets.length; i++) {
    if (snapOffsets[i] === -1) continue;
    const distance = Math.abs(snapOffsets[i] - value);
    if (distance >= best) continue;
    best = distance;
    index = i;
  }

  return snapOffsets[startIndex] === snapOffsets[index] ? startIndex : index;
}
