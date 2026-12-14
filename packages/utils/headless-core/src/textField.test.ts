import { describe, expect, it, mock } from "bun:test";
import type { FieldSlotState } from "./field";
import { cacheGraphemes, resolveGraphemes, textFieldPrimitive } from "./textField";

const { slots } = textFieldPrimitive.definition;

// Treats "a+b" as one grapheme to prove the injected splitter, not code points, decides the count.
const splitGraphemes = (value: string) => value.match(/.\+.|./g) ?? [];

describe("textFieldPrimitive", () => {
  it("reports a changed value once and reads the pending controlled value in the same tick", () => {
    const onValueChange = mock((_value: string) => {});
    const instance = textFieldPrimitive.create({ value: "", onValueChange });

    expect(instance.api.setValue("a")).toBe(true);
    expect(instance.api.setValue("a")).toBe(false);
    expect(onValueChange.mock.calls).toEqual([["a"]]);
  });

  it("merges the Field flags with inheritField and keeps its own focus apart from the Field", () => {
    const field: FieldSlotState = {
      disabled: true,
      readOnly: true,
      invalid: true,
      required: true,
      focused: true,
    };

    const instance = textFieldPrimitive.create({ disabled: false, invalid: false, field });

    expect(slots.input(instance.get(), instance.options())).toEqual({
      value: "",
      empty: true,
      focused: false,
      disabled: true,
      readOnly: true,
      invalid: false,
      required: true,
    });

    expect(slots.clearButton(instance.get(), instance.options())).toEqual({ disabled: true });

    instance.api.setFocused(true);
    expect(slots.root(instance.get(), instance.options()).focused).toBe(true);
  });

  it.each([
    ["a+bc", undefined, { count: 2, exceeded: false, remaining: Number.POSITIVE_INFINITY }],
    ["a+bc", 3, { count: 2, exceeded: false, remaining: 1 }],
    ["a+bc", 2, { count: 2, exceeded: false, remaining: 0 }],
    ["a+bcd", 2, { count: 3, exceeded: true, remaining: 0 }],
  ])("counts %p against max %p", (value, maxGraphemeCount, expected) => {
    const instance = textFieldPrimitive.create({
      defaultValue: value,
      maxGraphemeCount,
      splitGraphemes,
    });

    expect(slots.characterCount(instance.get(), instance.options())).toEqual(expected);
  });

  it("requires a splitter to count graphemes", () => {
    const instance = textFieldPrimitive.create({ maxGraphemeCount: 1 });

    expect(() => slots.characterCount(instance.get(), instance.options())).toThrow(
      "splitGraphemes",
    );
  });
});

describe("resolveGraphemes", () => {
  it("slices to the max and keeps every grapheme without one", () => {
    expect(resolveGraphemes("a+bcd", splitGraphemes, 2)).toEqual({
      count: 3,
      exceeded: true,
      remaining: 0,
      graphemes: ["a+b", "c", "d"],
      slicedGraphemes: ["a+b", "c"],
      slicedValue: "a+bc",
    });

    const unlimited = resolveGraphemes("a+bc", splitGraphemes);
    expect(unlimited.slicedGraphemes).toBe(unlimited.graphemes);
    expect(unlimited.slicedValue).toBe("a+bc");
  });
});

describe("cacheGraphemes", () => {
  it("returns the same array while the value stays and keeps one cache per splitter", () => {
    const split = mock(splitGraphemes);
    const first = cacheGraphemes(split);
    const second = cacheGraphemes(split);

    const graphemes = first("a+bc");
    expect(first("a+bc")).toBe(graphemes);
    expect(second("a+bc")).not.toBe(graphemes);
    expect(second("a+bc")).toEqual(graphemes);
    expect(first("c")).toEqual(["c"]);
    expect(split).toHaveBeenCalledTimes(3);
  });
});
