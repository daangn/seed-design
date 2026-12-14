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
  // 기준 요소는 `measureReferenceRect`가 `boundingClientRect`를 직접 호출합니다.
  invokeByRef: (ref: { current: unknown }) => geometry.getRectByRef(ref, true),
}));

interface Box {
  left: number;
  top: number;
  width: number;
  height: number;
}

const ROOT = { root: true };
const frames = new Map<number, () => void>();
let frameHandles = 0;
let referenceBox: Box;
let layerBox: Box;
let rootBox: Box;
/** SafeAreaProbe의 두 0×0 모서리가 놓이는 안전 영역입니다. */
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

// 측정은 RAF와 비동기 native query를 거치므로, frame과 macrotask를 번갈아 진행합니다.
async function flush(rounds = 20) {
  for (let round = 0; round < rounds; round += 1) {
    await act(async () => {
      for (const handle of [...frames.keys()]) {
        const callback = frames.get(handle);
        frames.delete(handle);
        callback?.();
      }
      const { promise, resolve } = Promise.withResolvers<void>();
      setTimeout(resolve, 0);
      await promise;
    });
  }
}

// Long enough for the spread-out position checks to end after the last change.
function settle() {
  return flush(160);
}

// A page-wide event reaches every global listener, so each open content gets it.
function firePage(type: "touchstart" | "touchmove" | "touchend" | "touchcancel" | "wheel") {
  for (const content of elementTree.root?.querySelectorAll(".content") ?? []) {
    fireEvent[type](content, { eventType: "global-bindEvent" });
  }
}

// Lynx emits `onWindowResize` when the size of the Lynx view changes.
function resizeRoot(box: Box) {
  rootBox = box;
  lynx.getJSModule("GlobalEventEmitter").emit("onWindowResize", [box.width, box.height]);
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

// global-bindtap은 페이지 어디를 탭해도 전달되므로, listener 요소에 page 기준 좌표로 직접 보냅니다.
function tapPageAt(listener: Element, x: number, y: number) {
  fireEvent.tap(listener, { eventType: "global-bindEvent", detail: { x, y } });
}

beforeEach(() => {
  frames.clear();
  referenceBox = { left: 100, top: 300, width: 40, height: 40 };
  rootBox = { left: 0, top: 0, width: 390, height: 844 };
  safeAreaBox = rootBox;
  layerBox = { left: 0, top: -50, width: 390, height: 900 };
  referenceRect = async (box) => toRect(box);
  const createSelectorQuery = () => ({ selectRoot: () => ROOT });
  const requestAnimationFrame = (callback: () => void) => {
    frameHandles += 1;
    frames.set(frameHandles, callback);
    return frameHandles;
  };
  const cancelAnimationFrame = (handle: number) => {
    frames.delete(handle);
  };
  for (const target of [
    lynxTestingEnv.backgroundThread.globalThis,
    lynxTestingEnv.mainThread.globalThis,
    globalThis,
  ] as Array<Record<string, unknown>>) {
    target["requestAnimationFrame"] = requestAnimationFrame;
    target["cancelAnimationFrame"] = cancelAnimationFrame;
    // lynx-ui OverlayView는 overlayLevel을 지정하면 lynx.requestAnimationFrame으로 표시를 늦춥니다.
    target["lynx"] = {
      ...(target["lynx"] as object),
      createSelectorQuery,
      requestAnimationFrame,
      cancelAnimationFrame,
    };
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
  it("toggles with the trigger, reports the change before the user tap handler, and exposes expanded state", async () => {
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

    expect(calls).toEqual(["open:true", "bindtap"]);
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
    ["top", 4, 8],
    ["bottom", 800, 796],
  ] as const)("preserves vertical edge shifting for %s", async (placement, top, expectedTop) => {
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

  it("applies new safe area insets when the root size changes", async () => {
    referenceBox = { left: 48, top: 300, width: 40, height: 40 };
    render(
      <Popover.Root defaultOpen placement="bottom">
        <Popover.Anchor>
          <text>기준</text>
        </Popover.Anchor>
        <Bubble withArrow={false} />
      </Popover.Root>,
    );
    await settle();
    // 너비 120인 콘텐츠가 왼쪽 경계 0 + overflowPadding 8까지 밀립니다.
    expect(positionerStyle()).toContain("left: 8px");

    // 가로 회전: root 크기와 함께 왼쪽 inset 47이 생깁니다.
    safeAreaBox = { left: 47, top: 0, width: 750, height: 369 };
    resizeRoot({ left: 0, top: 0, width: 844, height: 390 });
    await flush();
    expect(positionerStyle()).toContain("left: 55px");
  });

  it("applies new safe area insets from the provider without a probe", async () => {
    referenceBox = { left: 48, top: 300, width: 40, height: 40 };
    // probe를 측정했다면 쓰였을 값입니다. Provider가 있으면 probe를 그리지 않습니다.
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
    await settle();
    expect(container.querySelector('[style*="width: 0px; height: 0px"]')).toBeNull();
    // view 모드는 root 기준입니다. 너비 120인 콘텐츠가 왼쪽 경계 0 + overflowPadding 8까지 밀립니다.
    expect(positionerStyle()).toContain("left: 8px");

    // 가로 회전: root 크기와 함께 좌우 inset 47이 생깁니다.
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
    await settle();
    const rendersAfterOpen = contextRenders;
    geometry.getRectByRef.mockClear();

    // 가로 스크롤처럼 기준 요소만 움직입니다.
    referenceBox = { ...referenceBox, left: 60 };
    firePage("touchmove");
    await flush();

    expect(positionerStyle()).toContain("left: 20px");
    expect(contextRenders).toBe(rendersAfterOpen);
    const rootCalls = geometry.getRectByRef.mock.calls.filter(([ref]) => ref.current === ROOT);
    const referenceCalls = geometry.getRectByRef.mock.calls.filter(
      ([ref]) => elementForRef(ref.current)?.textContent === "기준",
    );
    // 같은 frame에 측정하는 두 Popover가 root 측정 하나를 함께 씁니다.
    expect(referenceCalls.length).toBeGreaterThanOrEqual(2);
    expect(rootCalls.length * 2).toBe(referenceCalls.length);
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

describe("Popover position tracking", () => {
  let requestPositionUpdate: () => void;

  function Capture() {
    requestPositionUpdate = usePopoverContext().requestPositionUpdate;
    return null;
  }

  function Example(props: Popover.RootProps) {
    return (
      <Popover.Root defaultOpen placement="bottom" {...props}>
        <Popover.Trigger className="trigger">
          <text>열기</text>
        </Popover.Trigger>
        <Capture />
        <Bubble />
      </Popover.Root>
    );
  }

  // reference 100..140, content width 120
  const OPENED = "left: 60px";
  // reference 60..100
  const FOLLOWED = "left: 20px";

  function moveReference() {
    referenceBox = { ...referenceBox, left: 60 };
  }

  it("stops measuring and requesting frames once the position stays the same", async () => {
    render(<Example />);
    await settle();
    expect(positionerStyle()).toContain(OPENED);
    expect(frames.size).toBe(0);
    geometry.getRectByRef.mockClear();

    moveReference();
    await flush();

    expect(geometry.getRectByRef).not.toHaveBeenCalled();
    expect(frames.size).toBe(0);
    expect(positionerStyle()).toContain(OPENED);
  });

  it.each(["touchstart", "touchmove", "touchend", "touchcancel", "wheel"] as const)(
    "measures again on a page %s",
    async (type) => {
      render(<Example />);
      await settle();

      moveReference();
      firePage(type);
      await flush();

      expect(positionerStyle()).toContain(FOLLOWED);
      await settle();
      expect(frames.size).toBe(0);
    },
  );

  it("runs the consumer's page handlers along with its own", async () => {
    const handlers = {
      "global-bindtouchstart": rs.fn(),
      "global-bindtouchmove": rs.fn(),
      "global-bindtouchend": rs.fn(),
      "global-bindtouchcancel": rs.fn(),
      "global-bindwheel": rs.fn(),
    };
    render(
      <Popover.Root defaultOpen placement="bottom">
        <Popover.Trigger>
          <text>열기</text>
        </Popover.Trigger>
        <Popover.Positioner className="positioner">
          <Popover.Content className="content" {...handlers} />
        </Popover.Positioner>
      </Popover.Root>,
    );
    await settle();

    moveReference();
    firePage("touchstart");
    firePage("touchmove");
    firePage("touchend");
    firePage("touchcancel");
    firePage("wheel");
    await flush();

    for (const handler of Object.values(handlers)) expect(handler).toHaveBeenCalledTimes(1);
    expect(positionerStyle()).toContain(FOLLOWED);
  });

  it("measures again when the reference reports a layout change", async () => {
    render(<Example />);
    await settle();

    moveReference();
    fireEvent.layoutchange(query(".trigger"));
    await flush();

    expect(positionerStyle()).toContain(FOLLOWED);
  });

  it("measures again when the content reports a layout change of the same size", async () => {
    render(<Example />);
    await settle();

    moveReference();
    fireEvent.layoutchange(query(".content"), { detail: { width: 120, height: 40 } });
    await flush();

    expect(positionerStyle()).toContain(FOLLOWED);
  });

  it("measures again when requestPositionUpdate is called", async () => {
    render(<Example />);
    await settle();

    moveReference();
    requestPositionUpdate();
    await flush();

    expect(positionerStyle()).toContain(FOLLOWED);
  });

  it("measures again when the root is resized", async () => {
    referenceBox = { left: 330, top: 300, width: 40, height: 40 };
    render(<Example />);
    await settle();
    // Centered at 290..410, then shifted inside the right edge 390 - overflowPadding 8.
    expect(positionerStyle()).toContain("left: 262px");

    const landscape = { left: 0, top: 0, width: 844, height: 390 };
    safeAreaBox = landscape;
    resizeRoot(landscape);
    await flush();

    expect(positionerStyle()).toContain("left: 290px");
  });

  it("measures every frame with positionTracking always", async () => {
    render(<Example positionTracking="always" />);
    await settle();
    expect(frames.size).toBe(1);
    geometry.getRectByRef.mockClear();

    moveReference();
    await flush(3);

    expect(positionerStyle()).toContain(FOLLOWED);
    const rootCalls = geometry.getRectByRef.mock.calls.filter(([ref]) => ref.current === ROOT);
    expect(rootCalls).toHaveLength(3);
    expect(frames.size).toBe(1);
  });

  it("stops when closed and measures again when reopened", async () => {
    render(<Example positionTracking="always" />);
    await flush();
    expect(frames.size).toBe(1);

    fireEvent.tap(query(".trigger"));
    await flush(2);
    expect(frames.size).toBe(0);
    geometry.getRectByRef.mockClear();
    moveReference();
    await flush();
    expect(geometry.getRectByRef).not.toHaveBeenCalled();

    fireEvent.tap(query(".trigger"));
    await flush();
    expect(positionerStyle()).toContain(FOLLOWED);
  });

  it("cancels the pending frame when unmounted", async () => {
    const { unmount } = render(<Example />);
    await flush();
    expect(frames.size).toBe(1);

    unmount();

    expect(frames.size).toBe(0);
  });
});

// 테스트의 수동 frame 큐는 측정 정착이 기다리지 않으므로 action 안에서 flush한다.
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
      fireEvent.tap(query(".trigger"));
      await flush();
    }, "open");
    expect(query(".trigger")).toHaveAttribute("accessibility-value", "expanded");
    await expectRenderSnapshot(async () => {
      referenceBox = { ...referenceBox, left: 60 };
      firePage("touchmove");
      await flush();
    }, "reference move");
    expect(positionerStyle()).toContain("left: 20px");
    await expectRenderSnapshot(async () => {
      firePage("touchmove");
      await flush();
    }, "same reference");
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
