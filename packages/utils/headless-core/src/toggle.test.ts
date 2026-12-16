import { describe, expect, it, mock } from "bun:test";
import { togglePrimitive } from "./toggle";

describe("togglePrimitive", () => {
  it("toggle is a no-op while disabled, setPressed is not", () => {
    const onPressedChange = mock(() => {});
    const instance = togglePrimitive.create({ disabled: true, onPressedChange });

    expect(instance.api.toggle()).toBe(false);
    expect(instance.get().pressed).toBe(false);

    expect(instance.api.setPressed(true)).toBe(true);
    expect(onPressedChange).toHaveBeenCalledWith(true);
    expect(instance.get().pressed).toBe(true);
  });

  it("toggles pressed state when enabled", () => {
    const onPressedChange = mock(() => {});
    const instance = togglePrimitive.create({ defaultPressed: false, onPressedChange });

    expect(instance.api.toggle()).toBe(true);
    expect(instance.get().pressed).toBe(true);
    expect(onPressedChange).toHaveBeenCalledWith(true);

    expect(instance.api.toggle()).toBe(true);
    expect(instance.get().pressed).toBe(false);
    expect(onPressedChange).toHaveBeenCalledWith(false);
  });
});
