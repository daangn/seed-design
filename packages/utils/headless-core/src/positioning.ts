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
 * Keyword format preserves the web fallback (top side) for unknown sides;
 * percent format preserves the Lynx fallback (right side) for unknown sides.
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
  /** Web passes `Placement[]` as fallbacks, Lynx passes an object. Both are accepted. */
  flip?: boolean | Placement[] | FlipInput;
}

/** @internal */
export interface NormalizedFlip {
  fallbackStrategy: "bestFit" | "initialPlacement";
  /** Flips to the opposite side when omitted. */
  fallbackPlacements?: Placement[];
}

/** @internal */
export interface NormalizedPositioning {
  placement: Placement;
  flip: false | NormalizedFlip;
}

/**
 * Applies the defaults shared by both platforms: `bottom`, flip on with `bestFit`.
 * @internal
 */
export function normalizePositioning({
  placement = "bottom",
  flip = true,
}: PositioningInput): NormalizedPositioning {
  if (flip === false) return { placement, flip: false };
  if (flip === true) return { placement, flip: { fallbackStrategy: "bestFit" } };

  if (Array.isArray(flip)) {
    return { placement, flip: { fallbackStrategy: "bestFit", fallbackPlacements: flip } };
  }

  const { fallbackStrategy = "bestFit", fallbackPlacements } = flip;

  return {
    placement,
    flip: fallbackPlacements ? { fallbackStrategy, fallbackPlacements } : { fallbackStrategy },
  };
}
