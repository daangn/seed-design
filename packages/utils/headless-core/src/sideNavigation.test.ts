import { describe, expect, it, mock } from "bun:test";
import { sideNavigationPrimitive } from "./sideNavigation";

const { slots } = sideNavigationPrimitive.definition;

describe("sideNavigationPrimitive", () => {
  it("starts expanded, toggles collapsed, and reports only changes", () => {
    const onCollapsedChange = mock(() => {});
    const instance = sideNavigationPrimitive.create({ onCollapsedChange });

    expect(slots.root(instance.get())).toEqual({ collapsed: false });

    expect(instance.api.toggle()).toBe(true);
    expect(onCollapsedChange).toHaveBeenLastCalledWith(true);
    expect(slots.root(instance.get())).toEqual({ collapsed: true });

    expect(instance.api.setCollapsed(true)).toBe(false);
    expect(onCollapsedChange).toHaveBeenCalledTimes(1);
  });
});
