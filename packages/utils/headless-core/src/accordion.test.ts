import { describe, expect, it, mock } from "bun:test";
import { accordionPrimitive } from "./accordion";

describe("accordionPrimitive", () => {
  it("opens, switches, and closes items in single mode", () => {
    const onValuesChange = mock(() => {});
    const instance = accordionPrimitive.create({ onValuesChange });

    expect(instance.api.toggle("a")).toBe(true);
    expect(instance.get().values).toEqual(["a"]);
    expect(onValuesChange).toHaveBeenLastCalledWith(["a"]);

    expect(instance.api.toggle("b")).toBe(true);
    expect(instance.get().values).toEqual(["b"]);
    expect(onValuesChange).toHaveBeenLastCalledWith(["b"]);

    expect(instance.api.toggle("b")).toBe(true);
    expect(instance.get().values).toEqual([]);
    expect(onValuesChange).toHaveBeenLastCalledWith([]);
  });

  it("treats only the first value as open in single mode slots", () => {
    const instance = accordionPrimitive.create({ defaultValues: ["a", "b"], multiple: false });
    const rootSlot = accordionPrimitive.definition.slots.root(instance.get(), instance.options());

    expect(rootSlot).toEqual({ values: ["a"], disabled: false, multiple: false });

    expect(
      accordionPrimitive.definition.slots.item(instance.get(), instance.options(), "a"),
    ).toEqual({ open: true });

    expect(
      accordionPrimitive.definition.slots.item(instance.get(), instance.options(), "b"),
    ).toEqual({ open: false });
  });

  it("supports opening and closing multiple items in multiple mode", () => {
    const instance = accordionPrimitive.create({ defaultValues: ["a"], multiple: true });

    expect(instance.api.toggle("b")).toBe(true);
    expect(instance.get().values).toEqual(["a", "b"]);

    expect(
      accordionPrimitive.definition.slots.item(instance.get(), instance.options(), "a"),
    ).toEqual({ open: true });

    expect(
      accordionPrimitive.definition.slots.item(instance.get(), instance.options(), "b"),
    ).toEqual({ open: true });

    expect(instance.api.toggle("a")).toBe(true);
    expect(instance.get().values).toEqual(["b"]);
  });

  it("locks toggle while disabled, while open and close remain programmatic", () => {
    const onValuesChange = mock(() => {});
    const instance = accordionPrimitive.create({ disabled: true, multiple: true, onValuesChange });

    expect(instance.api.toggle("a")).toBe(false);
    expect(instance.get().values).toEqual([]);
    expect(onValuesChange).not.toHaveBeenCalled();

    expect(instance.api.open("a")).toBe(true);
    expect(instance.get().values).toEqual(["a"]);
    expect(onValuesChange).toHaveBeenLastCalledWith(["a"]);

    expect(instance.api.open("a")).toBe(false);

    expect(instance.api.close("a")).toBe(true);
    expect(instance.get().values).toEqual([]);
    expect(onValuesChange).toHaveBeenLastCalledWith([]);

    expect(instance.api.close("a")).toBe(false);
  });

  it("calls onValuesChange in controlled mode and syncs back on syncControlled", () => {
    const onValuesChange = mock(() => {});

    const instance = accordionPrimitive.create({
      values: ["a"],
      multiple: true,
      onValuesChange,
    });

    expect(instance.api.toggle("b")).toBe(true);
    expect(onValuesChange).toHaveBeenCalledWith(["a", "b"]);
    // Pending overlay keeps the latest value within the same tick until syncControlled.
    expect(instance.get().values).toEqual(["a", "b"]);

    instance.syncControlled();
    expect(instance.get().values).toEqual(["a"]);
  });
});
