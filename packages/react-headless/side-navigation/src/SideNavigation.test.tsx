import { act, render } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterAll, describe, expect, it, mock } from "bun:test";

import {
  SideNavigationItemCollapsibleContent,
  SideNavigationItemCollapsibleRoot,
  SideNavigationItemCollapsibleTrigger,
  SideNavigationProvider,
  SideNavigationRoot,
  SideNavigationTrigger,
} from "./SideNavigation";
import {
  useSideNavigationContext,
  type UseSideNavigationContext,
} from "./useSideNavigationContext";

class ResizeObserver {
  observe() {}
  unobserve() {}
  disconnect() {}
}

let context: UseSideNavigationContext | null = null;

function CaptureContext() {
  context = useSideNavigationContext();
  return null;
}

function setUp(props: { onCollapsedChange?: (collapsed: boolean) => void } = {}) {
  return {
    user: userEvent.setup(),
    ...render(
      <SideNavigationProvider onCollapsedChange={props.onCollapsedChange}>
        <CaptureContext />
        <SideNavigationRoot data-testid="root">
          <SideNavigationTrigger>Collapse</SideNavigationTrigger>
          <SideNavigationItemCollapsibleRoot>
            <SideNavigationItemCollapsibleTrigger>Item</SideNavigationItemCollapsibleTrigger>
            <SideNavigationItemCollapsibleContent>Content</SideNavigationItemCollapsibleContent>
          </SideNavigationItemCollapsibleRoot>
        </SideNavigationRoot>
      </SideNavigationProvider>,
    ),
  };
}

describe("SideNavigation", () => {
  const originalResizeObserver = window.ResizeObserver;
  window.ResizeObserver = ResizeObserver;

  afterAll(() => {
    window.ResizeObserver = originalResizeObserver;
  });

  it("setCollapsed accepts a functional updater and skips unchanged values", () => {
    const onCollapsedChange = mock();
    const { getByTestId } = setUp({ onCollapsedChange });

    act(() => context?.setCollapsed((prev) => !prev));
    expect(getByTestId("root")).toHaveAttribute("data-side-navigation-state", "collapsed");
    expect(onCollapsedChange.mock.calls).toEqual([[true]]);

    act(() => context?.setCollapsed(true));
    expect(onCollapsedChange.mock.calls).toEqual([[true]]);
  });

  it("keeps the item collapsible closed while collapsed and restores the user's open intent", async () => {
    const { getByRole, user } = setUp();
    const itemTrigger = getByRole("button", { name: "Item" });

    await user.click(itemTrigger);
    expect(itemTrigger).toHaveAttribute("aria-expanded", "true");

    await user.click(getByRole("button", { name: "Collapse" }));
    expect(itemTrigger).toHaveAttribute("aria-expanded", "false");

    await user.click(getByRole("button", { name: "Collapse" }));
    expect(itemTrigger).toHaveAttribute("aria-expanded", "true");
  });
});
