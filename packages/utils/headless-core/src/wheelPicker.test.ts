import { describe, expect, it, mock } from "bun:test";
import { getWheelPickerValueText, wheelPickerPrimitive } from "./wheelPicker";

const items = [{ value: "a" }, { value: "b" }, { value: "c" }];
const { slots } = wheelPickerPrimitive.definition;

describe("wheelPickerPrimitive", () => {
  it("falls back to the first item for a value outside the items", () => {
    const instance = wheelPickerPrimitive.create({ items, defaultValue: "z" });
    expect(instance.get().value).toBe("a");

    const controlled = wheelPickerPrimitive.create({ items, value: "z" });

    expect(slots.column(controlled.get(), controlled.options())).toEqual({
      index: 0,
      disabled: false,
      readOnly: false,
    });
  });

  it("reports a settle on another item with its stepDelta", () => {
    const onValueChange = mock((_value: string, _details: { stepDelta: number }) => {});
    const instance = wheelPickerPrimitive.create({ items, value: "z", onValueChange });

    expect(instance.api.settle(0, { stepDelta: 0 })).toBe(false);
    expect(instance.api.settle(3, { stepDelta: 3 })).toBe(false);
    expect(instance.api.settle(2, { stepDelta: -1 })).toBe(true);
    expect(onValueChange.mock.calls).toEqual([["c", { stepDelta: -1 }]]);
  });

  it("reports a passed item with its value", () => {
    const onIndexChange = mock((_index: number, _value: string) => {});
    const instance = wheelPickerPrimitive.create({ items, onIndexChange });

    expect(instance.api.pass(3)).toBe(false);
    expect(instance.api.pass(1)).toBe(true);
    expect(onIndexChange.mock.calls).toEqual([[1, "b"]]);
  });

  it.each([{ disabled: true }, { readOnly: true }])(
    "rejects settles and passes while %o",
    (lock) => {
      const onValueChange = mock(() => {});
      const onIndexChange = mock(() => {});

      const instance = wheelPickerPrimitive.create({
        items,
        onValueChange,
        onIndexChange,
        ...lock,
      });

      expect(instance.api.settle(1, { stepDelta: 1 })).toBe(false);
      expect(instance.api.pass(1)).toBe(false);
      expect(onValueChange).not.toHaveBeenCalled();
      expect(onIndexChange).not.toHaveBeenCalled();
    },
  );

  it("marks a column without items disabled", () => {
    const instance = wheelPickerPrimitive.create({ items: [] });
    expect(slots.column(instance.get(), instance.options()).disabled).toBe(true);
  });
});

describe("getWheelPickerValueText", () => {
  it("prefers getValueText, then ariaLabel, then a text label, then the value", () => {
    const item = { value: "7", label: 7, ariaLabel: "seven" };

    expect(getWheelPickerValueText(item, (value) => `${value}h`)).toBe("7h");
    expect(getWheelPickerValueText(item)).toBe("seven");
    expect(getWheelPickerValueText({ value: "7", label: 7 })).toBe("7");
    expect(getWheelPickerValueText({ value: "7", label: {} })).toBe("7");
    expect(getWheelPickerValueText(undefined)).toBeUndefined();
  });
});
