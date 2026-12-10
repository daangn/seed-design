import { describe, expect, it, mock } from "bun:test";
import { segmentedControlPrimitive } from "./segmentedControl";

const { slots } = segmentedControlPrimitive.definition;

describe("segmentedControlPrimitive", () => {
  it("selects one value and never deselects through the user path", () => {
    const onValueChange = mock(() => {});
    const instance = segmentedControlPrimitive.create({ defaultValue: "a", onValueChange });

    expect(instance.api.select("a")).toBe(false);
    expect(instance.api.select("b")).toBe(true);
    expect(onValueChange).toHaveBeenCalledTimes(1);
    expect(onValueChange).toHaveBeenCalledWith("b");
    expect(slots.item(instance.get(), instance.options(), "a")).toEqual({ checked: false });
    expect(slots.item(instance.get(), instance.options(), "b")).toEqual({ checked: true });
  });

  it("locks only the user path while disabled", () => {
    const instance = segmentedControlPrimitive.create({ defaultValue: "a", disabled: true });

    expect(instance.api.select("b")).toBe(false);
    expect(instance.get().value).toBe("a");

    expect(instance.api.setValue("b")).toBe(true);
    expect(slots.root(instance.get(), instance.options())).toEqual({ value: "b", disabled: true });
  });

  it("clears the selection through setValue without reporting it", () => {
    const onValueChange = mock(() => {});
    const instance = segmentedControlPrimitive.create({ defaultValue: "a", onValueChange });

    expect(instance.api.setValue(undefined)).toBe(true);
    expect(instance.get().value).toBeUndefined();
    expect(instance.api.setValue(undefined)).toBe(false);
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it("reports a controlled change without writing it", () => {
    const onValueChange = mock(() => {});
    const instance = segmentedControlPrimitive.create({ value: "a", onValueChange });

    expect(instance.api.select("b")).toBe(true);
    expect(onValueChange).toHaveBeenCalledWith("b");

    instance.syncControlled();
    expect(instance.get().value).toBe("a");
  });
});
