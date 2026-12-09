import { describe, expect, it, mock } from "bun:test";
import { checkboxPrimitive } from "./checkbox";

describe("checkboxPrimitive", () => {
  it("toggle is a no-op while disabled, setChecked is not", () => {
    const onCheckedChange = mock(() => {});
    const instance = checkboxPrimitive.create({ disabled: true, onCheckedChange });

    expect(instance.api.toggle()).toBe(false);
    expect(instance.get().checked).toBe(false);

    expect(instance.api.setChecked(true)).toBe(true);
    expect(onCheckedChange).toHaveBeenCalledWith(true);
    expect(instance.get().checked).toBe(true);
  });

  it("toggle ignores indeterminate", () => {
    const instance = checkboxPrimitive.create({ defaultChecked: true, indeterminate: true });

    instance.api.toggle();
    expect(instance.get().checked).toBe(false);
  });
});
