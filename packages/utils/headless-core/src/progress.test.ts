import { describe, expect, it } from "bun:test";
import { progressPercent } from "./progress";

describe("progressPercent", () => {
  it("is indeterminate without a numeric value", () => {
    expect(progressPercent({ minValue: 0, maxValue: 1 })).toEqual({
      indeterminate: true,
      percent: -1,
    });
  });

  it.each([
    [{ value: 40 }, 40],
    [{ value: 0.5, minValue: 0 }, 0.5],
    [{ value: 15, minValue: 10, maxValue: 20 }, 50],
  ])("maps %o to %d", (input, percent) => {
    expect(progressPercent(input)).toEqual({ indeterminate: false, percent });
    expect(progressPercent(input, { clamp: false })).toEqual({ indeterminate: false, percent });
  });

  it.each([
    [{ value: 5, minValue: 5, maxValue: 5 }, 0],
    [{ value: -0.5, minValue: 0, maxValue: 1 }, 0],
    [{ value: 2, minValue: 0, maxValue: 1 }, 100],
  ])("keeps %o within 0–100", (input, percent) => {
    expect(progressPercent(input).percent).toBe(percent);
  });

  it.each([
    [{ value: -0.5, minValue: 0, maxValue: 1 }, -50],
    [{ value: 2, minValue: 0, maxValue: 1 }, 200],
    [{ value: 5, minValue: 5, maxValue: 5 }, Number.NaN],
    [{ value: 6, minValue: 5, maxValue: 5 }, Number.POSITIVE_INFINITY],
  ])("leaves %o unclamped without clamp", (input, percent) => {
    expect(progressPercent(input, { clamp: false }).percent).toBe(percent);
  });
});
