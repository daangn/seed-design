import { describe, expect, it, mock } from "bun:test";
import type { DismissReason } from "./behaviors";
import { dialogDismissPolicy, dialogPrimitive } from "./dialog";

const { slots } = dialogPrimitive.definition;

function closeWith(reason: DismissReason | undefined, options = {}) {
  const instance = dialogPrimitive.create({ defaultOpen: true, ...options });
  const closed = instance.api.setOpen(false, reason && { reason });

  expect(instance.get().open).toBe(!closed);
  return closed;
}

describe("dialogPrimitive", () => {
  it("closes for every reason by default", () => {
    for (const reason of ["escape", "back", "outside-press", "focus-out", "cascade"] as const) {
      expect(closeWith(reason)).toBe(true);
    }
  });

  it("rejects escape and back closes while closeOnEscape is false", () => {
    expect(closeWith("escape", { closeOnEscape: false })).toBe(false);
    expect(closeWith("back", { closeOnEscape: false })).toBe(false);
    expect(closeWith("outside-press", { closeOnEscape: false })).toBe(true);
  });

  it("rejects outside closes while closeOnInteractOutside is false", () => {
    const onOpenChange = mock(() => {});
    const options = { closeOnInteractOutside: false, onOpenChange };

    expect(closeWith("outside-press", options)).toBe(false);
    expect(closeWith("focus-out", options)).toBe(false);
    expect(onOpenChange).not.toHaveBeenCalled();
    expect(closeWith("escape", options)).toBe(true);
  });

  it("allows a part's outside press unless its closeOnInteractOutside is false", () => {
    const outsidePress = dialogDismissPolicy["outside-press"];

    expect(outsidePress({})).toBe(true);
    expect(outsidePress({ closeOnInteractOutside: false })).toBe(false);
  });

  it("keeps trigger, close button, cascade, and reason-less closes while both rules are off", () => {
    const options = { closeOnEscape: false, closeOnInteractOutside: false };

    for (const reason of ["trigger", "close-button", "cascade", undefined] as const) {
      expect(closeWith(reason, options)).toBe(true);
    }
  });

  it("reports the reason with the change", () => {
    const onOpenChange = mock(() => {});
    const instance = dialogPrimitive.create({ onOpenChange });

    expect(instance.api.setOpen(true, { reason: "trigger" })).toBe(true);
    expect(onOpenChange).toHaveBeenCalledWith(true, { reason: "trigger" });
    expect(instance.api.setOpen(true, { reason: "trigger" })).toBe(false);
    expect(onOpenChange).toHaveBeenCalledTimes(1);
  });

  it("exposes the close rules on the content slot", () => {
    const instance = dialogPrimitive.create({ defaultOpen: true, closeOnInteractOutside: false });

    expect(slots.content(instance.get(), instance.options())).toEqual({
      open: true,
      closeOnEscape: true,
      closeOnInteractOutside: false,
    });

    expect(slots.trigger(instance.get())).toEqual({ open: true });
  });
});
