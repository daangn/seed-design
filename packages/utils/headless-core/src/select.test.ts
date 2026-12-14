import { describe, expect, it, mock } from "bun:test";
import { createSelectPrimitive, selectPrimitive } from "./select";

describe("selectPrimitive", () => {
  it("rejects opening while disabled or readOnly but still closes", () => {
    for (const lock of [{ disabled: true }, { readOnly: true }]) {
      const onOpenChange = mock(() => {});
      const closed = selectPrimitive.create({ ...lock, onOpenChange });

      expect(closed.api.toggle()).toBe(false);
      expect(onOpenChange).not.toHaveBeenCalled();

      const open = selectPrimitive.create({ ...lock, defaultOpen: true, onOpenChange });

      expect(open.api.setOpen(false, { reason: "outside-press" })).toBe(true);
      expect(onOpenChange).toHaveBeenCalledWith(false, { reason: "outside-press" });
    }
  });

  it("selects one value and closes even when the value stays the same", () => {
    const onValueChange = mock(() => {});
    const onOpenChange = mock(() => {});

    const instance = selectPrimitive.create({
      defaultOpen: true,
      defaultValue: ["a"],
      onValueChange,
      onOpenChange,
    });

    expect(instance.api.select("a")).toBe(false);
    expect(instance.get()).toEqual({ value: ["a"], open: false });
    expect(onValueChange).not.toHaveBeenCalled();
    expect(onOpenChange).toHaveBeenCalledWith(false, { reason: "item-select" });

    instance.api.setOpen(true);
    expect(instance.api.select("b")).toBe(true);
    expect(instance.get()).toEqual({ value: ["b"], open: false });
    expect(onValueChange).toHaveBeenCalledWith(["b"]);
  });

  it("reports the value before the close when selecting in a single select", () => {
    for (const controlled of [{}, { open: true }, { value: [] }, { open: true, value: [] }]) {
      const calls: string[] = [];

      const instance = selectPrimitive.create({
        defaultOpen: true,
        ...controlled,
        onValueChange: () => calls.push("value"),
        onOpenChange: () => calls.push("open"),
      });

      instance.api.select("a");
      expect(calls).toEqual(["value", "open"]);
    }
  });

  it("reports a platform-only close reason passed to createSelectPrimitive", () => {
    const onOpenChange = mock(() => {});

    const instance = createSelectPrimitive<"keyboard-close">().create({
      defaultOpen: true,
      onOpenChange,
    });

    expect(instance.api.setOpen(false, { reason: "keyboard-close" })).toBe(true);
    expect(onOpenChange).toHaveBeenCalledWith(false, { reason: "keyboard-close" });
  });

  it("toggles values and stays open in a multiple select", () => {
    const onValueChange = mock((_value: string[]) => {});
    const onOpenChange = mock(() => {});

    const instance = selectPrimitive.create({
      multiple: true,
      defaultOpen: true,
      onValueChange,
      onOpenChange,
    });

    instance.api.select("a");
    instance.api.select("b");
    instance.api.select("a");

    expect(instance.get()).toEqual({ value: ["b"], open: true });
    expect(onValueChange.mock.calls).toEqual([[["a"]], [["a", "b"]], [["b"]]]);
    expect(onOpenChange).not.toHaveBeenCalled();
  });

  it("ignores select while disabled or readOnly", () => {
    const onOpenChange = mock(() => {});

    const instance = selectPrimitive.create({
      readOnly: true,
      defaultOpen: true,
      defaultValue: ["a"],
      onOpenChange,
    });

    expect(instance.api.select("b")).toBe(false);
    expect(instance.get()).toEqual({ value: ["a"], open: true });
    expect(onOpenChange).not.toHaveBeenCalled();
  });

  it("derives slot state", () => {
    const { slots } = selectPrimitive.definition;
    const state = { value: ["a"], open: true };

    expect(slots.trigger(state, { readOnly: true })).toEqual({ open: true, disabled: true });
    expect(slots.content(state)).toEqual({ open: true });
    expect(slots.item(state, {}, "a")).toEqual({ selected: true, disabled: false });
    expect(slots.item(state, {}, "b")).toEqual({ selected: false, disabled: false });
    expect(slots.item(state, { disabled: true }, "a")).toEqual({ selected: true, disabled: true });
    expect(slots.item(state, { readOnly: true }, "b")).toEqual({ selected: false, disabled: true });
  });
});
