import { describe, expect, it, mock } from "bun:test";
import { switchPrimitive } from "./switch";

describe("switchPrimitive", () => {
  it("toggle is a no-op while disabled, setChecked is not", () => {
    const onCheckedChange = mock(() => {});
    const instance = switchPrimitive.create({ disabled: true, onCheckedChange });

    expect(instance.api.toggle()).toBe(false);
    expect(instance.get().checked).toBe(false);

    expect(instance.api.setChecked(true)).toBe(true);
    expect(onCheckedChange).toHaveBeenCalledWith(true);
    expect(instance.get().checked).toBe(true);
  });

  it("toggles checked state when enabled", () => {
    const onCheckedChange = mock(() => {});
    const instance = switchPrimitive.create({ defaultChecked: false, onCheckedChange });

    expect(instance.api.toggle()).toBe(true);
    expect(instance.get().checked).toBe(true);
    expect(onCheckedChange).toHaveBeenCalledWith(true);

    expect(instance.api.toggle()).toBe(true);
    expect(instance.get().checked).toBe(false);
    expect(onCheckedChange).toHaveBeenCalledWith(false);
  });
});
