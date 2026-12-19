import { describe, expect, it } from "bun:test";
import {
  captureFocusRestore,
  containsComposedTarget,
  getFirstTabbableElement,
  getFocusableElements,
  getTabbableElements,
} from "./focus-management";

describe("focus-management", () => {
  it("filters focusable and tabbable elements excluding disabled, hidden, inert, and tabindex=-1", () => {
    const container = document.createElement("div");
    const disabledBtn = document.createElement("button");
    disabledBtn.disabled = true;

    const negativeTab = document.createElement("div");
    negativeTab.tabIndex = -1;

    const hiddenBtn = document.createElement("button");
    hiddenBtn.hidden = true;

    const validBtn = document.createElement("button");
    const validInput = document.createElement("input");

    container.append(disabledBtn, negativeTab, hiddenBtn, validBtn, validInput);
    document.body.appendChild(container);

    expect(getFocusableElements(container)).toEqual([negativeTab, validBtn, validInput]);
    expect(getTabbableElements(container)).toEqual([validBtn, validInput]);
    expect(getFirstTabbableElement(container)).toBe(validBtn);

    container.remove();
  });

  it("captures and restores focus to a still-connected element and checks containment", () => {
    const root = document.createElement("div");
    const trigger = document.createElement("button");
    const other = document.createElement("button");
    root.appendChild(trigger);
    document.body.append(root, other);

    trigger.focus();
    const restore = captureFocusRestore(document);
    other.focus();
    expect(document.activeElement).toBe(other);

    restore();
    expect(document.activeElement).toBe(trigger);

    expect(containsComposedTarget(root, trigger)).toBe(true);
    expect(containsComposedTarget(root, other)).toBe(false);

    root.remove();
    other.remove();
  });
});
