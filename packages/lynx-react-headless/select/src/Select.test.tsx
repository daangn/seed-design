import "@testing-library/jest-dom";
import { useState } from "@lynx-js/react";
import { act, cleanup, createEvent, fireEvent, render } from "@lynx-js/react/testing-library";
import * as actualLynxUiCommon from "@lynx-js/lynx-ui-common" with { rstest: "importActual" };
import type { Rect } from "@seed-design/lynx-react-floating";
import { expectRenderSnapshot } from "@seed-design/lynx-rstest-config/renders";
import { SafeAreaProvider } from "@seed-design/lynx-react-use-safe-area";
import { beforeEach, describe, expect, it, rs } from "@rstest/core";

import { Select, type SelectOpenChangeDetails, type SelectSelectedItem } from "./index.js";

const geometry = rs.hoisted(() => ({ getRectByRef: rs.fn() }));

rs.mock("@lynx-js/lynx-ui-common", () => ({
  ...actualLynxUiCommon,
  getRectByRef: geometry.getRectByRef,
  // For the reference element, `measureReferenceRect` calls `boundingClientRect` directly.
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
let listBox: Box;
let itemBoxes: Record<string, Box>;

function toRect({ left, top, width, height }: Box): Rect {
  return { left, top, width, height, right: left + width, bottom: top + height };
}

function elementForRef(current: unknown) {
  if (!current || typeof current !== "object" || !("refAttr" in current)) return null;
  const refAttr = current.refAttr;
  if (!Array.isArray(refAttr)) return null;
  return elementTree.root?.querySelector(`[react-ref-${refAttr[0]}-${refAttr[1]}]`) ?? null;
}

const PROBE_STYLE = "width:0px;height:0px";

/**
 * SafeAreaProbe draws two 0×0 views, top-left then bottom-right, placed at the px insets of their
 * inline style. jsdom drops `env()` values, so a missing host value counts as 0.
 */
function safeAreaProbeRect(element: Element | null) {
  const style = element ? styleOf(element) : "";
  if (!style.includes(PROBE_STYLE)) return null;

  const inset = (edge: string) =>
    Number(style.match(new RegExp(`(?:^|;)${edge}:([\\d.]+)px`))?.[1] ?? 0);

  const previous = element?.previousElementSibling;

  return previous && styleOf(previous).includes(PROBE_STYLE)
    ? toRect({ left: 390 - inset("right"), top: 844 - inset("bottom"), width: 0, height: 0 })
    : toRect({ left: inset("left"), top: inset("top"), width: 0, height: 0 });
}

function setSafeAreaInsetBottom(safeAreaInsetBottom: number | undefined) {
  for (const target of [
    lynxTestingEnv.backgroundThread.globalThis,
    lynxTestingEnv.mainThread.globalThis,
    globalThis,
  ] as Array<Record<string, unknown>>) {
    target["lynx"] = { ...(target["lynx"] as object), __globalProps: { safeAreaInsetBottom } };
  }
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

function fireNativeEvent(element: Element, eventName: string) {
  const init = { eventType: "bindEvent", eventName, detail: {} };
  const event = createEvent(`bindEvent:${eventName}`, element, init);
  Object.assign(event, init);
  lynxTestingEnv.switchToBackgroundThread();

  act(() => {
    element.dispatchEvent(event);
  });
}

// Strip whitespace from the serialized inline style to compare in `prop:value` form.
function styleOf(element: Element) {
  return (element.getAttribute("style") ?? "").replace(/\s/g, "");
}

/**
 * The Positioner className goes on the layer element. Its first child is the measured layer, and
 * that layer's first child is the backdrop.
 */
function backdrop() {
  const element = query(".positioner").firstElementChild?.firstElementChild;
  if (!element) throw new Error("Expected the select backdrop to be rendered.");
  return element;
}

beforeEach(() => {
  cleanup();
  setSafeAreaInsetBottom(undefined);
  frames.length = 0;
  triggerBox = { left: 20, top: 100, width: 350, height: 48 };
  listBox = { left: 0, top: 0, width: 350, height: 200 };
  itemBoxes = {};
  const createSelectorQuery = () => ({ selectRoot: () => ROOT });
  const requestAnimationFrame = (callback: () => void) => frames.push(callback);

  for (const target of [
    lynxTestingEnv.backgroundThread.globalThis,
    lynxTestingEnv.mainThread.globalThis,
    globalThis,
  ] as Array<Record<string, unknown>>) {
    target["requestAnimationFrame"] = requestAnimationFrame;
    target["cancelAnimationFrame"] = () => {};
    // lynx-ui OverlayView delays showing via lynx.requestAnimationFrame when overlayLevel is set.
    target["lynx"] = { ...(target["lynx"] as object), createSelectorQuery, requestAnimationFrame };
  }

  geometry.getRectByRef.mockImplementation(async (ref: { current: unknown }) => {
    if (ref.current === ROOT) return toRect({ left: 0, top: 0, width: 390, height: 844 });
    const element = elementForRef(ref.current);
    const safeArea = safeAreaProbeRect(element);
    if (safeArea) return safeArea;

    if (element?.parentElement?.classList.contains("positioner")) {
      return toRect({ left: 0, top: 0, width: 390, height: 844 });
    }

    if (element?.classList.contains("list")) return toRect(listBox);
    const value = element?.getAttribute("data-value");
    if (value && itemBoxes[value]) return toRect(itemBoxes[value]);
    return toRect(triggerBox);
  });
});

function TestSelect({
  calls = [],
  rootProps,
  positionerProps,
  contentProps,
  scrollAreaRef,
}: {
  calls?: string[];
  rootProps?: Select.RootProps;
  positionerProps?: Select.PositionerProps;
  contentProps?: Select.ContentProps;
  scrollAreaRef?: (node: unknown) => void;
}) {
  return (
    <Select.Root
      onValueChange={(value: string[]) => calls.push(`value:${value.join(",")}`)}
      onOpenChange={(open: boolean, details: SelectOpenChangeDetails) =>
        calls.push(`open:${open}:${details.reason}`)
      }
      {...rootProps}
    >
      <Select.Trigger className="trigger" bindtap={() => calls.push("trigger")}>
        <Select.Value className="value" />
        <Select.Placeholder>선택</Select.Placeholder>
      </Select.Trigger>
      <Select.Positioner className="positioner" {...positionerProps}>
        <Select.Content className="content" {...contentProps}>
          <Select.ScrollArea ref={scrollAreaRef} contentClassName="list">
            <Select.Group>
              <Select.GroupLabel>과일</Select.GroupLabel>
              <Select.Item className="item-apple" data-value="apple" value="apple" label="사과" />
              <Select.Item
                className="item-banana"
                data-value="banana"
                value="banana"
                label="바나나"
                disabled
                bindtap={() => calls.push("item:banana")}
              />
              <Select.Item
                className="item-cherry"
                data-value="cherry"
                value="cherry"
                label="체리"
                textValue="체리 열매"
                bindtap={() => calls.push("item:cherry")}
              />
            </Select.Group>
          </Select.ScrollArea>
        </Select.Content>
      </Select.Positioner>
    </Select.Root>
  );
}

describe("Select", () => {
  it("resolves the default value label while closed and keeps the closed layer hidden", () => {
    render(<TestSelect rootProps={{ defaultValue: ["cherry"] }} />);

    expect(query(".value")).toHaveTextContent("체리 열매");
    expect(elementTree.root?.querySelector("overlay")).toBeNull();
    expect(styleOf(query(".positioner"))).toContain("position:fixed");
    expect(styleOf(query(".positioner"))).toContain("display:none");
    // Consume platform touches so dragging the layer on Android does not scroll the native scroll
    // area beneath it.
    const layer = query(".positioner").firstElementChild;
    expect(layer).toHaveAttribute("native-interaction-enabled", "true");
    expect(layer).toHaveAttribute("flatten", "false");
    expect(query(".trigger")).toHaveAttribute("accessibility-value", "collapsed");
  });

  it("shows the placeholder until a value resolves and passes unresolved values to formatValue", () => {
    render(<TestSelect rootProps={{ defaultValue: ["unknown"] }} />);
    expect(query(".trigger")).toHaveTextContent("선택");

    cleanup();

    const formatValue = (items: SelectSelectedItem[]) =>
      items.map((item) => `${item.value}:${item.textValue}:${item.resolved}`).join("|");

    render(
      <TestSelect
        rootProps={{ multiple: true, defaultValue: ["apple", "unknown"], formatValue }}
      />,
    );

    expect(query(".value")).toHaveTextContent("apple:사과:true|unknown::false");
  });

  it("selects a single value, runs the item callback before the change, and closes with itemSelect", () => {
    const calls: string[] = [];
    render(<TestSelect calls={calls} rootProps={{ defaultValue: ["apple"] }} />);

    fireEvent.tap(query(".trigger"));
    expect(query(".trigger")).toHaveAttribute("accessibility-value", "expanded");
    expect(query(".item-apple")).toHaveAttribute("accessibility-value", "selected");

    fireEvent.tap(query(".item-banana"));
    fireEvent.tap(query(".item-cherry"));

    expect(calls).toEqual([
      "trigger",
      "open:true:trigger",
      "item:cherry",
      "value:cherry",
      "open:false:itemSelect",
    ]);

    expect(query(".item-banana")).toHaveAttribute("accessibility-traits", "disabled");
    expect(query(".value")).toHaveTextContent("체리 열매");
    expect(query(".trigger")).toHaveAttribute("accessibility-value", "collapsed");
  });

  it("toggles values in multiple mode and keeps the list open", () => {
    const calls: string[] = [];
    render(<TestSelect calls={calls} rootProps={{ multiple: true, defaultOpen: true }} />);

    fireEvent.tap(query(".item-apple"));
    fireEvent.tap(query(".item-cherry"));
    fireEvent.tap(query(".item-apple"));

    expect(calls).toEqual(["value:apple", "item:cherry", "value:apple,cherry", "value:cherry"]);
    expect(query(".trigger")).toHaveAttribute("accessibility-value", "expanded");
  });

  it("keeps a controlled value until the parent applies it", () => {
    const calls: string[] = [];
    render(<TestSelect calls={calls} rootProps={{ value: ["apple"], defaultOpen: true }} />);

    fireEvent.tap(query(".item-cherry"));

    expect(calls).toEqual(["item:cherry", "value:cherry", "open:false:itemSelect"]);
    expect(query(".value")).toHaveTextContent("사과");
  });

  it("does not open or change the value when the Root is disabled or read-only", () => {
    for (const rootProps of [{ disabled: true }, { readOnly: true }]) {
      cleanup();
      const calls: string[] = [];
      render(<TestSelect calls={calls} rootProps={{ ...rootProps, defaultValue: ["apple"] }} />);

      expect(query(".trigger")).toHaveAttribute("accessibility-traits", "disabled");
      expect(query(".item-cherry")).toHaveAttribute("accessibility-traits", "disabled");
      fireEvent.tap(query(".trigger"));
      fireEvent.tap(query(".item-cherry"));

      expect(calls).toEqual([]);
      expect(query(".trigger")).toHaveAttribute("accessibility-value", "collapsed");
    }
  });

  it("closes a read-only select from the Trigger but not a disabled one", () => {
    for (const rootProps of [{ readOnly: true }, { disabled: true }]) {
      cleanup();
      const calls: string[] = [];
      render(<TestSelect calls={calls} rootProps={{ ...rootProps, defaultOpen: true }} />);

      const closes = "readOnly" in rootProps;

      expect(query(".trigger")).toHaveAttribute(
        "accessibility-traits",
        closes ? "button" : "disabled",
      );

      fireEvent.tap(query(".trigger"));

      expect(query(".trigger")).toHaveAttribute(
        "accessibility-value",
        closes ? "collapsed" : "expanded",
      );

      expect(calls).toEqual(closes ? ["trigger", "open:false:trigger"] : []);
    }
  });

  it("keeps the content hidden until it is measured, then places it under the trigger in layer coordinates", async () => {
    render(<TestSelect rootProps={{ defaultOpen: true }} />);
    expect(styleOf(query(".content"))).toContain("visibility:hidden");

    await flush();

    const style = styleOf(query(".content"));
    expect(style).toContain("visibility:visible");
    expect(style).toContain("left:20px");
    // 8px gutter below the reference element
    expect(style).toContain("top:156px");
    expect(style).toContain("width:350px");
    expect(styleOf(query(".positioner"))).toContain("display:flex");
  });

  it("limits the width to the available width and measures the list again", async () => {
    triggerBox = { left: 5, top: 100, width: 380, height: 48 };
    render(<TestSelect rootProps={{ defaultOpen: true }} />);
    await flush();

    // Screen width 390 - overflowPadding 8 × 2
    expect(styleOf(query(".content"))).toContain("width:374px");
    expect(styleOf(query(".content"))).toContain("visibility:visible");
  });

  it("keeps the list above the host's bottom safe area inset", async () => {
    setSafeAreaInsetBottom(34);
    triggerBox = { left: 20, top: 520, width: 350, height: 48 };
    listBox = { left: 0, top: 0, width: 350, height: 300 };
    render(<TestSelect rootProps={{ defaultOpen: true }} />);
    await flush();

    // Extends down only to screen height 844 - bottom inset 34 - overflowPadding 8 = 802.
    expect(styleOf(query(".content"))).toContain("top:576px");
    expect(styleOf(query(".list").parentElement!)).toContain("height:226px");
  });

  it("keeps the list above the provider's bottom safe area inset without a probe", async () => {
    triggerBox = { left: 20, top: 520, width: 350, height: 48 };
    listBox = { left: 0, top: 0, width: 350, height: 300 };

    const { container } = render(
      <SafeAreaProvider insets={{ top: 0, right: 0, bottom: 34, left: 0 }}>
        <TestSelect rootProps={{ defaultOpen: true }} />
      </SafeAreaProvider>,
    );

    await flush();

    expect(container.querySelector('[style*="width: 0px; height: 0px"]')).toBeNull();
    // Extends down only to layer height 844 - bottom inset 34 - overflowPadding 8 = 802.
    expect(styleOf(query(".content"))).toContain("top:576px");
    expect(styleOf(query(".list").parentElement!)).toContain("height:226px");
  });

  it("hides the previous position when reopened before the exit transition ends", async () => {
    const calls: string[] = [];
    render(<TestSelect calls={calls} rootProps={{ defaultOpen: true }} />);
    await flush();
    expect(styleOf(query(".content"))).toContain("top:156px");

    fireEvent.tap(backdrop());
    triggerBox = { left: 20, top: 300, width: 350, height: 48 };
    fireEvent.tap(query(".trigger"));

    expect(calls).toEqual(["open:false:interactOutside", "trigger", "open:true:trigger"]);
    expect(styleOf(query(".content"))).toContain("visibility:hidden");

    await flush();
    expect(styleOf(query(".content"))).toContain("visibility:visible");
    expect(styleOf(query(".content"))).toContain("top:356px");
  });

  it("scrolls a long list only as far as needed to show the selected item", async () => {
    const exec = rs.fn();
    const scrollBy = rs.fn(() => ({ exec }));
    listBox = { left: 0, top: 0, width: 350, height: 300 };
    itemBoxes = { cherry: { left: 0, top: 250, width: 350, height: 40 } };

    render(
      <TestSelect
        rootProps={{ defaultValue: ["cherry"], defaultOpen: true }}
        contentProps={{ maxHeight: 100 }}
        scrollAreaRef={(node) => {
          if (node && typeof node === "object") Object.assign(node, { invoke: scrollBy });
        }}
      />,
    );

    await flush();

    expect(styleOf(query(".list").parentElement!)).toContain("height:100px");
    expect(query(".list").parentElement).toHaveAttribute("enable-scroll", "true");
    expect(scrollBy).toHaveBeenCalledTimes(1);
    expect(scrollBy).toHaveBeenCalledWith({ method: "scrollBy", params: { offset: 190 } });
    expect(exec).toHaveBeenCalledTimes(1);
  });

  it("closes from the trigger area over the layer with the trigger reason", async () => {
    const calls: string[] = [];
    render(<TestSelect calls={calls} rootProps={{ defaultOpen: true }} />);
    await flush();

    const proxy = Array.from(query(".positioner").querySelectorAll("view")).find((element) =>
      styleOf(element).includes("width:350px;height:48px"),
    );

    if (!proxy) throw new Error("Expected the trigger tap area to be rendered.");
    fireEvent.tap(proxy);
    expect(calls).toEqual(["trigger", "open:false:trigger"]);
  });

  it("hides the layer after closing even without an exit transition signal", async () => {
    rs.useFakeTimers();

    try {
      render(<TestSelect rootProps={{ defaultOpen: true }} />);
      for (let round = 0; round < 5; round += 1) await act(() => rs.advanceTimersByTimeAsync(0));
      expect(styleOf(query(".content"))).toContain("visibility:visible");

      fireEvent.tap(backdrop());
      await act(() => rs.advanceTimersByTimeAsync(199));
      expect(styleOf(query(".positioner"))).toContain("display:flex");
      await act(() => rs.advanceTimersByTimeAsync(1));
      expect(styleOf(query(".positioner"))).toContain("display:none");
    } finally {
      rs.useRealTimers();
    }
  });

  it("renders a native overlay with a container, hides it with visible while closed, and ignores that dismissal", async () => {
    const calls: string[] = [];
    render(<TestSelect calls={calls} positionerProps={{ container: "window" }} />);
    const overlay = query("overlay");

    expect(overlay).toHaveAttribute("visible", "false");
    expect(query(".positioner")).toHaveAttribute("event-through", "false");
    expect(styleOf(query(".positioner"))).toContain("position:relative");
    fireNativeEvent(overlay, "dismissoverlay");
    expect(calls).toEqual([]);

    fireEvent.tap(query(".trigger"));
    await flush();
    expect(overlay).toHaveAttribute("visible", "true");

    fireNativeEvent(overlay, "requestclose");
    expect(calls).toEqual(["trigger", "open:true:trigger", "open:false:dismiss"]);
  });

  it("remounts the native overlay closed by a close request so it shows again on reopen", async () => {
    const calls: string[] = [];
    render(<TestSelect calls={calls} positionerProps={{ container: "window" }} />);
    const overlay = query("overlay");

    fireEvent.tap(query(".trigger"));
    await flush();
    fireNativeEvent(overlay, "requestclose");
    await flush();

    const remounted = query("overlay");
    expect(remounted).not.toBe(overlay);
    expect(remounted).toHaveAttribute("visible", "false");

    fireEvent.tap(query(".trigger"));
    await flush();
    expect(query("overlay")).toBe(remounted);
    expect(remounted).toHaveAttribute("visible", "true");

    expect(calls).toEqual([
      "trigger",
      "open:true:trigger",
      "open:false:dismiss",
      "trigger",
      "open:true:trigger",
    ]);
  });

  it("ignores the overlay dismissal sent before an overlayLevel layer is shown", () => {
    const calls: string[] = [];

    render(
      <TestSelect
        calls={calls}
        rootProps={{ defaultOpen: true }}
        positionerProps={{ container: "window", overlayLevel: 2 }}
      />,
    );

    const overlay = query("overlay");

    fireNativeEvent(overlay, "dismissoverlay");
    expect(calls).toEqual([]);

    fireNativeEvent(overlay, "showoverlay");
    fireNativeEvent(overlay, "dismissoverlay");
    expect(calls).toEqual(["open:false:dismiss"]);
    expect(overlay).toHaveAttribute("visible", "false");
  });
});

describe("Select render scenarios", () => {
  const threads = { enableMainThread: true, enableBackgroundThread: true };

  function values(count: number) {
    return Array.from({ length: count }, (_, index) => `item-${index}`);
  }

  function CountedSelect({
    count,
    disabledItem,
    ...rootProps
  }: Select.RootProps & { count: number; disabledItem?: string }) {
    return (
      <Select.Root {...rootProps}>
        <Select.Trigger className="trigger">
          <Select.Value className="value" />
          <Select.Placeholder>선택</Select.Placeholder>
        </Select.Trigger>
        <Select.Positioner className="positioner">
          <Select.Content className="content">
            <Select.ScrollArea contentClassName="list">
              {values(count).map((value) => (
                <Select.Item
                  key={value}
                  className={value}
                  value={value}
                  label={value}
                  disabled={value === disabledItem}
                />
              ))}
            </Select.ScrollArea>
          </Select.Content>
        </Select.Positioner>
      </Select.Root>
    );
  }

  // Measurement does not wait for frames the test advances manually. Open, measure, and close
  // within one action.
  async function settle(action: () => void) {
    action();
    await flush();
  }

  // Without a close-transition signal, the Positioner hides after 200ms.
  async function settleClose(action: () => void) {
    action();
    await flush();
    await act(() => new Promise<void>((resolve) => setTimeout(resolve, 250)));
    await flush();
  }

  async function mount(ui: React.ReactElement) {
    let view!: ReturnType<typeof render>;

    await expectRenderSnapshot(async () => {
      view = render(ui, threads);
      await flush();
    }, "mount");

    return view;
  }

  it.each([3, 6])("uncontrolled single with %i items", async (count) => {
    const view = await mount(<CountedSelect count={count} defaultValue={["item-0"]} />);

    await expectRenderSnapshot(
      () => view.rerender(<CountedSelect count={count} defaultValue={["item-0"]} />),
      "rerender",
    );

    await expectRenderSnapshot(() => settle(() => fireEvent.tap(query(".trigger"))), "open");
    expect(query(".trigger")).toHaveAttribute("accessibility-value", "expanded");

    await expectRenderSnapshot(
      () => settleClose(() => fireEvent.tap(query(".item-1"))),
      "select second",
    );

    expect(query(".value")).toHaveTextContent("item-1");
    expect(query(".trigger")).toHaveAttribute("accessibility-value", "collapsed");
  });

  it.each([3, 6])("uncontrolled multiple with %i items", async (count) => {
    await mount(<CountedSelect count={count} multiple defaultOpen />);
    await expectRenderSnapshot(() => settle(() => fireEvent.tap(query(".item-1"))), "toggle on");
    await expectRenderSnapshot(() => settle(() => fireEvent.tap(query(".item-1"))), "toggle off");
    expect(query(".item-1")).toHaveAttribute("accessibility-value", "not selected");
    expect(query(".trigger")).toHaveAttribute("accessibility-value", "expanded");
  });

  it("dismiss from the backdrop", async () => {
    await mount(<CountedSelect count={3} defaultOpen />);
    await expectRenderSnapshot(() => settleClose(() => fireEvent.tap(backdrop())), "dismiss");
    expect(query(".trigger")).toHaveAttribute("accessibility-value", "collapsed");
  });

  it("controlled by a parent state", async () => {
    function Parent() {
      const [value, setValue] = useState<string[]>([]);
      const [open, setOpen] = useState(false);

      return (
        <CountedSelect
          count={3}
          value={value}
          onValueChange={setValue}
          open={open}
          onOpenChange={setOpen}
        />
      );
    }

    await mount(<Parent />);
    await expectRenderSnapshot(() => settle(() => fireEvent.tap(query(".trigger"))), "open");

    await expectRenderSnapshot(
      () => settleClose(() => fireEvent.tap(query(".item-1"))),
      "select second",
    );

    expect(query(".value")).toHaveTextContent("item-1");
  });

  it("controlled prop change", async () => {
    const view = await mount(<CountedSelect count={3} value={["item-0"]} open={false} />);

    await expectRenderSnapshot(
      () =>
        settle(() => view.rerender(<CountedSelect count={3} value={["item-1"]} open={false} />)),
      "change value",
    );

    expect(query(".value")).toHaveTextContent("item-1");

    await expectRenderSnapshot(
      () => settle(() => view.rerender(<CountedSelect count={3} value={["item-1"]} open />)),
      "open",
    );

    expect(query(".trigger")).toHaveAttribute("accessibility-value", "expanded");
  });

  it("disabled", async () => {
    const view = await mount(<CountedSelect count={3} disabled defaultValue={["item-0"]} />);
    await expectRenderSnapshot(() => settle(() => fireEvent.tap(query(".trigger"))), "tap trigger");
    expect(query(".trigger")).toHaveAttribute("accessibility-value", "collapsed");

    await expectRenderSnapshot(
      () => settle(() => view.rerender(<CountedSelect count={3} defaultValue={["item-0"]} />)),
      "enable",
    );
  });

  it("disabled item", async () => {
    await mount(<CountedSelect count={3} defaultOpen disabledItem="item-1" />);
    await expectRenderSnapshot(() => settle(() => fireEvent.tap(query(".item-1"))), "tap item");
    expect(query(".item-1")).toHaveAttribute("accessibility-value", "not selected");
  });
});
