import { act, render } from "@testing-library/react";
import { afterAll, beforeAll, describe, expect, it } from "bun:test";
import { useEffect, useRef } from "react";

import { useSafeOffset } from "./useSafeOffset";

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

// The region height is also measured with ResizeObserver, so report only to the observer
// watching the safe area sentinel (the children of the aria-hidden element directly under body).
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

// Stands in for a region that doesn't follow env(), like a 120px-tall element pinned to bottom: 0.
const AVOIDED_HEIGHT = 120;

function Probe() {
  const { safeOffset, overlapTracker, regionRef } = useSafeOffset();
  const avoidedRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const avoided = avoidedRef.current;
    if (!avoided) return;

    avoided.getBoundingClientRect = () =>
      new DOMRect(0, window.innerHeight - AVOIDED_HEIGHT, window.innerWidth, AVOIDED_HEIGHT);
    overlapTracker.upsert("avoided", avoided);
  }, [overlapTracker]);

  return (
    <>
      {/* The test sets --seed-safe-area-bottom directly instead of the region's env() declaration. */}
      <div
        ref={(node) => {
          regionRef.current = node;
        }}
        data-testid="region"
        data-offset={safeOffset}
      />
      <div ref={avoidedRef} />
    </>
  );
}

describe("useSafeOffset", () => {
  const originalResizeObserver = window.ResizeObserver;

  beforeAll(() => {
    window.ResizeObserver = FakeResizeObserver;
  });

  afterAll(() => {
    window.ResizeObserver = originalResizeObserver;
  });

  it("recomputes the offset when the bottom inset changes without a resize", () => {
    const { getByTestId } = render(<Probe />);
    const region = getByTestId("region");

    region.style.setProperty("--seed-safe-area-bottom", "34px");
    reportSafeAreaSentinel();
    expect(region.getAttribute("data-offset")).toBe(String(AVOIDED_HEIGHT - 34));

    region.style.setProperty("--seed-safe-area-bottom", "58px");
    reportSafeAreaSentinel();
    expect(region.getAttribute("data-offset")).toBe(String(AVOIDED_HEIGHT - 58));
  });
});
