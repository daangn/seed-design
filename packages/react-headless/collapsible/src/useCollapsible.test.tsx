import { act, render } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import {
  afterAll,
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  jest,
  mock,
} from "bun:test";

import type { ReactElement } from "react";
import * as React from "react";

import {
  CollapsibleContent,
  CollapsibleRoot,
  CollapsibleTrigger,
  type CollapsibleRootProps,
} from "./Collapsible";

/**
 * @see https://github.com/ZeeCoder/use-resize-observer/issues/40#issuecomment-644536259
 * Replaces the ResizeObserver used by useCollapsible with a mock.
 */
class ResizeObserver {
  observe() {}
  unobserve() {}
  disconnect() {}
}

function setUp(jsx: ReactElement) {
  return {
    user: userEvent.setup(),
    ...render(jsx),
  };
}

function Collapsible(props: CollapsibleRootProps) {
  return (
    <CollapsibleRoot {...props}>
      <CollapsibleTrigger>Toggle</CollapsibleTrigger>
      <CollapsibleContent>Content</CollapsibleContent>
    </CollapsibleRoot>
  );
}

describe("useCollapsible", () => {
  const originalResizeObserver = window.ResizeObserver;
  window.ResizeObserver = ResizeObserver;

  afterAll(() => {
    window.ResizeObserver = originalResizeObserver;
  });

  it("should render the collapsible correctly", () => {
    const { getByRole, getByText } = setUp(<Collapsible />);

    const trigger = getByRole("button");
    const content = getByText("Content");

    expect(trigger).toBeInTheDocument();
    expect(trigger).toHaveAttribute("aria-expanded", "false");
    expect(content).toHaveAttribute("hidden");
  });

  it("should render the collapsible with defaultOpen=true", () => {
    const { getByRole, getByText } = setUp(<Collapsible defaultOpen={true} />);

    const trigger = getByRole("button");
    const content = getByText("Content");

    expect(trigger).toHaveAttribute("aria-expanded", "true");
    expect(content).not.toHaveAttribute("hidden");
  });

  it("should render the collapsible with defaultOpen=false", () => {
    const { getByRole, getByText } = setUp(<Collapsible defaultOpen={false} />);

    const trigger = getByRole("button");
    const content = getByText("Content");

    expect(trigger).toHaveAttribute("aria-expanded", "false");
    expect(content).toHaveAttribute("hidden");
  });

  it("should toggle open state when trigger is clicked", async () => {
    const { getByRole, getByText, user } = setUp(<Collapsible />);

    const trigger = getByRole("button");
    const content = getByText("Content");

    expect(trigger).toHaveAttribute("aria-expanded", "false");
    expect(content).toHaveAttribute("hidden");

    await user.click(trigger);

    expect(trigger).toHaveAttribute("aria-expanded", "true");
    expect(content).not.toHaveAttribute("hidden");

    await user.click(trigger);

    expect(trigger).toHaveAttribute("aria-expanded", "false");
  });

  it("should call onOpenChange when toggle is clicked", async () => {
    const handleOpenChange = mock(() => {});

    const { getByRole, user } = setUp(<Collapsible onOpenChange={handleOpenChange} />);
    const trigger = getByRole("button");

    await user.click(trigger);
    expect(handleOpenChange).toHaveBeenCalledWith(true);

    await user.click(trigger);
    expect(handleOpenChange).toHaveBeenCalledWith(false);
  });

  it("should have correct aria-controls attribute", () => {
    const { getByRole, getByText } = setUp(<Collapsible />);

    const trigger = getByRole("button");
    const content = getByText("Content");

    const contentId = content.getAttribute("id");
    expect(trigger).toHaveAttribute("aria-controls", contentId);
  });

  it("should have data-open attribute when open", async () => {
    const { getByRole, user } = setUp(<Collapsible />);

    const trigger = getByRole("button");

    expect(trigger).not.toHaveAttribute("data-open");

    await user.click(trigger);

    expect(trigger).toHaveAttribute("data-open");
  });

  describe("disabled prop test", () => {
    it("should have aria-disabled when disabled prop is true", () => {
      const { getByRole } = setUp(<Collapsible disabled={true} />);
      const trigger = getByRole("button");

      expect(trigger).toHaveAttribute("aria-disabled", "true");
    });

    it("should not toggle when trigger is clicked while disabled", async () => {
      const { getByRole, user } = setUp(<Collapsible disabled={true} />);
      const trigger = getByRole("button");

      expect(trigger).toHaveAttribute("aria-expanded", "false");

      await user.click(trigger);

      expect(trigger).toHaveAttribute("aria-expanded", "false");
    });

    it("should not call onOpenChange when clicked while disabled", async () => {
      const handleOpenChange = mock(() => {});

      const { getByRole, user } = setUp(
        <Collapsible disabled={true} onOpenChange={handleOpenChange} />,
      );

      const trigger = getByRole("button");

      await user.click(trigger);
      expect(handleOpenChange).not.toHaveBeenCalled();
    });

    it("should have data-disabled attribute when disabled", () => {
      const { getByRole } = setUp(<Collapsible disabled={true} />);
      const trigger = getByRole("button");

      expect(trigger).toHaveAttribute("data-disabled");
    });
  });

  describe("controlled mode", () => {
    function ControlledCollapsible() {
      const [open, setOpen] = React.useState(false);

      return (
        <div>
          <button type="button" onClick={() => setOpen(true)}>
            Open
          </button>
          <button type="button" onClick={() => setOpen(false)}>
            Close
          </button>
          <Collapsible open={open} onOpenChange={setOpen} />
        </div>
      );
    }

    it("should be controlled by external state", async () => {
      const { getByRole, getByText, user } = setUp(<ControlledCollapsible />);

      const trigger = getByRole("button", { name: "Toggle" });
      const openButton = getByText("Open");
      const closeButton = getByText("Close");

      expect(trigger).toHaveAttribute("aria-expanded", "false");

      await user.click(openButton);
      expect(trigger).toHaveAttribute("aria-expanded", "true");

      await user.click(closeButton);
      expect(trigger).toHaveAttribute("aria-expanded", "false");
    });
  });

  describe("exit presence", () => {
    // happy-dom computes only the longhand transition properties.
    const HEIGHT_TRANSITION = {
      transitionProperty: "height, opacity",
      transitionDuration: "200ms, 100ms",
    };

    function AnimatedCollapsible(props: CollapsibleRootProps) {
      return (
        <CollapsibleRoot {...props}>
          <CollapsibleTrigger>Toggle</CollapsibleTrigger>
          <CollapsibleContent style={HEIGHT_TRANSITION}>Content</CollapsibleContent>
        </CollapsibleRoot>
      );
    }

    function endTransition(element: HTMLElement, propertyName: string) {
      const event = new Event("transitionend", { bubbles: true });
      Object.defineProperty(event, "propertyName", { value: propertyName });

      act(() => {
        element.dispatchEvent(event);
      });
    }

    beforeEach(() => {
      jest.useFakeTimers();
    });

    afterEach(() => {
      jest.useRealTimers();
    });

    it("should hide the closed content at once without a height transition", async () => {
      const { getByRole, getByText } = setUp(<Collapsible defaultOpen={true} />);
      const content = getByText("Content");

      await act(async () => {
        getByRole("button").click();
      });

      expect(content).not.toHaveAttribute("data-open");
      expect(content).toHaveAttribute("hidden");
    });

    it("should keep the closed content unhidden until its height transition ends", async () => {
      const { getByRole, getByText } = setUp(<AnimatedCollapsible defaultOpen={true} />);
      const content = getByText("Content");

      await act(async () => {
        getByRole("button").click();
      });

      expect(content).not.toHaveAttribute("data-open");
      expect(content).not.toHaveAttribute("hidden");

      endTransition(content, "opacity");
      expect(content).not.toHaveAttribute("hidden");

      endTransition(content, "height");
      expect(content).toHaveAttribute("hidden");
    });

    it("should hide the closed content shortly after the height transition when no end arrives", async () => {
      const { getByRole, getByText } = setUp(<AnimatedCollapsible defaultOpen={true} />);
      const content = getByText("Content");

      await act(async () => {
        getByRole("button").click();
      });

      act(() => {
        jest.advanceTimersByTime(200);
      });

      expect(content).not.toHaveAttribute("hidden");

      act(() => {
        jest.advanceTimersByTime(100);
      });

      expect(content).toHaveAttribute("hidden");
    });

    it("should ignore a height transition end while open", async () => {
      const { getByRole, getByText } = setUp(<AnimatedCollapsible />);
      const content = getByText("Content");

      await act(async () => {
        getByRole("button").click();
      });

      endTransition(content, "height");

      expect(content).not.toHaveAttribute("hidden");
    });

    it("should stay unhidden when reopened before the exit transition ends", async () => {
      const { getByRole, getByText } = setUp(<AnimatedCollapsible defaultOpen={true} />);
      const trigger = getByRole("button");
      const content = getByText("Content");

      await act(async () => {
        trigger.click();
      });

      await act(async () => {
        trigger.click();
      });

      endTransition(content, "height");

      act(() => {
        jest.advanceTimersByTime(1000);
      });

      expect(content).not.toHaveAttribute("hidden");

      await act(async () => {
        trigger.click();
      });

      endTransition(content, "height");

      expect(content).toHaveAttribute("hidden");
    });

    it("should hide again after a controlled close and its height transition end", async () => {
      function Controlled() {
        const [open, setOpen] = React.useState(false);

        return (
          <>
            <button type="button" onClick={() => setOpen((prev) => !prev)}>
              External
            </button>
            <AnimatedCollapsible open={open} onOpenChange={setOpen} />
          </>
        );
      }

      const { getByText } = setUp(<Controlled />);
      const external = getByText("External");
      const content = getByText("Content");

      await act(async () => {
        external.click();
      });

      expect(content).not.toHaveAttribute("hidden");

      await act(async () => {
        external.click();
      });

      expect(content).not.toHaveAttribute("hidden");

      endTransition(content, "height");
      expect(content).toHaveAttribute("hidden");
    });
  });

  describe("content height while an ancestor is hidden", () => {
    const scrollHeight = Object.getOwnPropertyDescriptor(Element.prototype, "scrollHeight");
    const getClientRects = Object.getOwnPropertyDescriptor(Element.prototype, "getClientRects");
    const observers = new Set<ResizeObserverCallback>();
    let rendered = true;

    class RecordingResizeObserver {
      constructor(private callback: ResizeObserverCallback) {}
      observe() {
        observers.add(this.callback);
      }
      unobserve() {
        observers.delete(this.callback);
      }
      disconnect() {
        observers.delete(this.callback);
      }
    }

    function setRendered(value: boolean) {
      rendered = value;

      act(() => {
        for (const callback of observers) {
          callback([], {} as globalThis.ResizeObserver);
        }
      });
    }

    beforeAll(() => {
      window.ResizeObserver = RecordingResizeObserver;

      Object.defineProperty(Element.prototype, "scrollHeight", {
        configurable: true,
        get: () => (rendered ? 80 : 0),
      });

      Object.defineProperty(Element.prototype, "getClientRects", {
        configurable: true,
        value(this: Element) {
          return rendered && !this.closest("[hidden]") ? [this.getBoundingClientRect()] : [];
        },
      });
    });

    afterAll(() => {
      window.ResizeObserver = ResizeObserver;
      if (scrollHeight) Object.defineProperty(Element.prototype, "scrollHeight", scrollHeight);

      if (getClientRects)
        Object.defineProperty(Element.prototype, "getClientRects", getClientRects);
    });

    it("should keep the measured height while the content is not rendered", () => {
      rendered = true;
      const { getByText } = setUp(<Collapsible defaultOpen={true} />);
      const content = getByText("Content");

      expect(content.style.getPropertyValue("--collapsible-content-height")).toBe("80px");

      setRendered(false);

      expect(content.style.getPropertyValue("--collapsible-content-height")).toBe("80px");

      setRendered(true);

      expect(content.style.getPropertyValue("--collapsible-content-height")).toBe("80px");
    });

    it("should start the closed content from 0px so that opening transitions", async () => {
      rendered = true;
      const { getByRole, getByText } = setUp(<Collapsible defaultOpen={false} />);
      const content = getByText("Content");

      expect(content.style.getPropertyValue("--collapsible-content-height")).toBe("0px");

      await userEvent.click(getByRole("button"));

      expect(content.style.getPropertyValue("--collapsible-content-height")).toBe("80px");
    });
  });
});
