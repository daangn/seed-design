import { describe, expect, it } from "bun:test";
import {
  findOwnedElementByValue,
  getEnabledElementValues,
  isElementDisabled,
  queryOwnedEnabledElements,
  resolveRovingDirection,
  stepRovingIndex,
  stepRovingValue,
} from "./roving-focus";

describe("roving-focus", () => {
  it("queries enabled owned elements and escapes special characters in ownerId/data-value", () => {
    const root = document.createElement("div");
    const a = document.createElement("button");
    a.setAttribute("data-ownedby", "tabs:r1:list");
    a.setAttribute("data-value", 'tab "one"');

    const b = document.createElement("button");
    b.setAttribute("data-ownedby", "tabs:r1:list");
    b.setAttribute("data-value", "disabled");
    b.setAttribute("aria-disabled", "true");

    const c = document.createElement("button");
    c.setAttribute("data-ownedby", "tabs:r1:list");
    c.setAttribute("data-value", "hidden");
    c.setAttribute("hidden", "");

    root.append(a, b, c);

    expect(isElementDisabled(a)).toBe(false);
    expect(isElementDisabled(b)).toBe(true);
    expect(isElementDisabled(c)).toBe(true);
    expect(queryOwnedEnabledElements(root, "tabs:r1:list")).toEqual([a]);
    expect(getEnabledElementValues(root, "tabs:r1:list")).toEqual(['tab "one"']);
    expect(findOwnedElementByValue(root, 'tab "one"', "tabs:r1:list")).toBe(a);
  });

  it("reverses horizontal arrow keys in RTL and supports both orientations", () => {
    expect(resolveRovingDirection("ArrowLeft", "horizontal", "ltr")).toBe("prev");
    expect(resolveRovingDirection("ArrowRight", "horizontal", "ltr")).toBe("next");
    expect(resolveRovingDirection("ArrowLeft", "horizontal", "rtl")).toBe("next");
    expect(resolveRovingDirection("ArrowRight", "horizontal", "rtl")).toBe("prev");
    expect(resolveRovingDirection("ArrowUp", "both", "rtl")).toBe("prev");
    expect(resolveRovingDirection("ArrowDown", "both", "rtl")).toBe("next");
    expect(resolveRovingDirection("Home", "vertical")).toBe("first");
    expect(resolveRovingDirection("End", "horizontal")).toBe("last");
  });

  it("steps indices and values with loop and non-loop clamping", () => {
    expect(stepRovingIndex(0, 3, -1)).toBe(2);
    expect(stepRovingIndex(0, 3, -1, { loop: false })).toBe(0);
    expect(stepRovingValue(["a", "b", "c"], "c", "next")).toBe("a");
    expect(stepRovingValue(["a", "b", "c"], "c", "next", { loop: false })).toBe("c");
  });
});
