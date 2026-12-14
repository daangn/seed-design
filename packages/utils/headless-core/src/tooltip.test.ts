import { describe, expect, it, mock } from "bun:test";
import { tooltipPrimitive } from "./tooltip";

describe("tooltipPrimitive", () => {
  it("accepts a close with any reason and reports it", () => {
    const onOpenChange = mock(() => {});
    const instance = tooltipPrimitive.create({ onOpenChange });

    expect(instance.api.setOpen(true)).toBe(true);
    expect(onOpenChange).toHaveBeenLastCalledWith(true);

    expect(instance.api.setOpen(false, { reason: "escape" })).toBe(true);
    expect(onOpenChange).toHaveBeenLastCalledWith(false, { reason: "escape" });

    instance.api.setOpen(true);
    expect(instance.api.setOpen(false, { reason: "outside-press" })).toBe(true);
    expect(tooltipPrimitive.definition.slots.content(instance.get())).toEqual({ open: false });
  });
});
