import { describe, expect, it, mock } from "bun:test";
import { navigationMenuPrimitive } from "./navigationMenu";

const { slots } = navigationMenuPrimitive.definition;

describe("navigationMenuPrimitive", () => {
  it("keeps the item opened after a late close of the previous one", () => {
    const onValueChange = mock((_value: string | null) => {});
    const instance = navigationMenuPrimitive.create({ onValueChange });

    instance.api.setItemOpen("a", true);
    instance.api.setItemOpen("b", true);
    expect(instance.api.setItemOpen("a", false)).toBe(false);
    expect(slots.item(instance.get(), instance.options(), "b")).toEqual({ open: true });

    expect(instance.api.setItemOpen("b", false)).toBe(true);
    expect(onValueChange.mock.calls).toEqual([["a"], ["b"], [null]]);
  });

  it("passes an updater the value the controlled owner has not committed yet", () => {
    const onValueChange = mock((_value: string | null) => {});
    const instance = navigationMenuPrimitive.create({ value: "a", onValueChange });

    instance.api.setItemOpen("b", true);
    expect(instance.api.setValue((previous) => (previous === "a" ? null : previous))).toBe(false);
    expect(onValueChange.mock.calls).toEqual([["b"]]);
  });
});
