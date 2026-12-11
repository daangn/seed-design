import "@testing-library/jest-dom";
import { act, createEvent, fireEvent, render } from "@lynx-js/react/testing-library";
import * as actualLynxUiCommon from "@lynx-js/lynx-ui-common" with { rstest: "importActual" };
import { type ReactElement, useState } from "@lynx-js/react";
import { expectRenderSnapshot } from "@seed-design/lynx-rstest-config/renders";
import type { Rect } from "@seed-design/lynx-react-floating";
import { beforeEach, describe, expect, it, rs } from "@rstest/core";

import { Menu, type MenuOpenChangeDetails } from "./index.js";

const geometry = rs.hoisted(() => ({ getRectByRef: rs.fn() }));

rs.mock("@lynx-js/lynx-ui-common", () => ({
  ...actualLynxUiCommon,
  getRectByRef: geometry.getRectByRef,
  // `measureReferenceRect` calls `boundingClientRect` directly for the reference element.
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
let triggerBox: Box;
let layerBox: Box;

function toRect({ left, top, width, height }: Box): Rect {
  return { left, top, width, height, right: left + width, bottom: top + height };
}

function elementForRef(current: unknown) {
  if (!current || typeof current !== "object" || !("refAttr" in current)) return null;
  const refAttr = current.refAttr;
  if (!Array.isArray(refAttr)) return null;
  return elementTree.root?.querySelector(`[react-ref-${refAttr[0]}-${refAttr[1]}]`) ?? null;
}

// Measurement goes through async native queries, so alternate between frames and macrotasks.
async function flush(rounds = 10) {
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

function fireNativeEvent(element: Element, eventName: string, detail: Record<string, number> = {}) {
  const init = { eventType: "bindEvent", eventName, detail };
  const event = createEvent(`bindEvent:${eventName}`, element, init);
  Object.assign(event, init);
  lynxTestingEnv.switchToBackgroundThread();

  act(() => {
    element.dispatchEvent(event);
  });
}

// The Positioner className lands on the layer element; the layer view used for measurement is its first child.
function layer() {
  const element = query(".positioner").firstElementChild;
  if (!element) throw new Error("Expected the menu layer to be rendered.");
  return element;
}

/** The layer's first child is the backdrop covering the whole screen. */
function backdrop() {
  const element = layer().firstElementChild;
  if (!element) throw new Error("Expected the menu backdrop to be rendered.");
  return element;
}

// Strip whitespace from the serialized inline style to compare in `prop:value` form.
function styleOf(element: Element) {
  return (element.getAttribute("style") ?? "").replace(/\s/g, "");
}

function contentStyle() {
  return styleOf(query(".content"));
}

async function measureContent(size: { width: number; height: number }) {
  fireNativeEvent(query(".content"), "layoutchange", size);
  await flush();
}

beforeEach(() => {
  frames.length = 0;
  triggerBox = { left: 100, top: 300, width: 40, height: 40 };
  layerBox = { left: 0, top: 20, width: 390, height: 844 };
  const createSelectorQuery = () => ({ selectRoot: () => ROOT });
  const requestAnimationFrame = (callback: () => void) => frames.push(callback);

  for (const target of [
    lynxTestingEnv.backgroundThread.globalThis,
    lynxTestingEnv.mainThread.globalThis,
    globalThis,
  ] as Array<Record<string, unknown>>) {
    target["requestAnimationFrame"] = requestAnimationFrame;
    target["cancelAnimationFrame"] = () => {};
    // lynx-ui OverlayView defers showing via lynx.requestAnimationFrame when overlayLevel is set.
    target["lynx"] = { ...(target["lynx"] as object), createSelectorQuery, requestAnimationFrame };
  }

  geometry.getRectByRef.mockImplementation(async (ref: { current: unknown }) => {
    if (ref.current === ROOT) return toRect({ left: 0, top: 0, width: 390, height: 844 });
    const element = elementForRef(ref.current);

    // With no host safe area, the SafeAreaProbe's two 0×0 corners are the root's top-left and bottom-right.
    if (element && styleOf(element).includes("width:0px;height:0px")) {
      return element.previousElementSibling
        ? toRect({ left: 390, top: 844, width: 0, height: 0 })
        : toRect({ left: 0, top: 0, width: 0, height: 0 });
    }

    if (element?.parentElement?.classList.contains("positioner")) return toRect(layerBox);
    return toRect(triggerBox);
  });
});

function TestMenu({
  calls = [],
  rootProps,
  positionerProps,
  triggerDisabled,
}: {
  calls?: string[];
  rootProps?: Menu.RootProps;
  positionerProps?: Menu.PositionerProps;
  triggerDisabled?: boolean;
}) {
  return (
    <Menu.Root
      onOpenChange={(open: boolean, details: MenuOpenChangeDetails) =>
        calls.push(`open:${open}:${details.reason}`)
      }
      {...rootProps}
    >
      <Menu.Trigger
        className="trigger"
        disabled={triggerDisabled}
        bindtap={() => calls.push("trigger")}
      >
        <text>열기</text>
      </Menu.Trigger>
      <Menu.Positioner className="positioner" {...positionerProps}>
        <Menu.Content className="content">
          <Menu.Group>
            <Menu.GroupLabel>그룹</Menu.GroupLabel>
            <Menu.Item className="item-edit" bindtap={() => calls.push("item:edit")}>
              <text>편집</text>
            </Menu.Item>
            <Menu.Item className="item-delete" disabled bindtap={() => calls.push("item:delete")}>
              <text>삭제</text>
            </Menu.Item>
          </Menu.Group>
        </Menu.Content>
      </Menu.Positioner>
    </Menu.Root>
  );
}

describe("Menu", () => {
  it("toggles with the trigger, runs the user tap handler before reporting the change, and exposes expanded state", () => {
    const calls: string[] = [];
    render(<TestMenu calls={calls} />);
    const trigger = query(".trigger");

    expect(trigger).toHaveAttribute("accessibility-value", "collapsed");
    expect(trigger).toHaveAttribute("accessibility-traits", "button");
    expect(elementTree.root?.querySelector(".positioner")).toBeNull();

    fireEvent.tap(trigger);
    expect(calls).toEqual(["trigger", "open:true:trigger"]);
    expect(trigger).toHaveAttribute("accessibility-value", "expanded");
    expect(query(".positioner")).toBeInTheDocument();
  });

  it("does not open from a disabled Root or Trigger", () => {
    for (const props of [{ rootProps: { disabled: true } }, { triggerDisabled: true }]) {
      const calls: string[] = [];
      const { unmount } = render(<TestMenu calls={calls} {...props} />);
      const trigger = query(".trigger");

      expect(trigger).toHaveAttribute("accessibility-traits", "disabled");
      fireEvent.tap(trigger);
      expect(calls).toEqual([]);
      expect(trigger).toHaveAttribute("accessibility-value", "collapsed");
      unmount();
    }
  });

  it("runs the item callback before closing with itemClick and ignores disabled items", () => {
    const calls: string[] = [];
    render(<TestMenu calls={calls} rootProps={{ defaultOpen: true }} />);

    expect(query(".item-delete")).toHaveAttribute("accessibility-traits", "disabled");
    fireEvent.tap(query(".item-delete"));
    expect(calls).toEqual([]);

    fireEvent.tap(query(".item-edit"));
    expect(calls).toEqual(["item:edit", "open:false:itemClick"]);
    expect(query(".trigger")).toHaveAttribute("accessibility-value", "collapsed");
  });

  it("keeps the content hidden until it is measured, then places it in layer coordinates", async () => {
    render(<TestMenu rootProps={{ defaultOpen: true }} />);
    await flush();

    expect(contentStyle()).toContain("visibility:hidden");

    await measureContent({ width: 200, height: 300 });

    const style = contentStyle();
    expect(style).toContain("visibility:visible");
    // 8px gutter below the reference. Screen top 348 minus layer top 20.
    expect(style).toContain("top:328px");
    expect(style).toContain("left:20px");
    expect(style).toContain("width:200px");
    expect(style).toContain("max-height:300px");
  });

  it("limits a long list to the available height", async () => {
    render(<TestMenu rootProps={{ defaultOpen: true }} />);
    await flush();
    await measureContent({ width: 200, height: 900 });

    // Screen height 844 - reference bottom 348 - overflowPadding 8
    expect(contentStyle()).toContain("max-height:488px");
  });

  it("hides the previous position when reopened before the exit transition ends", async () => {
    const calls: string[] = [];
    render(<TestMenu calls={calls} rootProps={{ defaultOpen: true }} />);
    await flush();
    await measureContent({ width: 200, height: 300 });
    expect(contentStyle()).toContain("visibility:visible");

    fireEvent.tap(backdrop());
    triggerBox = { left: 100, top: 100, width: 40, height: 40 };
    fireEvent.tap(query(".trigger"));

    expect(calls).toEqual(["open:false:interactOutside", "trigger", "open:true:trigger"]);
    expect(contentStyle()).toContain("visibility:hidden");

    await flush();
    expect(contentStyle()).toContain("visibility:visible");
    expect(contentStyle()).toContain("top:128px");
  });

  it("closes from the trigger area over the layer with the trigger reason", async () => {
    const calls: string[] = [];
    render(<TestMenu calls={calls} rootProps={{ defaultOpen: true }} />);
    await flush();
    await measureContent({ width: 200, height: 300 });

    // Tap area with the same size (40×40) and position as the Trigger.
    const proxy = Array.from(layer().querySelectorAll("view")).find((element) =>
      styleOf(element).includes("width:40px;height:40px"),
    );

    if (!proxy) throw new Error("Expected the trigger tap area to be rendered.");
    expect(styleOf(proxy)).toContain("top:280px");
    fireEvent.tap(proxy);
    expect(calls).toEqual(["trigger", "open:false:trigger"]);
  });

  it("unmounts after closing even without an exit transition signal", async () => {
    rs.useFakeTimers();

    try {
      render(<TestMenu rootProps={{ defaultOpen: true }} />);
      await rs.advanceTimersByTimeAsync(0);
      fireNativeEvent(query(".content"), "layoutchange", { width: 200, height: 300 });
      await rs.advanceTimersByTimeAsync(0);
      expect(contentStyle()).toContain("visibility:visible");

      fireEvent.tap(backdrop());
      await act(() => rs.advanceTimersByTimeAsync(199));
      expect(query(".positioner")).toBeInTheDocument();
      await act(() => rs.advanceTimersByTimeAsync(1));
      expect(elementTree.root?.querySelector(".positioner")).toBeNull();
    } finally {
      rs.useRealTimers();
    }
  });

  it("renders a fixed view layer without a container", () => {
    render(<TestMenu rootProps={{ defaultOpen: true }} />);

    expect(elementTree.root?.querySelector("overlay")).toBeNull();
    expect(styleOf(query(".positioner"))).toContain("position:fixed");
    // Consumes platform touches so dragging the layer on Android does not scroll the native scroll area below.
    expect(layer()).toHaveAttribute("native-interaction-enabled", "true");
    expect(layer()).toHaveAttribute("flatten", "false");
  });

  it("renders a native overlay with a container and closes on its close request", () => {
    const calls: string[] = [];

    render(
      <TestMenu
        calls={calls}
        rootProps={{ defaultOpen: true }}
        positionerProps={{ container: "window" }}
      />,
    );

    const overlay = query("overlay");

    expect(query(".positioner")).toHaveAttribute("event-through", "false");
    expect(styleOf(query(".positioner"))).toContain("position:relative");

    fireNativeEvent(overlay, "requestclose");
    expect(calls).toEqual(["open:false:dismiss"]);
  });

  it("keeps the user's event-through choice on the overlay layer", () => {
    render(
      <TestMenu
        rootProps={{ defaultOpen: true }}
        positionerProps={{ container: "window", overlayViewProps: { "event-through": true } }}
      />,
    );

    expect(query(".positioner")).toHaveAttribute("event-through", "true");
  });

  it("ignores the overlay dismissal sent before an overlayLevel layer is shown", () => {
    const calls: string[] = [];

    render(
      <TestMenu
        calls={calls}
        rootProps={{ defaultOpen: true }}
        positionerProps={{ container: "window", overlayLevel: 2 }}
      />,
    );

    const overlay = query("overlay");

    fireNativeEvent(overlay, "dismissoverlay");
    expect(calls).toEqual([]);
    expect(query(".positioner")).toBeInTheDocument();

    fireNativeEvent(overlay, "showoverlay");
    fireNativeEvent(overlay, "dismissoverlay");
    expect(calls).toEqual(["open:false:dismiss"]);
    expect(elementTree.root?.querySelector(".positioner")).toBeNull();
  });

  it("unmounts a dismissed overlay even when the controlled parent keeps it open", () => {
    const calls: string[] = [];

    render(
      <TestMenu
        calls={calls}
        rootProps={{ open: true }}
        positionerProps={{ container: "window", overlayLevel: 2 }}
      />,
    );

    const overlay = query("overlay");

    fireNativeEvent(overlay, "showoverlay");
    fireNativeEvent(overlay, "dismissoverlay");

    expect(calls).toEqual(["open:false:dismiss"]);
    expect(elementTree.root?.querySelector(".positioner")).toBeNull();
  });
});

// Measurement settling does not wait on the test's manual frame queue, so flush inside act.
describe("Menu render scenarios", () => {
  const threads = { enableMainThread: true, enableBackgroundThread: true };

  async function waitExitFallback() {
    await act(async () => {
      const { promise, resolve } = Promise.withResolvers<void>();
      setTimeout(resolve, 250);
      await promise;
    });
  }

  function CountedMenu({
    count,
    rootProps,
    triggerDisabled,
  }: {
    count: number;
    rootProps?: Menu.RootProps;
    triggerDisabled?: boolean;
  }) {
    return (
      <Menu.Root {...rootProps}>
        <Menu.Trigger className="trigger" disabled={triggerDisabled}>
          <text>열기</text>
        </Menu.Trigger>
        <Menu.Positioner className="positioner">
          <Menu.Content className="content">
            {Array.from({ length: count }, (_, index) => (
              <Menu.Item key={index} className={`item-${index}`} disabled={index === 1}>
                <text>{`항목 ${index}`}</text>
              </Menu.Item>
            ))}
          </Menu.Content>
        </Menu.Positioner>
      </Menu.Root>
    );
  }

  async function mount(ui: ReactElement) {
    let view!: ReturnType<typeof render>;

    await expectRenderSnapshot(async () => {
      view = render(ui, threads);
      await flush();
    }, "mount");

    return view;
  }

  it.each([3, 6])("uncontrolled with %i items", async (count) => {
    const view = await mount(<CountedMenu count={count} />);
    await expectRenderSnapshot(() => view.rerender(<CountedMenu count={count} />), "rerender");

    await expectRenderSnapshot(async () => {
      fireEvent.tap(query(".trigger"));
      await flush();
    }, "open");

    expect(query(".trigger")).toHaveAttribute("accessibility-value", "expanded");
    await expectRenderSnapshot(() => measureContent({ width: 200, height: 300 }), "content layout");
    expect(contentStyle()).toContain("visibility:visible");

    await expectRenderSnapshot(
      () => measureContent({ width: 200, height: 300 }),
      "same content layout",
    );

    await expectRenderSnapshot(() => fireEvent.tap(query(".item-1")), "tap disabled item");

    await expectRenderSnapshot(async () => {
      fireEvent.tap(query(".item-0"));
      await flush(2);
      await waitExitFallback();
    }, "select item");

    expect(elementTree.root?.querySelector(".positioner")).toBeNull();
  });

  it("closes from the backdrop", async () => {
    await mount(<CountedMenu count={3} rootProps={{ defaultOpen: true }} />);
    await measureContent({ width: 200, height: 300 });

    await expectRenderSnapshot(async () => {
      fireEvent.tap(backdrop());
      await flush(2);
      await waitExitFallback();
    }, "close");

    expect(elementTree.root?.querySelector(".positioner")).toBeNull();
  });

  it("controlled by a parent state", async () => {
    function Parent() {
      const [open, setOpen] = useState(false);
      return <CountedMenu count={3} rootProps={{ open, onOpenChange: setOpen }} />;
    }

    await mount(<Parent />);

    await expectRenderSnapshot(async () => {
      fireEvent.tap(query(".trigger"));
      await flush();
    }, "open");

    expect(query(".positioner")).toBeInTheDocument();
  });

  it("controlled open prop change", async () => {
    const view = await mount(<CountedMenu count={3} rootProps={{ open: false }} />);

    await expectRenderSnapshot(async () => {
      view.rerender(<CountedMenu count={3} rootProps={{ open: true }} />);
      await flush();
    }, "open");

    expect(query(".positioner")).toBeInTheDocument();

    await expectRenderSnapshot(async () => {
      view.rerender(<CountedMenu count={3} rootProps={{ open: false }} />);
      await flush(2);
      await waitExitFallback();
    }, "close");

    expect(elementTree.root?.querySelector(".positioner")).toBeNull();
  });

  it.each([
    ["disabled root", { rootProps: { disabled: true } }],
    ["disabled trigger", { triggerDisabled: true }],
  ] as const)("%s", async (_, props) => {
    await mount(<CountedMenu count={3} {...props} />);

    await expectRenderSnapshot(async () => {
      fireEvent.tap(query(".trigger"));
      await flush();
    }, "tap disabled");

    expect(query(".trigger")).toHaveAttribute("accessibility-value", "collapsed");
  });
});
