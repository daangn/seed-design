import { describe, expect, it } from "bun:test";
import { loopScrollPrimitive } from "./loopScroll";

const { slots } = loopScrollPrimitive.definition;

describe("loopScrollPrimitive", () => {
  it.each([
    [10, 5, 4],
    [-2, 5, 0],
    [1.6, 5, 2],
    [Number.NaN, 5, 0],
    [3, 0, 0],
  ])("shows index %p of %p items as %p", (index, itemCount, expected) => {
    const instance = loopScrollPrimitive.create({ index, itemCount });
    expect(slots.root(instance.get(), instance.options())).toEqual({ index: expected });
  });
});
