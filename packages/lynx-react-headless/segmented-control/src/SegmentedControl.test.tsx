import "@testing-library/jest-dom";
import { type ReactElement, useEffect, useState } from "@lynx-js/react";
import { act, fireEvent, render } from "@lynx-js/react/testing-library";
import { expectRenderSnapshot } from "@seed-design/lynx-rstest-config/renders";
import { describe, expect, it, rs } from "@rstest/core";
import {
  SegmentedControl,
  SegmentedControlProvider,
  useSegmentedControl,
  useSegmentedControlContext,
  useSegmentedControlItem,
  useSegmentedControlItemContext,
} from "./index.js";

function item(value: string) {
  const node = elementTree.root?.querySelector<HTMLElement>(`.item-${value}`);
  if (!node) throw new Error(`Missing item ${value}`);
  return node;
}

function tap(value: string) {
  fireEvent(item(value), new Event("bindEvent:tap"));
}

function Geometry() {
  const { value, items, segmentCount, segmentIndex } = useSegmentedControlContext();

  return (
    <text className="geometry">{`value=${value} items=${items.join(",")} count=${segmentCount} index=${segmentIndex}`}</text>
  );
}

function styleVariable(element: HTMLElement, name: `--${string}`) {
  // The Lynx test environment stores CSS variables under style[key].
  return (element.style as unknown as Record<string, string>)[name];
}

function geometry() {
  return elementTree.root?.querySelector(".geometry")?.textContent;
}

describe("SegmentedControl", () => {
  it("runs the consumer tap handler before selecting an uncontrolled item", () => {
    const calls: string[] = [];

    render(
      <SegmentedControl.Root
        defaultValue="hot"
        onValueChange={(value) => calls.push(`change:${value}`)}
      >
        <SegmentedControl.Item className="item-hot" value="hot" />
        <SegmentedControl.Item className="item-new" value="new" bindtap={() => calls.push("tap")} />
        <Geometry />
      </SegmentedControl.Root>,
    );

    expect(geometry()).toBe("value=hot items=hot,new count=2 index=0");
    expect(item("hot")).toHaveAttribute("accessibility-traits", "selected");
    expect(item("new")).toHaveAttribute("accessibility-value", "not selected");

    tap("new");

    expect(calls).toEqual(["tap", "change:new"]);
    expect(geometry()).toBe("value=new items=hot,new count=2 index=1");
    expect(item("new")).toHaveAttribute("accessibility-value", "selected");

    tap("new");
    expect(calls).toEqual(["tap", "change:new", "tap"]);
  });

  it("keeps the controlled value until the parent updates it", () => {
    const onValueChange = rs.fn();

    function Parent() {
      const [value, setValue] = useState("hot");

      return (
        <SegmentedControl.Root
          value={value}
          onValueChange={(next) => {
            onValueChange(next);
            if (next !== "old") setValue(next);
          }}
        >
          <SegmentedControl.Item className="item-hot" value="hot" />
          <SegmentedControl.Item className="item-new" value="new" />
          <SegmentedControl.Item className="item-old" value="old" />
          <Geometry />
        </SegmentedControl.Root>
      );
    }

    render(<Parent />);

    tap("old");
    expect(onValueChange).toHaveBeenLastCalledWith("old");
    expect(geometry()).toBe("value=hot items=hot,new,old count=3 index=0");

    tap("new");
    expect(onValueChange).toHaveBeenLastCalledWith("new");
    expect(geometry()).toBe("value=new items=hot,new,old count=3 index=1");
  });

  it("blocks selection and tap handlers for disabled items and roots", () => {
    const onValueChange = rs.fn();
    const bindtap = rs.fn();

    const { rerender } = render(
      <SegmentedControl.Root defaultValue="hot" onValueChange={onValueChange}>
        <SegmentedControl.Item className="item-hot" value="hot" />
        <SegmentedControl.Item className="item-new" value="new" disabled bindtap={bindtap} />
      </SegmentedControl.Root>,
    );

    tap("new");
    expect(item("new")).toHaveAttribute("accessibility-traits", "disabled");

    rerender(
      <SegmentedControl.Root defaultValue="hot" onValueChange={onValueChange} disabled>
        <SegmentedControl.Item className="item-hot" value="hot" />
        <SegmentedControl.Item className="item-new" value="new" bindtap={bindtap} />
      </SegmentedControl.Root>,
    );

    tap("new");
    expect(item("hot")).toHaveAttribute("accessibility-traits", "disabled");
    expect(item("new")).toHaveAttribute("accessibility-traits", "disabled");
    expect(onValueChange).not.toHaveBeenCalled();
    expect(bindtap).not.toHaveBeenCalled();
  });

  it("updates count and index as items mount and unmount", () => {
    function Parent({ values, value }: { values: string[]; value?: string }) {
      return (
        <SegmentedControl.Root value={value}>
          {values.map((itemValue) => (
            <SegmentedControl.Item
              key={itemValue}
              className={`item-${itemValue}`}
              value={itemValue}
            />
          ))}
          <Geometry />
        </SegmentedControl.Root>
      );
    }

    const { rerender } = render(<Parent values={["hot", "new"]} />);
    expect(geometry()).toBe("value=undefined items=hot,new count=2 index=-1");

    rerender(<Parent values={["hot", "new", "old"]} value="old" />);
    expect(geometry()).toBe("value=old items=hot,new,old count=3 index=2");

    rerender(<Parent values={["new", "old"]} value="old" />);
    expect(geometry()).toBe("value=old items=new,old count=2 index=1");

    rerender(<Parent values={["new"]} value="old" />);
    expect(geometry()).toBe("value=old items=new count=1 index=-1");
  });

  it("exposes the segment count and selected index as Root style variables", () => {
    render(
      <SegmentedControl.Root className="root" defaultValue="b">
        <SegmentedControl.Item className="item-a" value="a" />
        <SegmentedControl.Item className="item-b" value="b" />
        <SegmentedControl.Item className="item-c" value="c" />
      </SegmentedControl.Root>,
    );

    const root = elementTree.root?.querySelector<HTMLElement>(".root");
    if (!root) throw new Error("Missing root");

    expect(styleVariable(root, "--segment-count")).toBe("3");
    expect(styleVariable(root, "--segment-index")).toBe("1");

    tap("c");
    expect(styleVariable(root, "--segment-index")).toBe("2");
  });

  it("falls back to the first segment without a selection and keeps the user style", () => {
    render(
      <SegmentedControl.Root className="root" style={{ opacity: 0.5 }}>
        <SegmentedControl.Item className="item-a" value="a" />
        <SegmentedControl.Item className="item-b" value="b" />
      </SegmentedControl.Root>,
    );

    const root = elementTree.root?.querySelector<HTMLElement>(".root");
    if (!root) throw new Error("Missing root");

    expect(styleVariable(root, "--segment-count")).toBe("2");
    expect(styleVariable(root, "--segment-index")).toBe("0");
    expect(root).toHaveStyle({ opacity: "0.5" });
  });
});

it("does not rerender existing items for registry-only changes", () => {
  const rendered = rs.fn();
  let registerItem: ReturnType<typeof useSegmentedControlContext>["registerItem"] | undefined;

  function Registry() {
    registerItem = useSegmentedControlContext().registerItem;
    return null;
  }

  function Item() {
    const { itemProps } = useSegmentedControlItem({ value: "first" });
    rendered();
    return <view {...itemProps} />;
  }

  render(
    <SegmentedControl.Root defaultValue="first">
      <Registry />
      <Item />
    </SegmentedControl.Root>,
  );

  if (!registerItem) throw new Error("Expected registry consumer");
  const register = registerItem;
  rendered.mockClear();

  act(() => {
    register("second");
  });

  expect(rendered).not.toHaveBeenCalled();
});

it("keeps children mounted when the public SegmentedControlProvider receives a value", () => {
  const mount = rs.fn();

  function Child() {
    useEffect(() => {
      mount();
    }, []);

    return null;
  }

  function Example({ enabled }: { enabled: boolean }) {
    const api = useSegmentedControl({ defaultValue: "first" });

    return (
      <SegmentedControlProvider value={enabled ? api : null}>
        <Child />
      </SegmentedControlProvider>
    );
  }

  const { rerender } = render(<Example enabled={false} />);
  rerender(<Example enabled />);
  expect(mount).toHaveBeenCalledTimes(1);
});

describe("SegmentedControl render scenarios", () => {
  const threads = { enableMainThread: true, enableBackgroundThread: true };

  function values(count: number) {
    return Array.from({ length: count }, (_, index) => `segment${index}`);
  }

  function ItemState() {
    const { checked, pressed } = useSegmentedControlItemContext();
    return <text>{`checked=${checked} pressed=${pressed}`}</text>;
  }

  function CountedControl({
    count,
    disabledValue,
    ...rootProps
  }: SegmentedControl.RootProps & { count: number; disabledValue?: string }) {
    return (
      <SegmentedControl.Root {...rootProps}>
        {values(count).map((value) => (
          <SegmentedControl.Item
            key={value}
            className={`item-${value}`}
            value={value}
            disabled={value === disabledValue}
          >
            <ItemState />
          </SegmentedControl.Item>
        ))}
        <Geometry />
      </SegmentedControl.Root>
    );
  }

  async function mount(ui: ReactElement) {
    let view!: ReturnType<typeof render>;

    await expectRenderSnapshot(() => {
      view = render(ui, threads);
    }, "mount");

    return view;
  }

  it.each([3, 6])("uncontrolled with %i items", async (count) => {
    const view = await mount(<CountedControl count={count} defaultValue="segment0" />);

    await expectRenderSnapshot(
      () => view.rerender(<CountedControl count={count} defaultValue="segment0" />),
      "rerender",
    );

    await expectRenderSnapshot(() => fireEvent.touchstart(item("segment1"), {}), "press");
    await expectRenderSnapshot(() => fireEvent.touchend(item("segment1"), {}), "release");
    await expectRenderSnapshot(() => fireEvent.tap(item("segment1"), {}), "select second");
    expect(item("segment1")).toHaveAttribute("accessibility-value", "selected");
  });

  it("controlled by a parent state", async () => {
    function Parent() {
      const [value, setValue] = useState("segment0");
      return <CountedControl count={3} value={value} onValueChange={setValue} />;
    }

    await mount(<Parent />);
    await expectRenderSnapshot(() => fireEvent.tap(item("segment1"), {}), "select second");
    expect(item("segment1")).toHaveAttribute("accessibility-value", "selected");
  });

  it("controlled value prop change", async () => {
    const view = await mount(<CountedControl count={3} value="segment0" />);

    await expectRenderSnapshot(
      () => view.rerender(<CountedControl count={3} value="segment1" />),
      "select second",
    );

    expect(item("segment1")).toHaveAttribute("accessibility-value", "selected");
  });

  it("adds an item", async () => {
    const view = await mount(<CountedControl count={3} defaultValue="segment0" />);

    await expectRenderSnapshot(
      () => view.rerender(<CountedControl count={4} defaultValue="segment0" />),
      "add item",
    );

    expect(geometry()).toContain("count=4");
  });

  it("disabled item", async () => {
    await mount(<CountedControl count={3} defaultValue="segment0" disabledValue="segment1" />);
    await expectRenderSnapshot(() => fireEvent.touchstart(item("segment1"), {}), "press disabled");
    await expectRenderSnapshot(() => fireEvent.tap(item("segment1"), {}), "tap disabled");
    expect(item("segment1")).toHaveAttribute("accessibility-value", "not selected");
  });

  it("disabled root", async () => {
    const view = await mount(<CountedControl count={3} defaultValue="segment0" disabled />);
    await expectRenderSnapshot(() => fireEvent.touchstart(item("segment1"), {}), "press disabled");
    await expectRenderSnapshot(() => fireEvent.tap(item("segment1"), {}), "tap disabled");
    expect(item("segment1")).toHaveAttribute("accessibility-value", "not selected");

    await expectRenderSnapshot(
      () => view.rerender(<CountedControl count={3} defaultValue="segment0" />),
      "enable",
    );
  });
});
