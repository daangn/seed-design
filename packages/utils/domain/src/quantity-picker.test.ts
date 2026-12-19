import { describe, expect, it } from "bun:test";
import {
  resolveQuantityLoadingState,
  resolveQuantityPickerState,
  stepQuantityPicker,
  validateQuantityPickerOptions,
} from "./quantity-picker";

describe("validateQuantityPickerOptions", () => {
  it("accepts valid safe integers within bounds", () => {
    expect(() =>
      validateQuantityPickerOptions({ min: 1, max: 10, step: 2, value: 3, defaultValue: 1 }),
    ).not.toThrow();
  });

  it("throws RangeError on non-integers, invalid step, inverted bounds, or out-of-range values", () => {
    expect(() => validateQuantityPickerOptions({ min: 0.5, max: 5 })).toThrow(RangeError);
    expect(() => validateQuantityPickerOptions({ min: 5, max: 1 })).toThrow(RangeError);
    expect(() => validateQuantityPickerOptions({ min: 0, max: 5, step: 0 })).toThrow(RangeError);
    expect(() => validateQuantityPickerOptions({ min: 0, max: 5, value: 6 })).toThrow(RangeError);

    expect(() => validateQuantityPickerOptions({ min: 0, max: 5, defaultValue: -1 })).toThrow(
      RangeError,
    );
  });
});

describe("resolveQuantityLoadingState / resolveQuantityPickerState / stepQuantityPicker", () => {
  it("resolves boolean and per-action loading states", () => {
    expect(resolveQuantityLoadingState(undefined)).toEqual({ decrement: false, increment: false });
    expect(resolveQuantityLoadingState(true)).toEqual({ decrement: true, increment: true });

    expect(resolveQuantityLoadingState({ increment: true })).toEqual({
      decrement: false,
      increment: true,
    });
  });

  it("switches decrement to remove at min when removable and blocks on loading/readOnly/disabled", () => {
    const state = resolveQuantityPickerState({ value: 1, min: 1, max: 5, removable: true });

    expect(state).toEqual({
      isAtMin: true,
      isAtMax: false,
      isRemoveButton: true,
      decrementLoading: false,
      incrementLoading: false,
      decrementDisabled: false,
      incrementDisabled: false,
      decrementBlocked: false,
      incrementBlocked: false,
    });

    expect(stepQuantityPicker({ value: 1, min: 1, max: 5, removable: true }, "decrement")).toEqual({
      type: "remove",
    });

    expect(stepQuantityPicker({ value: 4, min: 1, max: 5, step: 3 }, "increment")).toEqual({
      type: "change",
      value: 5,
    });

    expect(stepQuantityPicker({ value: 5, min: 1, max: 5 }, "increment")).toEqual({ type: "noop" });

    expect(
      stepQuantityPicker({ value: 2, min: 1, max: 5, loading: { decrement: true } }, "decrement"),
    ).toEqual({ type: "noop" });

    expect(stepQuantityPicker({ value: 2, min: 1, max: 5, readOnly: true }, "increment")).toEqual({
      type: "noop",
    });
  });
});
