import "@testing-library/jest-dom";
import { type ReactElement, runOnBackground, useState } from "@lynx-js/react";
import { fireEvent, render, waitSchedule } from "@lynx-js/react/testing-library";
import { expectRenderSnapshot } from "@seed-design/lynx-rstest-config/renders";
import { beforeEach, describe, expect, it, rs } from "@rstest/core";
import { useValueStore } from "@seed-design/lynx-react-use-controllable-state";
import { PressDelayContext, ScrollContainerContext } from "@seed-design/lynx-react-use-press-tap";
import {
  RadioGroup,
  RadioGroupProvider,
  useRadioGroupContext,
  useRadioGroupItemContext,
} from "./index.js";

function item(value: string) {
  const node = elementTree.root?.querySelector<HTMLElement>(`.item-${value}`);
  if (!node) throw new Error(`Missing item ${value}`);
  return node;
}

function tap(value: string) {
  fireEvent(item(value), new Event("bindEvent:tap"));
}

function GroupValue() {
  const { value } = useRadioGroupContext();
  return <text className="group-value">{`value=${value}`}</text>;
}

function groupValue() {
  return elementTree.root?.querySelector(".group-value")?.textContent;
}

function ItemState() {
  const { checked, disabled, pressed } = useRadioGroupItemContext();

  return (
    <RadioGroup.ItemControl>
      <text>{`checked=${checked} disabled=${disabled} pressed=${pressed}`}</text>
    </RadioGroup.ItemControl>
  );
}

describe("RadioGroup", () => {
  it("selects one uncontrolled item after the consumer tap handler and never deselects", () => {
    const calls: string[] = [];

    render(
      <RadioGroup.Root
        className="root"
        accessibility-label="과일"
        defaultValue="apple"
        onValueChange={(value) => calls.push(`change:${value}`)}
      >
        <GroupValue />
        <RadioGroup.Item
          className="item-apple"
          value="apple"
          bindtap={() => calls.push("tap:apple")}
        />
        <RadioGroup.Item
          className="item-banana"
          value="banana"
          bindtap={() => calls.push("tap:banana")}
        />
      </RadioGroup.Root>,
    );

    const root = elementTree.root?.querySelector(".root");

    expect(root).toHaveAttribute("accessibility-element", "false");
    expect(root).toHaveAttribute("accessibility-role-description", "radiogroup");
    expect(root).toHaveAttribute("accessibility-label", "과일");
    expect(item("apple")).toHaveAttribute("accessibility-element", "true");
    expect(item("apple")).toHaveAttribute("flatten", "false");
    expect(item("apple")).toHaveAttribute("accessibility-role-description", "radio");
    expect(item("apple")).toHaveAttribute("accessibility-value", "selected");
    expect(item("banana")).toHaveAttribute("accessibility-value", "not selected");

    tap("banana");

    expect(calls).toEqual(["tap:banana", "change:banana"]);
    expect(groupValue()).toBe("value=banana");
    expect(item("apple")).toHaveAttribute("accessibility-value", "not selected");
    expect(item("banana")).toHaveAttribute("accessibility-value", "selected");

    tap("banana");

    expect(calls).toEqual(["tap:banana", "change:banana", "tap:banana"]);
    expect(groupValue()).toBe("value=banana");
  });

  it("keeps the controlled value until the parent applies its own value", () => {
    const onValueChange = rs.fn();

    function Example() {
      const [value, setValue] = useState("apple");

      return (
        <RadioGroup.Root
          value={value}
          onValueChange={(next) => {
            onValueChange(next);
            if (next === "banana") setValue("cherry");
          }}
        >
          <GroupValue />
          <RadioGroup.Item className="item-apple" value="apple" />
          <RadioGroup.Item className="item-banana" value="banana" />
          <RadioGroup.Item className="item-cherry" value="cherry" />
        </RadioGroup.Root>
      );
    }

    render(<Example />);

    tap("banana");

    expect(onValueChange).toHaveBeenCalledWith("banana");
    expect(groupValue()).toBe("value=cherry");
    expect(item("banana")).toHaveAttribute("accessibility-value", "not selected");
    expect(item("cherry")).toHaveAttribute("accessibility-value", "selected");
  });

  it("blocks selection and consumer handlers for disabled items and roots", () => {
    const onValueChange = rs.fn();
    const userTap = rs.fn();

    const view = render(
      <RadioGroup.Root defaultValue="apple" onValueChange={onValueChange}>
        <GroupValue />
        <RadioGroup.Item className="item-apple" value="apple" />
        <RadioGroup.Item className="item-banana" value="banana" disabled bindtap={userTap}>
          <ItemState />
        </RadioGroup.Item>
      </RadioGroup.Root>,
    );

    expect(item("banana")).toHaveAttribute("accessibility-traits", "disabled");
    expect(item("banana")).toHaveTextContent("disabled=true");

    tap("banana");

    expect(onValueChange).not.toHaveBeenCalled();
    expect(userTap).not.toHaveBeenCalled();
    expect(groupValue()).toBe("value=apple");

    view.rerender(
      <RadioGroup.Root className="root" defaultValue="apple" disabled onValueChange={onValueChange}>
        <GroupValue />
        <RadioGroup.Item className="item-apple" value="apple" />
        <RadioGroup.Item className="item-banana" value="banana" bindtap={userTap} />
      </RadioGroup.Root>,
    );

    expect(elementTree.root?.querySelector(".root")).toHaveAttribute(
      "accessibility-traits",
      "disabled",
    );

    expect(item("banana")).toHaveAttribute("accessibility-traits", "disabled");

    tap("banana");

    expect(onValueChange).not.toHaveBeenCalled();
    expect(userTap).not.toHaveBeenCalled();
    expect(groupValue()).toBe("value=apple");
  });

  it("lets consumers override accessibility defaults", () => {
    render(
      <RadioGroup.Root
        className="root"
        defaultValue="apple"
        disabled
        accessibility-element
        accessibility-role-description="custom group"
        accessibility-traits="none"
      >
        <RadioGroup.Item
          className="item-apple"
          value="apple"
          accessibility-element={false}
          accessibility-role-description="custom radio"
          accessibility-traits="button"
          accessibility-value="custom"
        />
      </RadioGroup.Root>,
    );

    const root = elementTree.root?.querySelector(".root");

    expect(root).toHaveAttribute("accessibility-element", "true");
    expect(root).toHaveAttribute("accessibility-role-description", "custom group");
    expect(root).toHaveAttribute("accessibility-traits", "none");
    expect(item("apple")).toHaveAttribute("accessibility-element", "false");
    expect(item("apple")).toHaveAttribute("accessibility-role-description", "custom radio");
    expect(item("apple")).toHaveAttribute("accessibility-traits", "button");
    expect(item("apple")).toHaveAttribute("accessibility-value", "custom");
  });

  it("keeps pressed state when the consumer installs Main Thread touch handlers", async () => {
    const reports = { start: rs.fn(), end: rs.fn() };

    function Example() {
      function handleTouchStart() {
        "main thread";
        runOnBackground(reports.start)();
      }

      function handleTouchEnd() {
        "main thread";
        runOnBackground(reports.end)();
      }

      return (
        <RadioGroup.Root defaultValue="apple">
          <RadioGroup.Item
            className="item-apple"
            value="apple"
            main-thread:bindtouchstart={handleTouchStart}
            main-thread:bindtouchend={handleTouchEnd}
          >
            <ItemState />
          </RadioGroup.Item>
        </RadioGroup.Root>
      );
    }

    render(<Example />, { enableMainThread: true, enableBackgroundThread: true });
    await waitSchedule();

    fireEvent.touchstart(item("apple"), {});
    await waitSchedule();
    expect(item("apple")).toHaveTextContent("pressed=true");
    fireEvent.touchend(item("apple"), {});
    await waitSchedule();
    expect(item("apple")).toHaveTextContent("pressed=false");
    expect(reports.start).toHaveBeenCalledTimes(1);
    expect(reports.end).toHaveBeenCalledTimes(1);
  });

  it("selects items under a Provider value not created by useRadioGroup", () => {
    function Example() {
      const [value, setValue] = useState<string | undefined>("apple");
      const valueStore = useValueStore(value);

      return (
        <RadioGroupProvider
          value={{
            value,
            valueStore,
            setValue,
            disabled: false,
            invalid: false,
            rootProps: {
              "accessibility-element": false,
              "accessibility-role-description": "radiogroup",
            },
          }}
        >
          <GroupValue />
          <RadioGroup.Item className="item-apple" value="apple" />
          <RadioGroup.Item className="item-banana" value="banana" />
        </RadioGroupProvider>
      );
    }

    render(<Example />);

    tap("banana");

    expect(groupValue()).toBe("value=banana");
    expect(item("apple")).toHaveAttribute("accessibility-value", "not selected");
    expect(item("banana")).toHaveAttribute("accessibility-value", "selected");
  });

  it("returns null outside providers when strict is false", () => {
    function Probe() {
      const group = useRadioGroupContext({ strict: false });
      const radio = useRadioGroupItemContext({ strict: false });
      return <text className="probe">{`${group === null} ${radio === null}`}</text>;
    }

    render(<Probe />);

    expect(elementTree.root?.querySelector(".probe")).toHaveTextContent("true true");
  });
});

describe("RadioGroup render scenarios", () => {
  const threads = { enableMainThread: true, enableBackgroundThread: true };

  function values(count: number) {
    return Array.from({ length: count }, (_, index) => `option${index}`);
  }

  function CountedGroup({
    count,
    disabledValue,
    ...rootProps
  }: RadioGroup.RootProps & { count: number; disabledValue?: string }) {
    return (
      <RadioGroup.Root {...rootProps}>
        <GroupValue />
        {values(count).map((value) => (
          <RadioGroup.Item
            key={value}
            className={`item-${value}`}
            value={value}
            disabled={value === disabledValue}
          >
            <ItemState />
          </RadioGroup.Item>
        ))}
      </RadioGroup.Root>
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
    const view = await mount(<CountedGroup count={count} defaultValue="option0" />);

    await expectRenderSnapshot(
      () => view.rerender(<CountedGroup count={count} defaultValue="option0" />),
      "rerender",
    );

    await expectRenderSnapshot(() => fireEvent.touchstart(item("option1"), {}), "press");
    await expectRenderSnapshot(() => fireEvent.touchend(item("option1"), {}), "release");
    await expectRenderSnapshot(() => fireEvent.tap(item("option1"), {}), "select second");
    expect(groupValue()).toBe("value=option1");
    expect(item("option1")).toHaveAttribute("accessibility-value", "selected");
  });

  it("controlled by a parent state", async () => {
    function Parent() {
      const [value, setValue] = useState("option0");
      return <CountedGroup count={3} value={value} onValueChange={setValue} />;
    }

    await mount(<Parent />);
    await expectRenderSnapshot(() => fireEvent.tap(item("option1"), {}), "select second");
    expect(groupValue()).toBe("value=option1");
  });

  it("controlled value prop change", async () => {
    const view = await mount(<CountedGroup count={3} value="option0" />);

    await expectRenderSnapshot(
      () => view.rerender(<CountedGroup count={3} value="option1" />),
      "select second",
    );

    expect(item("option1")).toHaveAttribute("accessibility-value", "selected");
  });

  it("disabled item", async () => {
    await mount(<CountedGroup count={3} defaultValue="option0" disabledValue="option1" />);
    await expectRenderSnapshot(() => fireEvent.touchstart(item("option1"), {}), "press disabled");
    await expectRenderSnapshot(() => fireEvent.tap(item("option1"), {}), "tap disabled");
    expect(groupValue()).toBe("value=option0");
  });

  it("disabled root", async () => {
    const view = await mount(<CountedGroup count={3} defaultValue="option0" disabled />);
    await expectRenderSnapshot(() => fireEvent.touchstart(item("option1"), {}), "press disabled");
    await expectRenderSnapshot(() => fireEvent.tap(item("option1"), {}), "tap disabled");
    expect(groupValue()).toBe("value=option0");

    await expectRenderSnapshot(
      () => view.rerender(<CountedGroup count={3} defaultValue="option0" />),
      "enable",
    );
  });
});

describe("RadioGroup press inside a scroll container", () => {
  const PRESS_DELAY = 30;

  // The test environment runs Main Thread timer callbacks with Background globals active.
  beforeEach(() => {
    const originalSetTimeout = globalThis.setTimeout;

    const mainThreadSetTimeout = ((callback: () => void, ms?: number) => {
      if (!__MAIN_THREAD__) return originalSetTimeout(callback, ms);

      return originalSetTimeout(() => {
        const wasMainThread = __MAIN_THREAD__;
        if (!wasMainThread) lynxTestingEnv.switchToMainThread();

        try {
          callback();
        } finally {
          if (!wasMainThread) lynxTestingEnv.switchToBackgroundThread();
        }
      }, ms);
    }) as typeof setTimeout;

    globalThis.setTimeout = mainThreadSetTimeout;
    lynxTestingEnv.mainThread.globalThis.setTimeout = mainThreadSetTimeout;

    return () => {
      globalThis.setTimeout = originalSetTimeout;
      lynxTestingEnv.mainThread.globalThis.setTimeout = undefined as unknown as typeof setTimeout;
    };
  });

  function wait(ms: number) {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  it("keeps the move cancel when the consumer binds a main-thread touchmove", async () => {
    const onTouchMove = rs.fn();

    function Example() {
      function handleTouchMove() {
        "main thread";
        runOnBackground(onTouchMove)();
      }

      return (
        <PressDelayContext.Provider value={PRESS_DELAY}>
          <ScrollContainerContext.Provider value={true}>
            <RadioGroup.Root defaultValue="banana">
              <RadioGroup.Item
                className="item-apple"
                value="apple"
                main-thread:bindtouchmove={handleTouchMove}
              >
                <ItemState />
              </RadioGroup.Item>
            </RadioGroup.Root>
          </ScrollContainerContext.Provider>
        </PressDelayContext.Provider>
      );
    }

    render(<Example />, { enableMainThread: true, enableBackgroundThread: true });
    await waitSchedule();

    fireEvent.touchstart(item("apple"), { detail: { x: 10, y: 10 } });
    fireEvent.touchmove(item("apple"), { detail: { x: 10, y: 30 } });
    await wait(PRESS_DELAY * 2);
    await waitSchedule();

    expect(item("apple")).toHaveTextContent("pressed=false");
    expect(onTouchMove).toHaveBeenCalled();
  });
});
