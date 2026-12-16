import "@testing-library/jest-dom";
import { act, fireEvent, render } from "@lynx-js/react/testing-library";
import * as React from "@lynx-js/react";
import * as actualLynxUiCommon from "@lynx-js/lynx-ui-common" with { rstest: "importActual" };
import type { Rect } from "@seed-design/lynx-react-floating";
import { SafeAreaProvider, type SafeAreaInsets } from "@seed-design/lynx-react-use-safe-area";
import { expectRenderSnapshot } from "@seed-design/lynx-rstest-config/renders";
import { beforeEach, describe, expect, it, rs } from "@rstest/core";

import { Popover, usePopoverContext } from "./index.js";

const geometry = rs.hoisted(() => ({ getRectByRef: rs.fn() }));

rs.mock("@lynx-js/lynx-ui-common", () => ({
  ...actualLynxUiCommon,
  getRectByRef: geometry.getRectByRef,
  // `measureReferenceRect` calls `boundingClientRect` on the reference directly.
  invokeByRef: (ref: { current: unknown }) => geometry.getRectByRef(ref, true),
}));

interface Box {
  left: number;
  top: number;
  width: number;
  height: number;
}

const ROOT = { root: true };
const frames: Array<() => void> = [];
let referenceBox: Box;
let layerBox: Box;
let rootBox: Box;
/** Safe area where the two 0×0 SafeAreaProbe corners sit. */
let safeAreaBox: Box;
let referenceRect: (box: Box) => Promise<Rect>;

function toRect({ left, top, width, height }: Box): Rect {
  return { left, top, width, height, right: left + width, bottom: top + height };
}

function elementForRef(current: unknown) {
  if (!current || typeof current !== "object" || !("refAttr" in current)) return null;
  const refAttr = current.refAttr;
  if (!Array.isArray(refAttr)) return null;
  return elementTree.root?.querySelector(`[react-ref-${refAttr[0]}-${refAttr[1]}]`) ?? null;
}

// Measurement goes through RAF and async native queries, so alternate frames and macrotasks.
async function flush(rounds = 20) {
  for (let round = 0; round < rounds; round += 1) {
    await act(async () => {
      for (const callback of frames.splice(0)) callback();
      const { promise, resolve } = Promise.withResolvers<void>();
      setTimeout(resolve, 0);
      await promise;
    });
  }
}

function query(selector: string) {
  const element = elementTree.root?.querySelector(selector);
  if (!element) throw new Error(`Expected ${selector} to be rendered.`);
  return element;
}

function positionerStyle() {
  return query(".positioner").getAttribute("style") ?? "";
}

function globalTapListener(selector: string) {
  const element = query(selector) as Element & { eventMap?: Record<string, unknown> };
  return element.eventMap?.["global-bindEvent:tap"] ? element : null;
}

// global-bindtap fires for a tap anywhere on the page, so send page coordinates to the listener directly.
function tapPageAt(listener: Element, x: number, y: number) {
  fireEvent.tap(listener, { eventType: "global-bindEvent", detail: { x, y } });
}

// Page touches reach every listener through global-bind, so send them to each Content that wakes position tracking.
function touchPage(type: "touchstart" | "touchend" | "touchcancel") {
  for (const content of elementTree.root?.querySelectorAll(".content") ?? []) {
    fireEvent[type](content, { eventType: "global-bindEvent" });
  }
}

beforeEach(() => {
  frames.length = 0;
  referenceBox = { left: 100, top: 300, width: 40, height: 40 };
  rootBox = { left: 0, top: 0, width: 390, height: 844 };
  safeAreaBox = rootBox;
  layerBox = { left: 0, top: -50, width: 390, height: 900 };
  referenceRect = async (box) => toRect(box);
  const createSelectorQuery = () => ({ selectRoot: () => ROOT });
  const requestAnimationFrame = (callback: () => void) => frames.push(callback);

  for (const target of [
    lynxTestingEnv.backgroundThread.globalThis,
    lynxTestingEnv.mainThread.globalThis,
    globalThis,
  ] as Array<Record<string, unknown>>) {
    target["requestAnimationFrame"] = requestAnimationFrame;
    target["cancelAnimationFrame"] = () => {};
    // lynx-ui OverlayView delays showing with lynx.requestAnimationFrame when overlayLevel is set.
    target["lynx"] = { ...(target["lynx"] as object), createSelectorQuery, requestAnimationFrame };
  }

  geometry.getRectByRef.mockImplementation(async (ref: { current: unknown }) => {
    if (ref.current === ROOT) return toRect(rootBox);
    const element = elementForRef(ref.current);
    const style = (element?.getAttribute("style") ?? "").replace(/\s/g, "");

    if (element && style.includes("width:0px;height:0px")) {
      const { left, top, width, height } = safeAreaBox;

      return element.previousElementSibling
        ? toRect({ left: left + width, top: top + height, width: 0, height: 0 })
        : toRect({ left, top, width: 0, height: 0 });
    }

    if (element?.classList.contains("content")) {
      return toRect({ left: 0, top: 0, width: 120, height: 40 });
    }

    if (element?.parentElement?.parentElement?.tagName.toLowerCase() === "overlay") {
      return toRect(layerBox);
    }

    return referenceRect(referenceBox);
  });
});

function Bubble({
  withArrow = true,
  positionerProps,
}: {
  withArrow?: boolean;
  positionerProps?: Popover.PositionerProps;
}) {
  return (
    <Popover.Positioner className="positioner" {...positionerProps}>
      <Popover.Content className="content">
        {withArrow ? <Popover.Arrow className="arrow" size={12} tipHeight={8} /> : null}
        <text>내용</text>
      </Popover.Content>
    </Popover.Positioner>
  );
}

describe("Popover", () => {
  it("toggles with the trigger, runs the user tap handler before reporting the change, and exposes expanded state", async () => {
    const calls: string[] = [];

    render(
      <Popover.Root onOpenChange={(open) => calls.push(`open:${open}`)}>
        <Popover.Trigger className="trigger" bindtap={() => calls.push("bindtap")}>
          <text>열기</text>
        </Popover.Trigger>
        <Bubble />
      </Popover.Root>,
    );

    expect(query(".trigger")).toHaveAttribute("accessibility-value", "collapsed");
    expect(query(".trigger")).toHaveAttribute("accessibility-traits", "button");
    expect(elementTree.root?.querySelector(".positioner")).toBeNull();

    fireEvent.tap(query(".trigger"));
    await flush();

    expect(calls).toEqual(["bindtap", "open:true"]);
    expect(query(".trigger")).toHaveAttribute("accessibility-value", "expanded");
    expect(query(".positioner")).toBeInTheDocument();
  });

  it("keeps a controlled popover open until the parent changes it", async () => {
    const onOpenChange = rs.fn();

    render(
      <Popover.Root open onOpenChange={onOpenChange}>
        <Popover.Trigger className="trigger">
          <text>열기</text>
        </Popover.Trigger>
        <Bubble />
      </Popover.Root>,
    );

    await flush();

    fireEvent.tap(query(".trigger"));
    await flush();

    expect(onOpenChange).toHaveBeenCalledWith(false);
    expect(query(".trigger")).toHaveAttribute("accessibility-value", "expanded");
  });

  it("does not give the anchor trigger accessibility semantics", () => {
    render(
      <Popover.Root>
        <Popover.Anchor className="anchor">
          <text>기준</text>
        </Popover.Anchor>
      </Popover.Root>,
    );

    expect(query(".anchor")).not.toHaveAttribute("accessibility-value");
    expect(query(".anchor")).not.toHaveAttribute("accessibility-traits");
    expect(query(".anchor")).not.toHaveAttribute("accessibility-element");
  });

  it("runs the close button handler before closing and unmounts after the exit fallback", async () => {
    const calls: string[] = [];

    render(
      <Popover.Root defaultOpen onOpenChange={(open) => calls.push(`open:${open}`)}>
        <Popover.Trigger>
          <text>열기</text>
        </Popover.Trigger>
        <Popover.Positioner className="positioner">
          <Popover.Content className="content">
            <Popover.CloseButton
              className="close"
              accessibility-label="닫기"
              bindtap={() => calls.push("bindtap")}
            />
          </Popover.Content>
        </Popover.Positioner>
      </Popover.Root>,
    );

    await flush();
    expect(query(".close")).toHaveAttribute("accessibility-traits", "button");

    fireEvent.tap(query(".close"));
    await flush(2);

    expect(calls).toEqual(["bindtap", "open:false"]);
    expect(query(".positioner")).toBeInTheDocument();

    await act(async () => {
      const { promise, resolve } = Promise.withResolvers<void>();
      setTimeout(resolve, 250);
      await promise;
    });

    expect(elementTree.root?.querySelector(".positioner")).toBeNull();
  });

  it("places the content from the anchor and adds the arrow tip only while an arrow is rendered", async () => {
    const { rerender } = render(
      <Popover.Root defaultOpen placement="bottom" gutter={4}>
        <Popover.Trigger>
          <text>열기</text>
        </Popover.Trigger>
        <Popover.Anchor>
          <text>기준</text>
        </Popover.Anchor>
        <Bubble />
      </Popover.Root>,
    );

    await flush();

    // anchor bottom 340 + gutter 4 + arrow tip 8
    expect(positionerStyle()).toContain("top: 352px");
    expect((query(".arrow") as HTMLElement).style.bottom).toBe("100%");

    rerender(
      <Popover.Root defaultOpen placement="bottom" gutter={4}>
        <Popover.Trigger>
          <text>열기</text>
        </Popover.Trigger>
        <Popover.Anchor>
          <text>기준</text>
        </Popover.Anchor>
        <Bubble withArrow={false} />
      </Popover.Root>,
    );

    await flush();

    expect(positionerStyle()).toContain("top: 344px");
  });

  it.each(["left", "left-start", "left-end", "right", "right-start", "right-end"] as const)(
    "constrains and remeasures a window bubble without covering its trigger for %s",
    async (placement) => {
      rootBox = { left: 0, top: 0, width: 384, height: 832 };
      safeAreaBox = rootBox;
      layerBox = rootBox;
      referenceBox = { left: 152, top: 356, width: 80, height: 40 };
      const measure = geometry.getRectByRef.getMockImplementation();
      if (!measure) throw new Error("Expected the geometry mock.");

      geometry.getRectByRef.mockImplementation(async (ref: { current: unknown }) => {
        const element = elementForRef(ref.current);
        if (!element?.classList.contains("content")) return measure(ref);

        const width = Number.parseFloat(
          element.getAttribute("style")?.match(/width:\s*([\d.]+)px/)?.[1] ?? "200",
        );

        return toRect({ left: 0, top: 0, width, height: width < 200 ? 80 : 40 });
      });

      render(
        <Popover.Root defaultOpen placement={placement} gutter={4} overflowPadding={16}>
          <Popover.Trigger>
            <text>window</text>
          </Popover.Trigger>
          <Bubble positionerProps={{ container: "window" }} />
        </Popover.Root>,
      );

      await flush();

      const width = Number.parseFloat(
        query(".content")
          .getAttribute("style")
          ?.match(/width:\s*([\d.]+)px/)?.[1] ?? "",
      );

      const left = Number.parseFloat(positionerStyle().match(/left:\s*([-\d.]+)px/)?.[1] ?? "");
      expect(width).toBe(124);
      expect(left).toBeGreaterThanOrEqual(16);
      expect(left + width).toBeLessThanOrEqual(368);
      expect(left + width <= referenceBox.left - 12 || left >= referenceBox.left + 92).toBe(true);
    },
  );

  it.each([
    ["top", 4, -44],
    ["bottom", 800, 848],
  ] as const)("does not slide over the reference for %s", async (placement, top, expectedTop) => {
    referenceBox = { left: 100, top, width: 40, height: 40 };

    render(
      <Popover.Root defaultOpen placement={placement} flip={false}>
        <Popover.Trigger>
          <text>열기</text>
        </Popover.Trigger>
        <Bubble />
      </Popover.Root>,
    );

    await flush();

    expect(positionerStyle()).toContain(`top: ${expectedTop}px`);
  });

  it("applies new safe area insets when the root size changes the reference layout", async () => {
    referenceBox = { left: 48, top: 300, width: 40, height: 40 };

    render(
      <Popover.Root defaultOpen placement="bottom">
        <Popover.Anchor className="anchor">
          <text>기준</text>
        </Popover.Anchor>
        <Bubble withArrow={false} />
      </Popover.Root>,
    );

    await flush();
    // The 120-wide content is pushed to the left boundary 0 + overflowPadding 8.
    expect(positionerStyle()).toContain("left: 8px");

    // Landscape rotation: the root resizes, a left inset of 47 appears, and the relaid reference sends layoutchange.
    rootBox = { left: 0, top: 0, width: 844, height: 390 };
    safeAreaBox = { left: 47, top: 0, width: 750, height: 369 };
    fireEvent.layoutchange(query(".anchor"), { detail: { width: 40, height: 40 } });
    await flush();
    expect(positionerStyle()).toContain("left: 55px");
  });

  it("applies new safe area insets from the provider without a probe", async () => {
    referenceBox = { left: 48, top: 300, width: 40, height: 40 };
    // Would be used if the probe were measured. With a Provider, the probe is not rendered.
    safeAreaBox = { left: 100, top: 0, width: 290, height: 844 };

    const tree = (insets: SafeAreaInsets) => (
      <SafeAreaProvider insets={insets}>
        <Popover.Root defaultOpen placement="bottom">
          <Popover.Anchor>
            <text>기준</text>
          </Popover.Anchor>
          <Bubble withArrow={false} />
        </Popover.Root>
      </SafeAreaProvider>
    );

    const { container, rerender } = render(tree({ top: 0, right: 0, bottom: 0, left: 0 }));
    await flush();
    expect(container.querySelector('[style*="width: 0px; height: 0px"]')).toBeNull();
    // View mode is root-relative. The 120-wide content is pushed to the left boundary 0 + overflowPadding 8.
    expect(positionerStyle()).toContain("left: 8px");

    // Landscape rotation: the root resizes and left and right insets of 47 appear.
    rootBox = { left: 0, top: 0, width: 844, height: 390 };
    rerender(tree({ top: 0, right: 47, bottom: 21, left: 47 }));
    await flush();
    expect(positionerStyle()).toContain("left: 55px");
  });

  it("follows a moving reference without re-rendering other parts and shares the root measurement", async () => {
    let contextRenders = 0;

    function ContextConsumer() {
      usePopoverContext();
      contextRenders += 1;
      return null;
    }

    referenceBox = { left: 100, top: 300, width: 40, height: 40 };

    render(
      <view>
        {[0, 1].map((index) => (
          <Popover.Root key={index} defaultOpen placement="bottom">
            <Popover.Anchor>
              <text>기준</text>
            </Popover.Anchor>
            <ContextConsumer />
            <Bubble />
          </Popover.Root>
        ))}
      </view>,
    );

    await flush();
    const rendersAfterOpen = contextRenders;
    geometry.getRectByRef.mockClear();

    // Only the reference moves while touching, as in a horizontal scroll.
    touchPage("touchstart");
    await flush();
    referenceBox = { ...referenceBox, left: 60 };
    await flush();
    touchPage("touchend");

    expect(positionerStyle()).toContain("left: 20px");
    expect(contextRenders).toBe(rendersAfterOpen);
    const rootCalls = geometry.getRectByRef.mock.calls.filter(([ref]) => ref.current === ROOT);

    const referenceCalls = geometry.getRectByRef.mock.calls.filter(
      ([ref]) => elementForRef(ref.current)?.textContent === "기준",
    );

    // Two popovers measuring in the same frame share one root measurement.
    expect(referenceCalls.length).toBeGreaterThanOrEqual(2);
    expect(rootCalls.length * 2).toBe(referenceCalls.length);
  });

  it("places a view mode layer in Lynx view coordinates when the Lynx view is offset from the screen", async () => {
    // A Lynx view offset from the screen origin, such as one below a navigation bar or inside a window.
    rootBox = { left: 30, top: 100, width: 390, height: 744 };
    referenceBox = { left: 130, top: 400, width: 40, height: 40 };

    render(
      <Popover.Root defaultOpen placement="bottom">
        <Popover.Anchor>
          <text>기준</text>
        </Popover.Anchor>
        <Bubble withArrow={false} />
      </Popover.Root>,
    );

    await flush();
    // Screen left 90 and top 440 minus the Lynx view position.
    expect(positionerStyle()).toContain("left: 60px");
    expect(positionerStyle()).toContain("top: 340px");
  });

  it("stops measuring once the position settles and resumes on a page touch or a position update request", async () => {
    let api!: ReturnType<typeof usePopoverContext>;

    function ApiReader() {
      api = usePopoverContext();
      return null;
    }

    render(
      <Popover.Root defaultOpen placement="bottom">
        <Popover.Anchor>
          <text>기준</text>
        </Popover.Anchor>
        <ApiReader />
        <Bubble withArrow={false} />
      </Popover.Root>,
    );

    await flush(30);
    expect(positionerStyle()).toContain("left: 60px");
    // Once the position settles, no next frame is scheduled.
    expect(frames).toHaveLength(0);
    geometry.getRectByRef.mockClear();
    await flush();
    expect(geometry.getRectByRef).not.toHaveBeenCalled();

    // Tracking continues while touching, even if the position is unchanged.
    touchPage("touchstart");
    await flush(30);
    expect(frames).toHaveLength(1);
    // Movement after the touch ends, as in momentum scrolling, is still followed.
    touchPage("touchend");
    referenceBox = { ...referenceBox, left: 20 };
    await flush(30);
    expect(positionerStyle()).toContain("left: 8px");
    expect(frames).toHaveLength(0);

    // When the reference moves without a scroll or touch, the consumer requests an update.
    referenceBox = { ...referenceBox, left: 100 };
    api.requestPositionUpdate();
    await flush(30);
    expect(positionerStyle()).toContain("left: 60px");
    expect(frames).toHaveLength(0);
  });

  it("closes on a page tap outside the reference and content only when closeOnInteractOutside is enabled", async () => {
    const onOpenChange = rs.fn();

    const { rerender } = render(
      <Popover.Root defaultOpen onOpenChange={onOpenChange} closeOnInteractOutside={false}>
        <Popover.Trigger>
          <text>열기</text>
        </Popover.Trigger>
        <Bubble />
      </Popover.Root>,
    );

    await flush();
    expect(globalTapListener(".positioner")).toBeNull();

    rerender(
      <Popover.Root defaultOpen onOpenChange={onOpenChange}>
        <Popover.Trigger>
          <text>열기</text>
        </Popover.Trigger>
        <Bubble />
      </Popover.Root>,
    );

    await flush();
    const listener = globalTapListener(".positioner");
    if (!listener) throw new Error("Expected a global tap listener.");

    // reference 100..140 × 300..340, content 60..180 × 348..388 (placement bottom, tip 8)
    tapPageAt(listener, 120, 320);
    tapPageAt(listener, 100, 370);
    await flush(2);
    expect(onOpenChange).not.toHaveBeenCalled();

    tapPageAt(listener, 10, 10);
    await flush(2);
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it("ignores a reference measurement that resolves after the popover reopens", async () => {
    const pending: Array<() => void> = [];
    let delayed = true;

    referenceRect = (box) => {
      if (!delayed) return Promise.resolve(toRect(box));
      const { promise, resolve } = Promise.withResolvers<Rect>();
      const staleBox = { ...box };
      pending.push(() => resolve(toRect(staleBox)));
      return promise;
    };

    function Controlled() {
      const [open, setOpen] = React.useState(true);

      return (
        <Popover.Root open={open} placement="bottom" gutter={0}>
          <Popover.Trigger>
            <text>열기</text>
          </Popover.Trigger>
          <view className="toggle" bindtap={() => setOpen((current) => !current)} />
          <Bubble withArrow={false} />
        </Popover.Root>
      );
    }

    render(<Controlled />);
    await flush();
    expect(pending.length).toBeGreaterThan(0);

    fireEvent.tap(query(".toggle"));
    await flush(2);
    fireEvent.tap(query(".toggle"));
    delayed = false;
    referenceBox = { left: 100, top: 500, width: 40, height: 40 };
    await flush();
    expect(positionerStyle()).toContain("top: 540px");

    await act(async () => {
      for (const resolve of pending.splice(0)) resolve();
    });

    await flush();

    expect(positionerStyle()).toContain("top: 540px");
  });

  it("measures the content again when a re-render discards the first content measurement", async () => {
    const pending: Array<() => void> = [];
    let held = false;
    const measure = geometry.getRectByRef.getMockImplementation()!;

    geometry.getRectByRef.mockImplementation((ref: { current: unknown }) => {
      if (held || !elementForRef(ref.current)?.classList.contains("content")) return measure(ref);
      held = true;
      const { promise, resolve } = Promise.withResolvers<void>();
      pending.push(resolve);
      return promise.then(() => measure(ref));
    });

    function PositionedProbe() {
      const { positioned } = usePopoverContext();
      return <view className="probe" data-positioned={String(positioned)} />;
    }

    function Example({ gutter }: { gutter: number }) {
      return (
        <Popover.Root defaultOpen gutter={gutter}>
          <Popover.Trigger>
            <text>열기</text>
          </Popover.Trigger>
          <PositionedProbe />
          <Bubble withArrow={false} />
        </Popover.Root>
      );
    }

    const { rerender } = render(<Example gutter={0} />);
    await flush(2);
    expect(pending).toHaveLength(1);

    rerender(<Example gutter={4} />);

    await act(async () => {
      for (const resolve of pending.splice(0)) resolve();
    });

    await flush();

    expect(query(".probe")).toHaveAttribute("data-positioned", "true");
  });

  it("renders into a native overlay with layer coordinates when a container is given", async () => {
    const onOpenChange = rs.fn();

    render(
      <Popover.Root defaultOpen placement="bottom" onOpenChange={onOpenChange}>
        <Popover.Trigger>
          <text>열기</text>
        </Popover.Trigger>
        <Bubble withArrow={false} positionerProps={{ container: "window", overlayLevel: 2 }} />
      </Popover.Root>,
    );

    await flush();

    expect(query("overlay")).toHaveAttribute("level", "2");
    // reference bottom 340 - layer top -50
    expect(positionerStyle()).toContain("position: absolute");
    expect(positionerStyle()).toContain("top: 390px");
    expect(query(".positioner")).toHaveAttribute("event-through", "false");

    expect(
      query("overlay").querySelectorAll('view[event-through="false"]:not(.positioner)'),
    ).toHaveLength(0);

    const layer = query(".positioner").parentElement as
      | (Element & { eventMap?: Record<string, unknown> })
      | null;

    if (!layer?.eventMap?.["global-bindEvent:tap"]) throw new Error("Expected the layer listener.");
    tapPageAt(layer, 10, 10);
    await flush(2);
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });
});

// Render-snapshot settling does not wait for the test's manual frame queue, so flush inside the action.
describe("Popover render scenarios", () => {
  const threads = { enableMainThread: true, enableBackgroundThread: true };

  async function waitExitFallback() {
    await act(async () => {
      const { promise, resolve } = Promise.withResolvers<void>();
      setTimeout(resolve, 250);
      await promise;
    });
  }

  function Example(props: Popover.RootProps) {
    return (
      <Popover.Root placement="bottom" {...props}>
        <Popover.Trigger className="trigger">
          <text>열기</text>
        </Popover.Trigger>
        <Popover.Positioner className="positioner">
          <Popover.Content className="content">
            <Popover.Arrow className="arrow" size={12} tipHeight={8} />
            <text>내용</text>
            <Popover.CloseButton className="close" accessibility-label="닫기" />
          </Popover.Content>
        </Popover.Positioner>
      </Popover.Root>
    );
  }

  async function mount(ui: React.ReactElement) {
    let view!: ReturnType<typeof render>;

    await expectRenderSnapshot(async () => {
      view = render(ui, threads);
      await flush();
    }, "mount");

    return view;
  }

  it("uncontrolled", async () => {
    const view = await mount(<Example />);
    await expectRenderSnapshot(() => view.rerender(<Example />), "rerender");

    await expectRenderSnapshot(async () => {
      fireEvent.touchstart(query(".trigger"));
      fireEvent.touchend(query(".trigger"));
      await flush(2);
    }, "trigger touch");

    await expectRenderSnapshot(async () => {
      fireEvent.tap(query(".trigger"));
      await flush();
    }, "open");

    expect(query(".trigger")).toHaveAttribute("accessibility-value", "expanded");

    await expectRenderSnapshot(async () => {
      touchPage("touchstart");
      referenceBox = { ...referenceBox, left: 60 };
      await flush();
      touchPage("touchend");
      await flush();
    }, "reference move");

    expect(positionerStyle()).toContain("left: 20px");
    await expectRenderSnapshot(() => flush(), "same reference");

    await expectRenderSnapshot(async () => {
      fireEvent.tap(query(".close"));
      await flush(2);
      await waitExitFallback();
    }, "close button");

    expect(elementTree.root?.querySelector(".positioner")).toBeNull();
  });

  it("closes on an outside tap", async () => {
    await mount(<Example defaultOpen />);
    const listener = globalTapListener(".positioner");
    if (!listener) throw new Error("Expected a global tap listener.");

    await expectRenderSnapshot(async () => {
      tapPageAt(listener, 120, 320);
      await flush(2);
    }, "tap reference");

    await expectRenderSnapshot(async () => {
      tapPageAt(listener, 10, 10);
      await flush(2);
      await waitExitFallback();
    }, "tap outside");

    expect(elementTree.root?.querySelector(".positioner")).toBeNull();
  });

  it("controlled by a parent state", async () => {
    function Parent() {
      const [open, setOpen] = React.useState(false);
      return <Example open={open} onOpenChange={setOpen} />;
    }

    await mount(<Parent />);

    await expectRenderSnapshot(async () => {
      fireEvent.tap(query(".trigger"));
      await flush();
    }, "open");

    expect(query(".positioner")).toBeInTheDocument();
  });

  it("controlled open prop change", async () => {
    const view = await mount(<Example open={false} />);

    await expectRenderSnapshot(async () => {
      view.rerender(<Example open />);
      await flush();
    }, "open");

    expect(query(".positioner")).toBeInTheDocument();

    await expectRenderSnapshot(async () => {
      view.rerender(<Example open={false} />);
      await flush(2);
      await waitExitFallback();
    }, "close");

    expect(elementTree.root?.querySelector(".positioner")).toBeNull();
  });
});
