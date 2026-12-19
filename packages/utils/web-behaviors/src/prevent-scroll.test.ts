import { describe, expect, it } from "bun:test";
import { getScrollParent, isScrollable, lockScroll } from "./prevent-scroll";

describe("prevent-scroll", () => {
  it("reference-counts nested scroll locks and restores overflow on last unlock", () => {
    document.documentElement.style.overflow = "";

    const unlockA = lockScroll();
    expect(document.documentElement.style.overflow).toBe("hidden");

    const unlockB = lockScroll();
    expect(document.documentElement.style.overflow).toBe("hidden");

    unlockA();
    expect(document.documentElement.style.overflow).toBe("hidden");

    // Duplicate unlockA is a no-op
    unlockA();
    expect(document.documentElement.style.overflow).toBe("hidden");

    unlockB();
    expect(document.documentElement.style.overflow).toBe("");
  });

  it("skips locking when disabled and identifies scrollable parents", () => {
    const unlock = lockScroll({ isDisabled: true });
    expect(document.documentElement.style.overflow).toBe("");
    unlock();

    const parent = document.createElement("div");
    parent.style.overflowY = "auto";
    const child = document.createElement("span");
    parent.appendChild(child);
    document.body.appendChild(parent);

    expect(isScrollable(parent)).toBe(true);
    expect(getScrollParent(child)).toBe(parent);
    parent.remove();
  });
});
