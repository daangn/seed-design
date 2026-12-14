import { describe, expect, it } from "bun:test";
import { progressPercent, progressPrimitive } from "./progress";

describe("progressPercent", () => {
  it("is indeterminate without a numeric value", () => {
    expect(progressPercent({ minValue: 0, maxValue: 1 })).toEqual({
      indeterminate: true,
      percent: -1,
      phase: "indeterminate",
    });
  });

  it.each([
    [{ value: 40 }, 40],
    [{ value: 0.5, minValue: 0 }, 0.5],
    [{ value: 15, minValue: 10, maxValue: 20 }, 50],
  ])("maps %o to %d", (input, percent) => {
    expect(progressPercent(input)).toEqual({ indeterminate: false, percent, phase: "loading" });
  });

  it.each([
    [{ value: 5, minValue: 5, maxValue: 5 }, 0],
    [{ value: -0.5, minValue: 0, maxValue: 1 }, 0],
    [{ value: 2, minValue: 0, maxValue: 1 }, 100],
  ])("keeps %o within 0–100", (input, percent) => {
    expect(progressPercent(input).percent).toBe(percent);
  });

  it("is complete only when the value equals maxValue, not when the percent reaches 100", () => {
    expect(progressPercent({ value: 100 }).phase).toBe("complete");
    expect(progressPercent({ value: 5, minValue: 5, maxValue: 5 }).phase).toBe("complete");
    expect(progressPercent({ value: 2, minValue: 0, maxValue: 1 }).phase).toBe("loading");
  });
});

describe("progressPrimitive", () => {
  const { root } = progressPrimitive.definition.slots;

  it("resolves the root slot from the options with the default range", () => {
    const instance = progressPrimitive.create({ value: 100 });

    expect(root(instance.get(), instance.options())).toEqual({
      value: 100,
      minValue: 0,
      maxValue: 100,
      indeterminate: false,
      percent: 100,
      phase: "complete",
    });

    instance.setOptions({ minValue: 0, maxValue: 1 });

    expect(root(instance.get(), instance.options())).toMatchObject({
      value: undefined,
      phase: "indeterminate",
    });
  });
});
