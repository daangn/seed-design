import { act, render } from "@testing-library/react";
import { afterAll, beforeAll, describe, expect, it } from "bun:test";

import { usePositionedFloating, type PositioningOptions } from "./index";

// Flush microtasks so Floating UI position state settles.
// See: https://floating-ui.com/docs/react#testing
const waitForPositioning = () => act(async () => {});

const observers = new Set<FakeResizeObserver>();
let sentinelHeight = 0;

class FakeResizeObserver implements ResizeObserver {
  readonly targets: Element[] = [];

  constructor(private readonly callback: ResizeObserverCallback) {
    observers.add(this);
  }

  observe(target: Element) {
    this.targets.push(target);
  }

  unobserve() {}

  disconnect() {
    observers.delete(this);
  }

  // 보고할 때마다 크기를 바꿔서, sentinel이 inset 변화로 받아들이게 해요.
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

// autoUpdate도 ResizeObserver를 쓰므로, safe area sentinel(body 바로 아래 aria-hidden 요소의
// 자식)을 관찰하는 observer에게만 보고해요.
function reportSafeAreaSentinel() {
  for (const observer of observers) {
    const watchesSentinel = observer.targets.some(
      (target) =>
        target.parentElement?.getAttribute("aria-hidden") === "true" &&
        target.parentElement.parentElement === document.body,
    );
    if (watchesSentinel) act(() => observer.report());
  }
}

const getAvailableHeight = (positioner: HTMLElement) =>
  Number.parseFloat(positioner.style.getPropertyValue("--seed-popover-available-height"));

function Floating({
  open = true,
  ...positioning
}: { open?: boolean } & Pick<PositioningOptions, "placement" | "flip" | "overflowPadding">) {
  const { refs, floatingStyles, side } = usePositionedFloating({ open, ...positioning });

  return (
    <>
      <button type="button" ref={refs.setReference} data-testid="reference">
        Reference
      </button>
      <div
        ref={refs.setFloating}
        data-testid="positioner"
        data-side={side}
        style={floatingStyles}
      />
    </>
  );
}

describe("usePositionedFloating", () => {
  const originalResizeObserver = window.ResizeObserver;

  beforeAll(() => {
    window.ResizeObserver = FakeResizeObserver;
    // happy-dom은 layout이 없어 viewport가 0×0이라, 가용 높이를 잴 수 있게 크기를 줘요.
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

  describe("positioning props", () => {
    it("applies an overflowPadding changed while open", async () => {
      const { getByTestId, rerender } = render(<Floating overflowPadding={8} />);
      await waitForPositioning();
      const positioner = getByTestId("positioner");
      // 가용 높이는 viewport 높이 768에서 위아래 padding을 뺀 값이에요.
      expect(getAvailableHeight(positioner)).toBe(768 - 8 * 2);

      rerender(<Floating overflowPadding={40} />);
      await waitForPositioning();

      expect(getAvailableHeight(positioner)).toBe(768 - 40 * 2);
    });

    it("applies flip fallback placements changed while open", async () => {
      const { getByTestId, rerender } = render(<Floating placement="top" flip={["bottom"]} />);
      // happy-dom은 layout이 없어, reference를 viewport 맨 위에 둬서 top이 넘치게 해요.
      getByTestId("reference").getBoundingClientRect = () => new DOMRect(100, 0, 40, 20);
      window.dispatchEvent(new Event("resize"));
      await waitForPositioning();
      const positioner = getByTestId("positioner");
      expect(positioner.getAttribute("data-side")).toBe("bottom");

      rerender(<Floating placement="top" flip={["right"]} />);
      await waitForPositioning();

      expect(positioner.getAttribute("data-side")).toBe("right");
    });
  });

  describe("safe area", () => {
    // Collision padding is read back from these declarations as px, so a positioner that
    // loses them positions against the bare viewport edge again.
    it("re-declares every safe-area inset on the positioner", async () => {
      const { getByTestId } = render(<Floating />);
      await waitForPositioning();

      const { style } = getByTestId("positioner");
      for (const side of ["top", "right", "bottom", "left"]) {
        expect(style.getPropertyValue(`--seed-safe-area-${side}`)).toBe(
          `env(safe-area-inset-${side})`,
        );
      }
    });

    it("uses the inset at the time it opens, not the one at mount", async () => {
      const { getByTestId, rerender } = render(<Floating open={false} />);
      await waitForPositioning();

      const positioner = getByTestId("positioner");
      positioner.style.setProperty("--seed-safe-area-bottom", "0px");
      rerender(<Floating open />);
      await waitForPositioning();
      const withoutInset = getAvailableHeight(positioner);

      rerender(<Floating open={false} />);
      await waitForPositioning();
      positioner.style.setProperty("--seed-safe-area-bottom", "34px");
      reportSafeAreaSentinel();
      rerender(<Floating open />);
      await waitForPositioning();

      expect(getAvailableHeight(positioner)).toBe(withoutInset - 34);
    });

    it("repositions when an inset changes while open, without a resize", async () => {
      const { getByTestId } = render(<Floating />);
      await waitForPositioning();

      const positioner = getByTestId("positioner");
      positioner.style.setProperty("--seed-safe-area-bottom", "0px");
      reportSafeAreaSentinel();
      await waitForPositioning();
      const withoutInset = getAvailableHeight(positioner);

      positioner.style.setProperty("--seed-safe-area-bottom", "34px");
      reportSafeAreaSentinel();
      await waitForPositioning();

      expect(getAvailableHeight(positioner)).toBe(withoutInset - 34);
    });
  });
});
