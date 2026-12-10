import { describe, expect, it, mock } from "bun:test";
import type { DismissReason } from "./behaviors";
import {
  createSheetPrimitive,
  sheetDismissPolicy,
  sheetDismissReasons,
  sheetPrimitive,
  type SheetOpenChangeReason,
} from "./sheet";

describe("sheetPrimitive", () => {
  it("rejects escape, outside, and drag closes while not dismissible", () => {
    const onOpenChange = mock(() => {});
    const instance = sheetPrimitive.create({ defaultOpen: true, dismissible: false, onOpenChange });

    expect(instance.api.setOpen(false, { reason: "escapeKeyDown" })).toBe(false);
    expect(instance.api.setOpen(false, { reason: "interactOutside" })).toBe(false);
    expect(instance.api.setOpen(false, { reason: "drag" })).toBe(false);
    expect(onOpenChange).not.toHaveBeenCalled();
    expect(instance.get().open).toBe(true);
  });

  it("allows close button, cascade, and reason-less closes while not dismissible", () => {
    for (const details of [
      { reason: "closeButton" },
      { reason: "cascadeDismiss" },
      undefined,
    ] as const) {
      const instance = sheetPrimitive.create({ defaultOpen: true, dismissible: false });

      expect(instance.api.setOpen(false, details)).toBe(true);
      expect(instance.get().open).toBe(false);
    }
  });

  it("rejects escape and outside closes when their own option is false", () => {
    const instance = sheetPrimitive.create({
      defaultOpen: true,
      closeOnEscape: false,
      closeOnInteractOutside: false,
    });

    expect(instance.api.setOpen(false, { reason: "escapeKeyDown" })).toBe(false);
    expect(instance.api.setOpen(false, { reason: "interactOutside" })).toBe(false);
    expect(instance.api.setOpen(false, { reason: "drag" })).toBe(true);
  });

  it("keeps a snap index apart from the open state", () => {
    const onSnapIndexChange = mock(() => {});
    const instance = sheetPrimitive.create({ defaultSnapIndex: 0, onSnapIndexChange });

    expect(instance.api.setSnapIndex(1)).toBe(true);
    expect(onSnapIndexChange).toHaveBeenCalledWith(1);
    expect(instance.get()).toMatchObject({ open: false, snapIndex: 1 });
    expect(sheetPrimitive.create({}).get().snapIndex).toBeNull();
  });

  it("moves the presence phase with the open state", () => {
    const instance = sheetPrimitive.create({});

    instance.api.setOpen(true);
    expect(instance.get()).toMatchObject({ mounted: true, phase: "entering", openEpoch: 1 });

    instance.api.settle(1);
    instance.api.setOpen(false);
    expect(instance.get().phase).toBe("leaving");

    instance.api.settle(1);
    expect(instance.get()).toMatchObject({ mounted: false, phase: "left" });
  });
});

describe("createSheetPrimitive", () => {
  it("judges a platform-only reason with the widened policy", () => {
    const handlePrimitive = createSheetPrimitive<
      SheetOpenChangeReason | "handleClick",
      DismissReason | "handle-press"
    >(
      { ...sheetDismissReasons, handleClick: "handle-press" },
      { ...sheetDismissPolicy, "handle-press": (options) => options.dismissible ?? true },
    );

    const instance = handlePrimitive.create({ defaultOpen: true, dismissible: false });

    expect(instance.api.setOpen(false, { reason: "handleClick" })).toBe(false);
    expect(instance.api.setOpen(false, { reason: "closeButton" })).toBe(true);
  });
});
