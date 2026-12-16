import * as FloatingUI from "@floating-ui/react";
import { FocusScope } from "@radix-ui/react-focus-scope";
import { act, render, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterAll, beforeAll, beforeEach, describe, expect, it, mock } from "bun:test";
import type * as React from "react";
import { NavigationMenu } from "./index";
import type { UseNavigationMenuProps } from "./useNavigationMenu";

const actualFloatingUI = { ...FloatingUI };

let setups = 0;
let teardowns = 0;

mock.module("@floating-ui/react", () => ({
  ...actualFloatingUI,
  autoUpdate: (...args: Parameters<typeof actualFloatingUI.autoUpdate>) => {
    setups += 1;
    const cleanup = actualFloatingUI.autoUpdate(...args);

    return () => {
      teardowns += 1;
      cleanup();
    };
  },
}));

// Module mocks outlive this file and `mock.restore()` leaves them in place, so hand the
// real exports back to the test files that run after this one.
afterAll(() => {
  mock.module("@floating-ui/react", () => actualFloatingUI);
});

function Harness(props: UseNavigationMenuProps) {
  return (
    <NavigationMenu.Provider {...props}>
      <NavigationMenu.Root value="products">
        <NavigationMenu.Trigger>Products</NavigationMenu.Trigger>
        <NavigationMenu.Positioner>
          <NavigationMenu.Content>
            <NavigationMenu.Item current>Item A</NavigationMenu.Item>
            <NavigationMenu.Item>Item B</NavigationMenu.Item>
          </NavigationMenu.Content>
        </NavigationMenu.Positioner>
      </NavigationMenu.Root>
    </NavigationMenu.Provider>
  );
}

describe("useNavigationMenu (disclosure semantics)", () => {
  it("wires disclosure aria attributes and uses no menu role", () => {
    const { getByText } = render(<Harness />);
    const trigger = getByText("Products");

    expect(trigger.tagName).toBe("BUTTON");
    expect(trigger).toHaveAttribute("aria-expanded", "false");
    expect(trigger).not.toHaveAttribute("aria-haspopup");

    const contentId = trigger.getAttribute("aria-controls");
    expect(contentId).toBeTruthy();
    const content = document.getElementById(contentId ?? "");
    expect(content).not.toBeNull();
    expect(content).toHaveAttribute("aria-labelledby", trigger.id);

    expect(document.querySelector('[role="menu"]')).toBeNull();
    expect(document.querySelector('[role="menuitem"]')).toBeNull();
  });

  it("marks the current item with aria-current=page", () => {
    const { getByText } = render(<Harness />);
    expect(getByText("Item A")).toHaveAttribute("aria-current", "page");
    expect(getByText("Item B")).not.toHaveAttribute("aria-current");
  });

  it("opens and closes on trigger click", async () => {
    const user = userEvent.setup();
    const { getByText } = render(<Harness />);
    const trigger = getByText("Products");

    await user.click(trigger);
    expect(trigger).toHaveAttribute("aria-expanded", "true");

    await user.click(trigger);
    expect(trigger).toHaveAttribute("aria-expanded", "false");
  });

  it("opens via keyboard (Enter) on the trigger", async () => {
    const user = userEvent.setup();
    const { getByText } = render(<Harness />);
    const trigger = getByText("Products");

    trigger.focus();
    await user.keyboard("{Enter}");
    expect(trigger).toHaveAttribute("aria-expanded", "true");
  });

  it("closes on Escape and returns focus to the trigger", async () => {
    const user = userEvent.setup();
    const { getByText } = render(<Harness />);
    const trigger = getByText("Products");

    await user.click(trigger);
    expect(trigger).toHaveAttribute("aria-expanded", "true");

    await user.keyboard("{Escape}");
    expect(trigger).toHaveAttribute("aria-expanded", "false");
    expect(trigger).toHaveFocus();
  });

  it("supports a controlled open value", () => {
    const { getByText } = render(<Harness value="products" />);
    expect(getByText("Products")).toHaveAttribute("aria-expanded", "true");
  });

  it("opens a hovered sibling without the open delay while another item is open", async () => {
    const user = userEvent.setup();

    const { getByText } = render(
      <NavigationMenu.Provider openDelay={10_000}>
        {["products", "company"].map((value) => (
          <NavigationMenu.Root key={value} value={value}>
            <NavigationMenu.Trigger>{value}</NavigationMenu.Trigger>
            <NavigationMenu.Positioner>
              <NavigationMenu.Content>{`${value} content`}</NavigationMenu.Content>
            </NavigationMenu.Positioner>
          </NavigationMenu.Root>
        ))}
      </NavigationMenu.Provider>,
    );

    await user.click(getByText("products"));
    await user.hover(getByText("company"));

    expect(getByText("company")).toHaveAttribute("aria-expanded", "true");
    expect(getByText("products")).toHaveAttribute("aria-expanded", "false");
  });

  it("closes the flyout when an item is selected", async () => {
    const user = userEvent.setup();
    const { getByText } = render(<Harness />);
    const trigger = getByText("Products");

    await user.click(trigger);
    expect(trigger).toHaveAttribute("aria-expanded", "true");

    await user.click(getByText("Item A"));
    expect(trigger).toHaveAttribute("aria-expanded", "false");
  });
});

function GroupHarness() {
  return (
    <NavigationMenu.Provider>
      <NavigationMenu.Root value="products">
        <NavigationMenu.Trigger>Products</NavigationMenu.Trigger>
        <NavigationMenu.Positioner>
          <NavigationMenu.Content>
            <NavigationMenu.Group>
              <NavigationMenu.GroupLabel>Group One</NavigationMenu.GroupLabel>
              <NavigationMenu.Item>Item A</NavigationMenu.Item>
            </NavigationMenu.Group>
            <NavigationMenu.Group>
              <NavigationMenu.Item>Item B</NavigationMenu.Item>
            </NavigationMenu.Group>
          </NavigationMenu.Content>
        </NavigationMenu.Positioner>
      </NavigationMenu.Root>
    </NavigationMenu.Provider>
  );
}

describe("useNavigationMenu (group labelling)", () => {
  it("labels a group via aria-labelledby resolving to the rendered group label", () => {
    render(<GroupHarness />);

    const labelledGroup = document.querySelectorAll('[role="group"]')[0];
    const labelledBy = labelledGroup.getAttribute("aria-labelledby");
    expect(labelledBy).toBeTruthy();

    const label = document.getElementById(labelledBy ?? "");
    expect(label).not.toBeNull();
    expect(label?.textContent).toBe("Group One");
  });

  it("does not set a dangling aria-labelledby on a group without a label", () => {
    render(<GroupHarness />);

    const unlabeledGroup = document.querySelectorAll('[role="group"]')[1];
    expect(unlabeledGroup).not.toHaveAttribute("aria-labelledby");
  });
});

// Flush rAF-deferred focus from FloatingFocusManager. happy-dom mocks rAF with
// setImmediate, so a short timer is needed for the focus to land.
const waitForFocus = () =>
  act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 50));
  });

// Stands in for Dialog, Drawer and AppScreen, which are thin wrappers over this scope.
function TrappedAncestor({ children }: { children: React.ReactNode }) {
  return (
    <FocusScope trapped onMountAutoFocus={(event) => event.preventDefault()}>
      {children}
    </FocusScope>
  );
}

describe("useNavigationMenu (trapped ancestor)", () => {
  it("moves focus into the flyout opened by keyboard", async () => {
    const user = userEvent.setup();

    const { getByText } = render(
      <TrappedAncestor>
        <Harness />
      </TrappedAncestor>,
    );

    getByText("Products").focus();
    await user.keyboard("{Enter}");
    await waitForFocus();

    expect(getByText("Item A")).toHaveFocus();
  });

  it("lets a trapped ancestor resume once closed", async () => {
    const user = userEvent.setup();

    const { getByText } = render(
      <>
        <button type="button">Outside</button>
        <TrappedAncestor>
          <Harness />
        </TrappedAncestor>
      </>,
    );

    getByText("Products").focus();
    await user.keyboard("{Enter}");
    await waitForFocus();
    await user.keyboard("{Escape}");
    await waitForFocus();

    // With the ancestor trap active again, focus cannot settle outside its container.
    act(() => getByText("Outside").focus());
    expect(getByText("Outside")).not.toHaveFocus();
  });
});

describe("useNavigationMenu (safe area)", () => {
  // Collision padding is read back from these declarations as px, so a positioner that
  // loses them positions against the bare viewport edge again.
  it("re-declares every safe-area inset on the positioner", async () => {
    const { getByTestId } = render(
      <NavigationMenu.Provider>
        <NavigationMenu.Root value="products">
          <NavigationMenu.Trigger>Products</NavigationMenu.Trigger>
          <NavigationMenu.Positioner data-testid="positioner">
            <NavigationMenu.Content>
              <NavigationMenu.Item>Item A</NavigationMenu.Item>
            </NavigationMenu.Content>
          </NavigationMenu.Positioner>
        </NavigationMenu.Root>
      </NavigationMenu.Provider>,
    );

    await act(async () => {});

    const { style } = getByTestId("positioner");

    for (const side of ["top", "right", "bottom", "left"]) {
      expect(style.getPropertyValue(`--seed-safe-area-${side}`)).toBe(
        `env(safe-area-inset-${side})`,
      );
    }
  });
});

const safeAreaObservers = new Set<FakeResizeObserver>();
let sentinelHeight = 0;

class FakeResizeObserver implements ResizeObserver {
  readonly targets: Element[] = [];

  constructor(private readonly callback: ResizeObserverCallback) {
    safeAreaObservers.add(this);
  }

  observe(target: Element) {
    this.targets.push(target);
  }

  unobserve() {}

  disconnect() {
    safeAreaObservers.delete(this);
  }

  // Change the size on every report so the sentinel reads it as an inset change.
  report() {
    sentinelHeight += 1;
    const contentRect = new DOMRect(0, 0, 0, sentinelHeight);

    this.callback(
      this.targets.map((target) => ({
        target,
        contentRect,
        borderBoxSize: [],
        contentBoxSize: [],
        devicePixelContentBoxSize: [],
      })),
      this,
    );
  }
}

// autoUpdate also uses ResizeObserver, so report only to the observer watching the safe area
// sentinel (the children of the aria-hidden element directly under body).
function reportSafeAreaSentinel() {
  for (const observer of safeAreaObservers) {
    const watchesSentinel = observer.targets.some(
      (target) =>
        target.parentElement?.getAttribute("aria-hidden") === "true" &&
        target.parentElement.parentElement === document.body,
    );

    if (watchesSentinel) act(() => observer.report());
  }
}

describe("useNavigationMenu (safe area re-read)", () => {
  const originalResizeObserver = window.ResizeObserver;

  beforeAll(() => {
    window.ResizeObserver = FakeResizeObserver;

    // happy-dom has no layout and a 0×0 viewport, so give it a size to measure the available height.
    Object.defineProperty(document.documentElement, "clientWidth", {
      configurable: true,
      value: 1024,
    });

    Object.defineProperty(document.documentElement, "clientHeight", {
      configurable: true,
      value: 768,
    });
  });

  afterAll(() => {
    window.ResizeObserver = originalResizeObserver;
    Reflect.deleteProperty(document.documentElement, "clientWidth");
    Reflect.deleteProperty(document.documentElement, "clientHeight");
  });

  it("reads the current inset when it opens and when an inset changes while open", async () => {
    function Probe({ open }: { open: boolean }) {
      return (
        <NavigationMenu.Provider value={open ? "products" : null}>
          <NavigationMenu.Root value="products">
            <NavigationMenu.Trigger>Products</NavigationMenu.Trigger>
            <NavigationMenu.Positioner data-testid="positioner">
              <NavigationMenu.Content>
                <NavigationMenu.Item>Item A</NavigationMenu.Item>
              </NavigationMenu.Content>
            </NavigationMenu.Positioner>
          </NavigationMenu.Root>
        </NavigationMenu.Provider>
      );
    }

    const { getByTestId, rerender } = render(<Probe open={false} />);
    await act(async () => {});
    const positioner = getByTestId("positioner");

    const getAvailableHeight = () =>
      Number.parseFloat(positioner.style.getPropertyValue("--seed-menu-available-height"));

    positioner.style.setProperty("--seed-safe-area-bottom", "0px");
    rerender(<Probe open />);
    await act(async () => {});
    const withoutInset = getAvailableHeight();

    rerender(<Probe open={false} />);
    await act(async () => {});
    positioner.style.setProperty("--seed-safe-area-bottom", "34px");
    reportSafeAreaSentinel();
    rerender(<Probe open />);
    await act(async () => {});
    expect(getAvailableHeight()).toBe(withoutInset - 34);

    positioner.style.setProperty("--seed-safe-area-bottom", "58px");
    reportSafeAreaSentinel();
    await act(async () => {});
    expect(getAvailableHeight()).toBe(withoutInset - 58);
  });
});

describe("useNavigationMenu (overflowPadding)", () => {
  beforeAll(() => {
    // happy-dom has no layout and a 0×0 viewport, so give it a size to measure the available height.
    Object.defineProperty(document.documentElement, "clientWidth", {
      configurable: true,
      value: 1024,
    });

    Object.defineProperty(document.documentElement, "clientHeight", {
      configurable: true,
      value: 768,
    });
  });

  afterAll(() => {
    Reflect.deleteProperty(document.documentElement, "clientWidth");
    Reflect.deleteProperty(document.documentElement, "clientHeight");
  });

  it("applies an overflowPadding changed while open", async () => {
    function Probe({ overflowPadding }: { overflowPadding: number }) {
      return (
        <NavigationMenu.Provider value="products">
          <NavigationMenu.Root value="products" overflowPadding={overflowPadding}>
            <NavigationMenu.Trigger>Products</NavigationMenu.Trigger>
            <NavigationMenu.Positioner data-testid="positioner">
              <NavigationMenu.Content>
                <NavigationMenu.Item>Item A</NavigationMenu.Item>
              </NavigationMenu.Content>
            </NavigationMenu.Positioner>
          </NavigationMenu.Root>
        </NavigationMenu.Provider>
      );
    }

    const { getByTestId, rerender } = render(<Probe overflowPadding={8} />);
    await act(async () => {});
    const positioner = getByTestId("positioner");

    const getAvailableHeight = () =>
      Number.parseFloat(positioner.style.getPropertyValue("--seed-menu-available-height"));

    // The available height is the 768px viewport height minus the top and bottom padding.
    expect(getAvailableHeight()).toBe(768 - 8 * 2);

    rerender(<Probe overflowPadding={40} />);
    await act(async () => {});

    expect(getAvailableHeight()).toBe(768 - 40 * 2);
  });
});

function PositionedHarness({ value }: { value: string | null }) {
  return (
    <NavigationMenu.Provider value={value}>
      <NavigationMenu.Root value="products">
        <NavigationMenu.Trigger>Products</NavigationMenu.Trigger>
        <NavigationMenu.Positioner data-testid="positioner">
          <NavigationMenu.Content>
            <NavigationMenu.Item>Item A</NavigationMenu.Item>
          </NavigationMenu.Content>
        </NavigationMenu.Positioner>
      </NavigationMenu.Root>
    </NavigationMenu.Provider>
  );
}

// happy-dom has no layout, so stand in for a page scroll that carries the trigger elsewhere.
function scrollTriggerTo(trigger: HTMLElement, top: number) {
  trigger.getBoundingClientRect = () => new DOMRect(0, top, 40, 20);
  window.dispatchEvent(new Event("scroll"));
}

describe("useNavigationMenu (autoUpdate lifecycle)", () => {
  beforeEach(() => {
    setups = 0;
    teardowns = 0;
  });

  it("keeps one autoUpdate subscription across position updates", async () => {
    const { getByText, getByTestId } = render(<PositionedHarness value="products" />);
    const positioner = getByTestId("positioner");

    await waitFor(() => expect(positioner).toHaveAttribute("data-open"));
    expect(setups - teardowns).toBe(1);

    const counts = { setups, teardowns };
    const transform = positioner.style.transform;

    scrollTriggerTo(getByText("Products"), 200);

    await waitFor(() => expect(positioner.style.transform).not.toBe(transform));
    expect({ setups, teardowns }).toEqual(counts);
  });

  it("keeps autoUpdate through the exit transition and stops once it finishes", async () => {
    const { getByTestId, rerender } = render(<PositionedHarness value="products" />);
    const positioner = getByTestId("positioner");
    await waitFor(() => expect(positioner).toHaveAttribute("data-open"));

    rerender(<PositionedHarness value={null} />);
    expect(positioner).not.toHaveAttribute("data-hidden");
    expect(setups - teardowns).toBe(1);

    await waitFor(() => {
      expect(positioner).toHaveAttribute("data-hidden");
      expect(setups - teardowns).toBe(0);
    });
  });
});
