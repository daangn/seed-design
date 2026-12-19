import { describe, expect, it, mock } from "bun:test";
import {
  findEnabledIndex,
  findFirstEnabledIndex,
  findLastEnabledIndex,
  findSelectedIndex,
  getOptionLabelText,
  getOptionValue,
  isActivationKey,
  isDisabledOptionElement,
  matchTypeaheadIndex,
  scrollElementIntoContainerView,
  shouldHighlightOnPointerMove,
  stepTypeaheadBuffer,
} from "./list-navigation";

describe("list-navigation", () => {
  it("scans enabled/selected options and reads data-value / label text", () => {
    const a = document.createElement("div");
    a.setAttribute("data-value", "a");
    a.setAttribute("aria-disabled", "true");
    a.textContent = "Apple";

    const b = document.createElement("div");
    b.setAttribute("data-value", "b");
    b.setAttribute("data-text", "Banana");

    const c = document.createElement("div");
    c.setAttribute("data-value", "c");
    c.textContent = "  Cherry ";

    const elements = [a, b, c];
    expect(isDisabledOptionElement(a)).toBe(true);
    expect(isDisabledOptionElement(b)).toBe(false);
    expect(getOptionValue(b)).toBe("b");
    expect(getOptionLabelText(b)).toBe("Banana");
    expect(getOptionLabelText(c)).toBe("Cherry");
    expect(findSelectedIndex(elements, ["c", "b"])).toBe(1);
    expect(findFirstEnabledIndex(elements)).toBe(1);
    expect(findLastEnabledIndex(elements)).toBe(2);
    expect(findEnabledIndex(elements, 2, 1)).toBe(1);
    expect(shouldHighlightOnPointerMove("mouse")).toBe(true);
    expect(shouldHighlightOnPointerMove("touch")).toBe(false);
    expect(isActivationKey("Enter")).toBe(true);
    expect(isActivationKey(" ")).toBe(true);
  });

  it("matches typeahead queries including repeated single-char cycling and buffer timeout", () => {
    const items = [
      { label: "Apple" },
      { label: "Apricot", disabled: true },
      { label: "Avocado" },
      { label: "Banana" },
    ];

    expect(matchTypeaheadIndex(items, "a", -1)).toBe(0);
    expect(matchTypeaheadIndex(items, "aa", 0)).toBe(2);
    expect(matchTypeaheadIndex(items, "av", 0)).toBe(2);
    expect(matchTypeaheadIndex(items, "z", 0)).toBeNull();

    expect(stepTypeaheadBuffer("a", "v", 200, 500)).toBe("av");
    expect(stepTypeaheadBuffer("a", "b", 600, 500)).toBe("b");
  });

  it("scrolls an overflowing item into container view respecting scroll-padding and scroll-margin", () => {
    const container = document.createElement("div");
    const item = document.createElement("button");
    container.appendChild(item);
    document.body.appendChild(container);

    container.style.scrollPaddingRight = "20px";
    item.style.scrollMarginRight = "10px";

    Object.defineProperty(item, "offsetLeft", { value: 350 });
    Object.defineProperty(item, "offsetWidth", { value: 100 });
    Object.defineProperty(container, "scrollLeft", { value: 0 });
    Object.defineProperty(container, "clientWidth", { value: 400 });

    const scrollTo = mock();
    container.scrollTo = scrollTo;

    scrollElementIntoContainerView(container, item, { axis: "horizontal" });
    expect(scrollTo).toHaveBeenCalledWith({ left: 80, behavior: "smooth" });
    container.remove();
  });
});
