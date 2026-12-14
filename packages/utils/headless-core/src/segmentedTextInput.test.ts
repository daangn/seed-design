import { describe, expect, it, mock } from "bun:test";
import { segmentedTextInputPrimitive } from "./segmentedTextInput";

const { slots } = segmentedTextInputPrimitive.definition;

describe("segmentedTextInputPrimitive", () => {
  it("pads to the segment count and treats a missing segment as an empty one", () => {
    const onValueChange = mock((_value: string[]) => {});
    const instance = segmentedTextInputPrimitive.create({ onValueChange });

    expect(instance.api.setSegmentValues({ 0: "" }, 3)).toBe(false);
    expect(instance.api.setSegmentValues({ 1: "12" }, 3)).toBe(true);
    expect(onValueChange.mock.calls).toEqual([[["", "12", ""]]]);

    expect(slots.segment(instance.get(), instance.options(), "1")).toMatchObject({
      value: "12",
      empty: false,
    });

    expect(slots.segment(instance.get(), instance.options(), "5")).toMatchObject({
      value: "",
      empty: true,
    });
  });

  it("applies consecutive updates in one tick on top of the pending controlled value", () => {
    const onValueChange = mock((_value: string[]) => {});
    const instance = segmentedTextInputPrimitive.create({ value: ["", ""], onValueChange });

    instance.api.setSegmentValues({ 0: "1" }, 2);
    instance.api.setSegmentValues({ 1: "2" }, 2);
    expect(onValueChange.mock.calls).toEqual([[["1", ""]], [["1", "2"]]]);
  });

  it("distributes text through planDistribution and returns the plan for focus", () => {
    const instance = segmentedTextInputPrimitive.create({ defaultValue: ["", "", ""] });

    const plan = instance.api.distribute({
      lengths: [2, 2, 2],
      flags: [{}, {}, { masked: true }],
      startIndex: 0,
      text: "123456",
    });

    expect(plan).toEqual({ updates: { 0: "12", 1: "34" }, focusIndex: 2, focusCaret: 0 });
    expect(instance.get().value).toEqual(["12", "34", ""]);
  });

  it("merges the Field flags with inheritField", () => {
    const instance = segmentedTextInputPrimitive.create({
      disabled: false,
      required: false,
      field: { disabled: true, readOnly: true, invalid: true, required: true },
    });

    expect(slots.root(instance.get(), instance.options())).toEqual({
      disabled: true,
      readOnly: true,
      invalid: true,
      required: false,
      focused: false,
    });
  });
});
