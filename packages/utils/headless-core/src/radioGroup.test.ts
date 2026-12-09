import { describe, expect, it, mock } from "bun:test";
import { radioGroupPrimitive } from "./radioGroup";

const { slots } = radioGroupPrimitive.definition;

describe("radioGroupPrimitive", () => {
  it("selects one value and never deselects through the user path", () => {
    const onValueChange = mock(() => {});
    const instance = radioGroupPrimitive.create({ defaultValue: "a", onValueChange });

    expect(instance.api.select("a")).toBe(false);
    expect(instance.api.select("b")).toBe(true);
    expect(onValueChange).toHaveBeenCalledTimes(1);
    expect(onValueChange).toHaveBeenCalledWith("b");
    expect(slots.item(instance.get(), instance.options(), "a")).toEqual({ checked: false });
    expect(slots.item(instance.get(), instance.options(), "b")).toEqual({ checked: true });
  });

  it("locks only the user path when the root is disabled", () => {
    const instance = radioGroupPrimitive.create({ defaultValue: "a", disabled: true });

    expect(instance.api.select("b")).toBe(false);
    expect(instance.get().value).toBe("a");
    expect(instance.api.setValue("b")).toBe(true);
    expect(slots.root(instance.get(), instance.options())).toEqual({
      value: "b",
      disabled: true,
      invalid: false,
    });
  });

  it("reports a controlled change without writing it", () => {
    const onValueChange = mock(() => {});
    const instance = radioGroupPrimitive.create({ value: "a", onValueChange });

    expect(instance.api.select("b")).toBe(true);
    expect(onValueChange).toHaveBeenCalledWith("b");
    expect(instance.get().value).toBe("a");
    expect(instance.version()).toBe(0);
  });
});
