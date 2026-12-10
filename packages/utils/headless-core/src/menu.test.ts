import { describe, expect, it, mock } from "bun:test";
import { menuPrimitive } from "./menu";

describe("menuPrimitive", () => {
  it("rejects opening while disabled but still closes", () => {
    const onOpenChange = mock(() => {});
    const closed = menuPrimitive.create({ disabled: true, onOpenChange });

    expect(closed.api.toggle()).toBe(false);
    expect(closed.api.setOpen(true, { reason: "trigger" })).toBe(false);
    expect(onOpenChange).not.toHaveBeenCalled();

    const open = menuPrimitive.create({ defaultOpen: true, disabled: true, onOpenChange });

    expect(open.api.setOpen(false, { reason: "interactOutside" })).toBe(true);
    expect(onOpenChange).toHaveBeenCalledWith(false, { reason: "interactOutside" });
  });

  it("closes on item selection regardless of how the menu opened", () => {
    const onOpenChange = mock(() => {});
    const instance = menuPrimitive.create({ defaultOpen: true, onOpenChange });

    expect(instance.api.setOpen(false, { reason: "itemClick" })).toBe(true);
    expect(onOpenChange).toHaveBeenCalledWith(false, { reason: "itemClick" });
    expect(instance.get().open).toBe(false);
  });

  it("reports the trigger reason from toggle", () => {
    const onOpenChange = mock(() => {});
    const instance = menuPrimitive.create({ onOpenChange });

    expect(instance.api.toggle()).toBe(true);
    expect(onOpenChange).toHaveBeenCalledWith(true, { reason: "trigger" });
  });

  it("exposes the disabled option to the trigger and item slots", () => {
    const { slots } = menuPrimitive.definition;

    expect(slots.trigger({ open: true }, { disabled: true })).toEqual({
      open: true,
      disabled: true,
    });

    expect(slots.item({ open: true }, {})).toEqual({ disabled: false });
  });
});
