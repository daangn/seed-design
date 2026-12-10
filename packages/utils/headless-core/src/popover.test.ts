import { describe, expect, it, mock } from "bun:test";
import { normalizePositioning, popoverPrimitive } from "./popover";

describe("popoverPrimitive", () => {
  it("rejects outside closes while closeOnInteractOutside is false", () => {
    const onOpenChange = mock(() => {});

    const instance = popoverPrimitive.create({
      defaultOpen: true,
      closeOnInteractOutside: false,
      onOpenChange,
    });

    expect(instance.api.setOpen(false, { reason: "interactOutside" })).toBe(false);
    expect(instance.api.setOpen(false, { reason: "focusOut" })).toBe(false);
    expect(onOpenChange).not.toHaveBeenCalled();
    expect(instance.get().open).toBe(true);
  });

  it("allows a close without a reason while closeOnInteractOutside is false", () => {
    const instance = popoverPrimitive.create({ defaultOpen: true, closeOnInteractOutside: false });

    expect(instance.api.setOpen(false)).toBe(true);
    expect(instance.get().open).toBe(false);
  });

  it("allows a trigger close while closeOnInteractOutside is false", () => {
    const onOpenChange = mock(() => {});

    const instance = popoverPrimitive.create({
      defaultOpen: true,
      closeOnInteractOutside: false,
      onOpenChange,
    });

    expect(instance.api.toggle()).toBe(true);
    expect(onOpenChange).toHaveBeenCalledWith(false, { reason: "trigger" });
    expect(instance.get().open).toBe(false);
  });

  it("closes on outside interaction by default", () => {
    const instance = popoverPrimitive.create({ defaultOpen: true });

    expect(instance.api.setOpen(false, { reason: "interactOutside" })).toBe(true);
    expect(instance.get().open).toBe(false);
  });
});

describe("normalizePositioning", () => {
  it("defaults to bottom with bestFit flip", () => {
    expect(normalizePositioning({})).toEqual({
      placement: "bottom",
      flip: { fallbackStrategy: "bestFit" },
    });
  });

  it("disables flip", () => {
    expect(normalizePositioning({ placement: "top", flip: false })).toEqual({
      placement: "top",
      flip: false,
    });
  });

  it("reads web fallback placements", () => {
    expect(normalizePositioning({ flip: ["top", "left"] }).flip).toEqual({
      fallbackStrategy: "bestFit",
      fallbackPlacements: ["top", "left"],
    });
  });

  it("reads Lynx flip objects", () => {
    expect(normalizePositioning({ flip: { fallbackStrategy: "initialPlacement" } }).flip).toEqual({
      fallbackStrategy: "initialPlacement",
    });

    expect(normalizePositioning({ flip: { fallbackPlacements: ["top"] } }).flip).toEqual({
      fallbackStrategy: "bestFit",
      fallbackPlacements: ["top"],
    });
  });
});
