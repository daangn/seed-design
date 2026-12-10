import { describe, expect, it, mock } from "bun:test";
import { assertQuantityPickerOptions, quantityPickerPrimitive } from "./quantityPicker";

const { slots } = quantityPickerPrimitive.definition;

describe("quantityPickerPrimitive", () => {
  it("starts from min without value or defaultValue", () => {
    expect(quantityPickerPrimitive.create({ min: 2, max: 5 }).get().value).toBe(2);
  });

  it("moves by step from the current value without snapping and stops at the bounds", () => {
    const onValueChange = mock((_value: number) => {});

    const instance = quantityPickerPrimitive.create({
      min: 0,
      max: 6,
      step: 4,
      defaultValue: 3,
      onValueChange,
    });

    expect(instance.api.increment()).toBe(true);
    expect(instance.get().value).toBe(6);
    expect(instance.api.increment()).toBe(false);

    instance.api.decrement();
    instance.api.decrement();
    expect(instance.get().value).toBe(0);
    expect(onValueChange.mock.calls).toEqual([[6], [2], [0]]);
  });

  it("decrements to remove at min only when removable", () => {
    const onRemove = mock(() => {});
    const onValueChange = mock((_value: number) => {});

    const removable = quantityPickerPrimitive.create({
      min: 1,
      max: 5,
      removable: true,
      onRemove,
      onValueChange,
    });

    expect(slots.decrement(removable.get(), removable.options())).toEqual({
      disabled: false,
      loading: false,
      isRemoveButton: true,
    });

    expect(removable.api.decrement()).toBe(true);
    expect(onRemove).toHaveBeenCalledTimes(1);
    expect(onValueChange).not.toHaveBeenCalled();
    expect(removable.get().value).toBe(1);

    const plain = quantityPickerPrimitive.create({ min: 1, max: 5, onRemove });
    expect(slots.decrement(plain.get(), plain.options()).disabled).toBe(true);
    expect(plain.api.decrement()).toBe(false);
    expect(plain.api.remove()).toBe(false);
    expect(onRemove).toHaveBeenCalledTimes(1);
  });

  it.each([
    [{ disabled: true }, { decrement: false, increment: false }],
    [{ readOnly: true }, { decrement: false, increment: false }],
    [{ loading: true }, { decrement: false, increment: false }],
    [{ loading: { increment: true } }, { decrement: true, increment: false }],
    [{ loading: { decrement: true } }, { decrement: false, increment: true }],
  ])("blocks actions for %o", (options, allowed) => {
    const onRemove = mock(() => {});

    const instance = quantityPickerPrimitive.create({
      min: 0,
      max: 5,
      defaultValue: 2,
      onRemove,
      ...options,
    });

    expect(instance.api.decrement()).toBe(allowed.decrement);
    expect(instance.api.increment()).toBe(allowed.increment);
    expect(instance.api.remove()).toBe(allowed.decrement);
  });

  it("reports readOnly as disabled buttons but loading separately", () => {
    const readOnly = quantityPickerPrimitive.create({
      min: 0,
      max: 5,
      defaultValue: 2,
      readOnly: true,
    });

    expect(slots.increment(readOnly.get(), readOnly.options())).toEqual({
      disabled: true,
      loading: false,
      isRemoveButton: false,
    });

    const loading = quantityPickerPrimitive.create({
      min: 0,
      max: 5,
      defaultValue: 2,
      loading: { increment: true },
    });

    expect(slots.root(loading.get(), loading.options())).toMatchObject({
      incrementDisabled: false,
      incrementLoading: true,
      decrementLoading: false,
    });
  });

  it("reads the pending controlled value for consecutive actions in one tick", () => {
    const onValueChange = mock((_value: number) => {});
    const instance = quantityPickerPrimitive.create({ min: 0, max: 5, value: 1, onValueChange });

    instance.api.increment();
    instance.api.increment();
    expect(onValueChange.mock.calls).toEqual([[2], [3]]);
  });

  it("clamps setValue to the range without blocking", () => {
    const instance = quantityPickerPrimitive.create({ min: 1, max: 5, disabled: true });

    expect(instance.api.setValue(9)).toBe(true);
    expect(instance.get().value).toBe(5);
    instance.api.setValue(-3);
    expect(instance.get().value).toBe(1);
  });
});

describe("assertQuantityPickerOptions", () => {
  it.each([
    [{ min: 0.5, max: 5 }, "min must be a safe integer"],
    [{ min: 0, max: 5.5 }, "max must be a safe integer"],
    [{ min: 0, max: 5, step: 0.5 }, "step must be a safe integer"],
    [{ min: 0, max: 5, step: 0 }, "step must be greater than 0"],
    [{ min: 5, max: 0 }, "min must be less than or equal to max"],
    [{ min: 0, max: 5, value: 6 }, "value must be between min and max"],
    [{ min: 0, max: 5, defaultValue: -1 }, "defaultValue must be between min and max"],
  ])("rejects %o", (options, message) => {
    expect(() => assertQuantityPickerOptions(options)).toThrow(message);
  });
});
