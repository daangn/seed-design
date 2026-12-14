import { describe, expect, it, mock } from "bun:test";
import { tabsContentValues, tabsPrimitive } from "./tabs";

const { slots } = tabsPrimitive.definition;

describe("tabsPrimitive", () => {
  it("selects one value and reports only changes", () => {
    const onValueChange = mock(() => {});
    const instance = tabsPrimitive.create({ defaultValue: "a", onValueChange });

    expect(instance.api.setValue("a")).toBe(false);
    expect(instance.api.setValue("b")).toBe(true);
    expect(onValueChange).toHaveBeenCalledTimes(1);
    expect(onValueChange).toHaveBeenCalledWith("b");
    expect(slots.trigger(instance.get(), instance.options(), "a")).toEqual({ selected: false });
    expect(slots.content(instance.get(), instance.options(), "b")).toEqual({ selected: true });
  });

  it("selects nothing without a default value", () => {
    expect(tabsPrimitive.create({}).get().value).toBeUndefined();
  });

  it("reports a controlled change without writing it", () => {
    const onValueChange = mock(() => {});
    const instance = tabsPrimitive.create({ value: "a", onValueChange });

    expect(instance.api.setValue("b")).toBe(true);
    expect(onValueChange).toHaveBeenCalledWith("b");

    instance.syncControlled();
    expect(instance.get().value).toBe("a");
  });
});

const triggers = [
  { value: "a" },
  { value: "b", disabled: true },
  { value: "c" },
  { value: "d", disabled: false },
];

describe("tabs disabled-trigger rule", () => {
  it("indexes contents in content order without disabled triggers' contents", () => {
    expect(tabsContentValues(["d", "c", "b", "a", "orphan"], triggers)).toEqual([
      "d",
      "c",
      "a",
      "orphan",
    ]);
  });
});
