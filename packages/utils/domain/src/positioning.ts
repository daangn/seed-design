/** @internal */
export type PlacementSide = "top" | "right" | "bottom" | "left";
/** @internal */
export type PlacementAlign = "start" | "end";
/** @internal */
export type Placement = PlacementSide | `${PlacementSide}-${PlacementAlign}`;

/** @internal */
export type TransformOriginFormat = "keyword" | "percent";

/** @internal */
export interface GetTransformOriginOptions {
  format: TransformOriginFormat;
}

const KEYWORD_FACING: Record<string, string> = {
  top: "bottom",
  bottom: "top",
  left: "right",
  right: "left",
};

const KEYWORD_Y: Record<string, string> = {
  start: "top",
  end: "bottom",
};

const KEYWORD_X: Record<string, string> = {
  start: "left",
  end: "right",
};

/**
 * Computes CSS `transform-origin` from a floating placement.
 * Unknown sides fall back to the top side in keyword format and to the right side in percent format.
 * @internal
 */
export function getTransformOrigin(
  placement: string,
  { format }: GetTransformOriginOptions,
): string {
  const [side = "", align = ""] = placement.split("-");

  if (format === "percent") {
    const crossOrigin = align === "start" ? "0%" : align === "end" ? "100%" : "50%";

    if (side === "top") return `${crossOrigin} 100%`;
    if (side === "bottom") return `${crossOrigin} 0%`;
    if (side === "left") return `100% ${crossOrigin}`;

    return `0% ${crossOrigin}`;
  }

  const facing = KEYWORD_FACING[side] ?? "top";

  if (side === "left" || side === "right") {
    const y = KEYWORD_Y[align] ?? "center";

    return `${facing} ${y}`;
  }

  const x = KEYWORD_X[align] ?? "center";

  return `${x} ${facing}`;
}

/** @internal */
export interface FlipInput {
  fallbackStrategy?: "bestFit" | "initialPlacement";
  fallbackPlacements?: Placement[];
}

/** @internal */
export interface PositioningInput {
  placement?: Placement;
  /** Fallback placements as `Placement[]`, or a `FlipInput` object. */
  flip?: boolean | Placement[] | FlipInput;
  /** Slides along the side the floating element is placed on to stay in the boundary. */
  slide?: boolean;
  /** Gap between the reference and the floating element, before the arrow tip length. */
  gutter?: number;
  /** Minimum gap kept from the boundary edges. */
  overflowPadding?: number;
  /** Minimum gap between the arrow and the floating element's corners. */
  arrowPadding?: number;
}

/** @internal */
export interface NormalizedFlip {
  fallbackStrategy: "bestFit" | "initialPlacement";
  /** Flips to the opposite side when omitted. */
  fallbackPlacements?: Placement[];
}

/**
 * Moves the floating element to keep it inside the boundary after flipping.
 * @internal
 */
export interface ShiftRule {
  /** Along the side the floating element is placed on, such as left and right for `bottom`. */
  mainAxis: true;
  /** Away from the reference. Never: the floating element must not cover its reference. */
  crossAxis: false;
  /** Stops before the floating element detaches from the reference. */
  limit: boolean;
}

/**
 * Caps the floating element's height to the space left in the boundary.
 * @internal
 */
export interface SizeRule {
  /**
   * `beforeFlip` caps the height first, so flipping judges the capped height. `afterShift` caps
   * the height of the final placement.
   */
  order: "beforeFlip" | "afterShift";
  /** The capped height never goes below this, even when less space is left. */
  minimumHeight: number;
}

/** @internal */
export interface NormalizedPositioning {
  placement: Placement;
  flip: false | NormalizedFlip;
  shift: false | ShiftRule;
  gutter: number;
  overflowPadding: number;
  arrowPadding: number;
}

function normalizeFlip(flip: boolean | Placement[] | FlipInput): false | NormalizedFlip {
  if (flip === false) return false;
  if (flip === true) return { fallbackStrategy: "bestFit" };
  if (Array.isArray(flip)) return { fallbackStrategy: "bestFit", fallbackPlacements: flip };

  const { fallbackStrategy = "bestFit", fallbackPlacements } = flip;

  return fallbackPlacements ? { fallbackStrategy, fallbackPlacements } : { fallbackStrategy };
}

/**
 * Applies the defaults shared by both platforms: `bottom`, flip on with `bestFit`, slide on,
 * gutter 0, overflowPadding 8, arrowPadding 4. An option passed as `undefined` takes its default.
 * A popover, tooltip or help bubble positions with this result and reports the space left after
 * shifting; it does not cap its height while positioning.
 * @internal
 */
export function normalizePositioning({
  placement = "bottom",
  flip = true,
  slide = true,
  gutter = 0,
  overflowPadding = 8,
  arrowPadding = 4,
}: PositioningInput): NormalizedPositioning {
  return {
    placement,
    flip: normalizeFlip(flip),
    shift: slide ? { mainAxis: true, crossAxis: false, limit: true } : false,
    gutter,
    overflowPadding,
    arrowPadding,
  };
}

/** @internal */
export interface ListPositioning {
  flip: NormalizedFlip;
  shift: ShiftRule;
  size: SizeRule;
}

/**
 * Positioning rule of a menu or select list. It stays on its initial side unless another side fits
 * the whole list, slides without a limit, and caps its height to the space left before flipping,
 * keeping at least 200px.
 * @internal
 */
export const listPositioning: ListPositioning = {
  flip: { fallbackStrategy: "initialPlacement" },
  shift: { mainAxis: true, crossAxis: false, limit: false },
  size: { order: "beforeFlip", minimumHeight: 200 },
};
