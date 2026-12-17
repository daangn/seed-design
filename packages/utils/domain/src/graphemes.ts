/**
 * Splits a value into graphemes, the units a user sees as one character.
 * @internal
 */
export type GraphemeSplitter = (value: string) => string[];

/**
 * Wraps `splitGraphemes` so it returns the same array while the value stays the same. Create one per
 * text field: a shared one would hand one array to every field that holds the same value.
 * @internal
 */
export function cacheGraphemes(splitGraphemes: GraphemeSplitter): GraphemeSplitter {
  let cachedValue: string | undefined;
  let cachedGraphemes: string[] = [];

  return (value) => {
    if (value !== cachedValue) {
      cachedValue = value;
      cachedGraphemes = splitGraphemes(value);
    }

    return cachedGraphemes;
  };
}

/** @internal */
export interface GraphemeCount {
  count: number;
  /** `count` is over the max. Always `false` without a max. */
  exceeded: boolean;
  /** Graphemes left until the max, never negative. `Infinity` without a max. */
  remaining: number;
}

/** @internal */
export interface ResolvedGraphemes extends GraphemeCount {
  graphemes: string[];
  /** The first `maxGraphemeCount` graphemes; `graphemes` itself without a max. */
  slicedGraphemes: string[];
  slicedValue: string;
}

function countGraphemes(count: number, max: number | undefined): GraphemeCount {
  if (max === undefined) return { count, exceeded: false, remaining: Number.POSITIVE_INFINITY };
  return { count, exceeded: count > max, remaining: Math.max(0, max - count) };
}

/** @internal */
export function resolveGraphemes(
  value: string,
  splitGraphemes: GraphemeSplitter,
  maxGraphemeCount?: number,
): ResolvedGraphemes {
  const graphemes = splitGraphemes(value);

  const slicedGraphemes =
    maxGraphemeCount === undefined ? graphemes : graphemes.slice(0, maxGraphemeCount);

  return {
    ...countGraphemes(graphemes.length, maxGraphemeCount),
    graphemes,
    slicedGraphemes,
    slicedValue: slicedGraphemes.join(""),
  };
}
