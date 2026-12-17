import { describe, expect, mock, test } from "bun:test";
import { cacheGraphemes, resolveGraphemes } from "./graphemes";

const splitChars = (value: string) => [...value];

describe("cacheGraphemes", () => {
  test("returns the cached array when the value does not change", () => {
    const splitter = mock(splitChars);
    const cached = cacheGraphemes(splitter);

    const first = cached("abc");
    const second = cached("abc");

    expect(second).toBe(first);
    expect(splitter).toHaveBeenCalledTimes(1);

    const third = cached("abcd");
    expect(third).toEqual(["a", "b", "c", "d"]);
    expect(splitter).toHaveBeenCalledTimes(2);
  });
});

describe("resolveGraphemes", () => {
  test("returns full graphemes and infinite remaining without a max", () => {
    const result = resolveGraphemes("abc", splitChars);

    expect(result).toEqual({
      count: 3,
      exceeded: false,
      remaining: Number.POSITIVE_INFINITY,
      graphemes: ["a", "b", "c"],
      slicedGraphemes: ["a", "b", "c"],
      slicedValue: "abc",
    });

    expect(result.slicedGraphemes).toBe(result.graphemes);
  });

  test("slices graphemes and reports exceeded/remaining when maxGraphemeCount is set", () => {
    expect(resolveGraphemes("abcd", splitChars, 2)).toEqual({
      count: 4,
      exceeded: true,
      remaining: 0,
      graphemes: ["a", "b", "c", "d"],
      slicedGraphemes: ["a", "b"],
      slicedValue: "ab",
    });

    expect(resolveGraphemes("ab", splitChars, 5)).toEqual({
      count: 2,
      exceeded: false,
      remaining: 3,
      graphemes: ["a", "b"],
      slicedGraphemes: ["a", "b"],
      slicedValue: "ab",
    });
  });
});
