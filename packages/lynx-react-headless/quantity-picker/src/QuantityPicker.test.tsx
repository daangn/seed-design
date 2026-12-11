import "@testing-library/jest-dom";
import { type ReactElement, runOnBackground, useState } from "@lynx-js/react";
import { fireEvent, render, waitSchedule } from "@lynx-js/react/testing-library";
import { expectRenderSnapshot } from "@seed-design/lynx-rstest-config/renders";
import { PressDelayContext, ScrollContainerContext } from "@seed-design/lynx-react-use-press-tap";
import { describe, expect, it, rs } from "@rstest/core";
import { FieldRoot, type FieldRootProps } from "@seed-design/lynx-react-field";
import {
  QuantityPicker,
  useQuantityPickerContext,
  useQuantityPickerIncrementButton,
  type UseQuantityPickerProps,
} from "./index.js";

function element(selector: string) {
  const node = elementTree.root?.querySelector<HTMLElement>(selector);
  if (!node) throw new Error(`Missing ${selector}`);
  return node;
}

const root = () => element(".root");
const decrement = () => element(".decrement");
const increment = () => element(".increment");
const valueDisplay = () => element(".value");

function Picker(props: UseQuantityPickerProps & { calls?: string[] }) {
  const { calls, ...rootProps } = props;

  return (
    <QuantityPicker.Root className="root" accessibility-label="수량" {...rootProps}>
      <QuantityPicker.DecrementButton
        className="decrement"
        accessibility-label="줄이기"
        bindtap={() => calls?.push("decrement-tap")}
      />
      <QuantityPicker.ValueDisplay className="value" />
      <QuantityPicker.IncrementButton
        className="increment"
        accessibility-label="늘리기"
        bindtap={() => calls?.push("increment-tap")}
      />
    </QuantityPicker.Root>
  );
}

describe("QuantityPicker", () => {
  it("exposes independent buttons and a named current value instead of the root", () => {
    render(<Picker min={0} max={5} defaultValue={2} />);

    expect(root()).toHaveAttribute("accessibility-element", "false");
    expect(root()).not.toHaveAttribute("accessibility-label");
    expect(root()).not.toHaveAttribute("accessibility-value");
    expect(decrement()).toHaveAttribute("accessibility-label", "줄이기");
    expect(increment()).toHaveAttribute("accessibility-label", "늘리기");

    for (const button of [decrement(), increment()]) {
      expect(button).toHaveAttribute("accessibility-element", "true");
      expect(button).toHaveAttribute("accessibility-role-description", "button");
      expect(button).toHaveAttribute("accessibility-traits", "button");
      expect(button).toHaveAttribute("flatten", "false");
    }

    expect(valueDisplay()).toHaveAttribute("accessibility-element", "true");
    expect(valueDisplay()).toHaveAttribute("accessibility-label", "수량");
    expect(valueDisplay()).toHaveAttribute("accessibility-value", "2");
    expect(valueDisplay()).toHaveAttribute("flatten", "false");
    expect(valueDisplay()).not.toHaveAttribute("accessibility-elements-hidden");
    expect(element(".value text")).toHaveAttribute("accessibility-element", "false");
    expect(element(".value text")).toHaveAttribute("accessibility-elements-hidden", "true");

    fireEvent.tap(increment());
    expect(valueDisplay()).toHaveAttribute("accessibility-value", "3");
    fireEvent.tap(decrement());
    expect(valueDisplay()).toHaveAttribute("accessibility-value", "2");
  });

  it("starts from min, moves by step and stops at the bounds", () => {
    const calls: string[] = [];

    render(
      <Picker min={1} max={4} step={2} calls={calls} onValueChange={(v) => calls.push(`${v}`)} />,
    );

    expect(valueDisplay()).toHaveAttribute("accessibility-value", "1");
    expect(decrement()).toHaveAttribute("accessibility-traits", "disabled");

    fireEvent.tap(increment());
    fireEvent.tap(increment());
    expect(valueDisplay()).toHaveAttribute("accessibility-value", "4");
    expect(increment()).toHaveAttribute("accessibility-traits", "disabled");

    fireEvent.tap(increment());
    fireEvent.tap(decrement());
    expect(valueDisplay()).toHaveAttribute("accessibility-value", "2");
    expect(calls).toEqual(["increment-tap", "3", "increment-tap", "4", "decrement-tap", "2"]);
  });

  it("shows only the value the controlled parent passes back", () => {
    const onValueChange = rs.fn();

    function Parent() {
      const [value, setValue] = useState(1);

      return (
        <Picker
          min={0}
          max={9}
          value={value}
          onValueChange={(next) => {
            onValueChange(next);
            // The parent rounds every request up to an even quantity.
            setValue(next + (next % 2));
          }}
        />
      );
    }

    render(<Parent />);

    fireEvent.tap(increment());
    expect(onValueChange).toHaveBeenLastCalledWith(2);
    expect(valueDisplay()).toHaveAttribute("accessibility-value", "2");
    fireEvent.tap(increment());
    expect(onValueChange).toHaveBeenLastCalledWith(3);
    expect(valueDisplay()).toHaveAttribute("accessibility-value", "4");
  });

  it("turns decrement into remove at min only when removable", () => {
    const calls: string[] = [];
    const onRemove = rs.fn(() => calls.push("remove"));
    const onValueChange = rs.fn();

    const view = render(
      <Picker
        min={1}
        max={5}
        removable
        removeAccessibilityLabel="상품 삭제"
        calls={calls}
        onRemove={onRemove}
        onValueChange={onValueChange}
      />,
    );

    expect(decrement()).toHaveAttribute("accessibility-label", "상품 삭제");
    expect(decrement()).toHaveAttribute("accessibility-traits", "button");
    fireEvent.tap(decrement());
    expect(calls).toEqual(["decrement-tap", "remove"]);
    expect(onRemove).toHaveBeenCalledTimes(1);
    expect(onValueChange).not.toHaveBeenCalled();
    expect(valueDisplay()).toHaveAttribute("accessibility-value", "1");

    view.rerender(<Picker min={1} max={5} onRemove={onRemove} onValueChange={onValueChange} />);
    expect(decrement()).toHaveAttribute("accessibility-label", "줄이기");
    expect(decrement()).toHaveAttribute("accessibility-traits", "disabled");
    fireEvent.tap(decrement());
    expect(onRemove).toHaveBeenCalledTimes(1);
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it.each([
    ["disabled", { disabled: true }],
    ["readOnly", { readOnly: true }],
    ["decrement loading", { loading: { decrement: true } }],
  ] as const)("blocks remove while %s", (_, blocking) => {
    const onRemove = rs.fn();
    const calls: string[] = [];

    render(
      <Picker
        min={1}
        max={5}
        removable
        removeAccessibilityLabel="상품 삭제"
        onRemove={onRemove}
        calls={calls}
        {...blocking}
      />,
    );

    fireEvent.tap(decrement());
    expect(onRemove).not.toHaveBeenCalled();
    expect(calls).toEqual([]);
    expect(decrement()).toHaveAttribute("accessibility-traits", "disabled");
  });

  it("blocks both actions for disabled and readOnly, and only the loading action otherwise", () => {
    const onValueChange = rs.fn();

    const view = render(
      <Picker min={0} max={5} defaultValue={2} disabled onValueChange={onValueChange} />,
    );

    for (const button of [decrement(), increment()]) {
      expect(button).toHaveAttribute("accessibility-traits", "disabled");
    }

    fireEvent.tap(decrement());
    fireEvent.tap(increment());

    view.rerender(
      <Picker min={0} max={5} defaultValue={2} readOnly onValueChange={onValueChange} />,
    );

    fireEvent.tap(decrement());
    fireEvent.tap(increment());
    expect(onValueChange).not.toHaveBeenCalled();

    view.rerender(
      <Picker
        min={0}
        max={5}
        defaultValue={2}
        loading={{ increment: true }}
        onValueChange={onValueChange}
      />,
    );

    expect(increment()).toHaveAttribute("accessibility-traits", "disabled");
    expect(decrement()).toHaveAttribute("accessibility-traits", "button");
    fireEvent.tap(increment());
    fireEvent.tap(decrement());
    expect(onValueChange.mock.calls).toEqual([[1]]);
  });

  it("reverses flattened children for rtl", () => {
    render(
      <QuantityPicker.Root className="root" min={0} max={5} dir="rtl">
        {/* oxlint-disable-next-line react/jsx-no-useless-fragment -- Root must flatten Fragment children */}
        <>
          <QuantityPicker.DecrementButton className="decrement" />
          <QuantityPicker.ValueDisplay className="value" />
        </>
        {null}
        <QuantityPicker.IncrementButton className="increment" />
      </QuantityPicker.Root>,
    );

    expect(Array.from(root().children).map((child) => child.className)).toEqual([
      "increment",
      "value",
      "decrement",
    ]);
  });

  it("uses formatted value text for display and accessibility", () => {
    const view = render(
      <Picker min={0} max={5} defaultValue={2} getValueText={(text) => `${text}개`} />,
    );

    expect(valueDisplay()).toHaveTextContent("2개");
    expect(valueDisplay()).toHaveAttribute("accessibility-value", "2개");

    fireEvent.tap(increment());
    expect(valueDisplay()).toHaveAttribute("accessibility-value", "3개");
    view.rerender(<Picker min={0} max={5} defaultValue={2} getValueText={() => <text>3</text>} />);
    expect(valueDisplay()).toHaveAttribute("accessibility-value", "3");
  });

  it("lets consumer accessibility props override the defaults", () => {
    render(
      <QuantityPicker.Root
        className="root"
        min={0}
        max={5}
        disabled
        accessibility-element={true}
        accessibility-label="수량"
        accessibility-role-description="custom picker"
        flatten={true}
        accessibility-value="두 개"
        accessibility-traits="none"
      >
        <QuantityPicker.DecrementButton
          className="decrement"
          accessibility-element={false}
          accessibility-label="custom decrease"
          accessibility-role-description="custom action"
          accessibility-traits="header"
          flatten={true}
        />
        <QuantityPicker.IncrementButton
          className="increment"
          accessibility-element={false}
          accessibility-label="custom increase"
          accessibility-role-description="custom action"
          accessibility-traits="header"
          flatten={true}
        />
        <QuantityPicker.ValueDisplay
          className="value"
          accessibility-element={false}
          accessibility-label="custom value"
          accessibility-value="세 개"
          accessibility-elements-hidden={true}
          flatten={true}
        >
          <text>custom</text>
        </QuantityPicker.ValueDisplay>
      </QuantityPicker.Root>,
    );

    expect(root()).toHaveAttribute("accessibility-element", "true");
    expect(root()).toHaveAttribute("accessibility-role-description", "custom picker");
    expect(root()).toHaveAttribute("flatten", "true");
    expect(root()).toHaveAttribute("accessibility-value", "두 개");
    expect(root()).toHaveAttribute("accessibility-traits", "none");
    expect(decrement()).toHaveAttribute("accessibility-label", "custom decrease");
    expect(increment()).toHaveAttribute("accessibility-label", "custom increase");

    for (const button of [decrement(), increment()]) {
      expect(button).toHaveAttribute("accessibility-element", "false");
      expect(button).toHaveAttribute("accessibility-role-description", "custom action");
      expect(button).toHaveAttribute("accessibility-traits", "header");
      expect(button).toHaveAttribute("flatten", "true");
    }

    expect(valueDisplay()).toHaveAttribute("accessibility-element", "false");
    expect(valueDisplay()).toHaveAttribute("accessibility-label", "custom value");
    expect(valueDisplay()).toHaveAttribute("accessibility-value", "세 개");
    expect(valueDisplay()).toHaveAttribute("accessibility-elements-hidden", "true");
    expect(valueDisplay()).toHaveAttribute("flatten", "true");
    expect(valueDisplay()).toHaveTextContent("custom");
  });

  it("gates Main Thread taps by the action state", async () => {
    const mainThreadTap = rs.fn();

    function Example(props: { loading?: boolean }) {
      function handleMainThreadTap() {
        "main thread";
        runOnBackground(mainThreadTap)();
      }

      return (
        <QuantityPicker.Root className="root" min={0} max={5} loading={props.loading}>
          <QuantityPicker.IncrementButton
            className="increment"
            main-thread:bindtap={handleMainThreadTap}
          />
        </QuantityPicker.Root>
      );
    }

    const view = render(<Example loading />, {
      enableMainThread: true,
      enableBackgroundThread: true,
    });

    await waitSchedule();
    fireEvent.tap(increment(), {});
    await waitSchedule();
    expect(mainThreadTap).not.toHaveBeenCalled();

    view.rerender(<Example />);
    await waitSchedule();
    fireEvent.tap(increment(), {});
    await waitSchedule();
    expect(mainThreadTap).toHaveBeenCalledTimes(1);
  });

  it("lets a hook-only button keep pressed state with consumer Main Thread touch handlers", async () => {
    const reports = { start: rs.fn(), end: rs.fn() };

    function Button() {
      function handleTouchStart() {
        "main thread";
        runOnBackground(reports.start)();
      }

      function handleTouchEnd() {
        "main thread";
        runOnBackground(reports.end)();
      }

      const { value } = useQuantityPickerContext();

      const { pressed, buttonProps } = useQuantityPickerIncrementButton({
        "main-thread:bindtouchstart": handleTouchStart,
        "main-thread:bindtouchend": handleTouchEnd,
      });

      return (
        <view className="increment" {...buttonProps}>
          <text>{`value=${value} pressed=${pressed}`}</text>
        </view>
      );
    }

    render(
      <QuantityPicker.Root min={0} max={5}>
        <Button />
      </QuantityPicker.Root>,
      { enableMainThread: true, enableBackgroundThread: true },
    );

    await waitSchedule();

    fireEvent.touchstart(increment(), {});
    await waitSchedule();
    expect(increment()).toHaveTextContent("pressed=true");
    fireEvent.touchend(increment(), {});
    await waitSchedule();
    expect(increment()).toHaveTextContent("pressed=false");
    expect(reports.start).toHaveBeenCalledTimes(1);
    expect(reports.end).toHaveBeenCalledTimes(1);
  });

  it("keeps the move cancel when a hook-only button binds a Main Thread touchmove", async () => {
    const onTouchMove = rs.fn();
    const touchAt = (x: number, y: number) => ({ detail: { x, y } });

    function Button() {
      function handleTouchMove() {
        "main thread";
        runOnBackground(onTouchMove)();
      }

      const { pressed, buttonProps } = useQuantityPickerIncrementButton({
        "main-thread:bindtouchmove": handleTouchMove,
      });

      return (
        <view className="increment" {...buttonProps}>
          <text>{`pressed=${pressed}`}</text>
        </view>
      );
    }

    render(
      <PressDelayContext.Provider value={30}>
        <ScrollContainerContext.Provider value={true}>
          <QuantityPicker.Root min={0} max={5}>
            <Button />
          </QuantityPicker.Root>
        </ScrollContainerContext.Provider>
      </PressDelayContext.Provider>,
      { enableMainThread: true, enableBackgroundThread: true },
    );

    await waitSchedule();
    fireEvent.touchstart(increment(), touchAt(10, 10));
    fireEvent.touchmove(increment(), touchAt(10, 30));
    await new Promise((resolve) => setTimeout(resolve, 60));
    await waitSchedule();

    expect(onTouchMove).toHaveBeenCalledTimes(1);
    expect(increment()).toHaveTextContent("pressed=false");
    fireEvent.touchend(increment(), touchAt(10, 30));
  });

  it("forwards Root and part refs to native views", () => {
    const refs: Record<string, unknown> = {};

    render(
      <QuantityPicker.Root
        min={0}
        max={5}
        ref={(value) => {
          refs.root = value;
        }}
      >
        <QuantityPicker.DecrementButton
          ref={(value) => {
            refs.decrement = value;
          }}
        />
        <QuantityPicker.ValueDisplay
          ref={(value) => {
            refs.value = value;
          }}
        />
        <QuantityPicker.IncrementButton
          ref={(value) => {
            refs.increment = value;
          }}
        />
      </QuantityPicker.Root>,
    );

    expect(Object.keys(refs).filter((key) => refs[key])).toEqual([
      "root",
      "decrement",
      "value",
      "increment",
    ]);
  });

  it("rejects ranges and values that are not safe integers within bounds", () => {
    rs.spyOn(console, "error").mockImplementation(() => {});
    expect(() => render(<Picker min={3} max={1} />)).toThrow();
    expect(() => render(<Picker min={0} max={5} step={0.5} />)).toThrow();
    expect(() => render(<Picker min={0} max={5} defaultValue={6} />)).toThrow();
    expect(() => render(<Picker min={0} max={5} value={-1} />)).toThrow();
  });
});

describe("QuantityPicker render scenarios", () => {
  const threads = { enableMainThread: true, enableBackgroundThread: true };

  async function mount(ui: ReactElement) {
    let view!: ReturnType<typeof render>;

    await expectRenderSnapshot(() => {
      view = render(ui, threads);
    }, "mount");

    return view;
  }

  it("uncontrolled", async () => {
    const view = await mount(<Picker min={0} max={3} defaultValue={1} />);

    await expectRenderSnapshot(
      () => view.rerender(<Picker min={0} max={3} defaultValue={1} />),
      "rerender",
    );

    await expectRenderSnapshot(() => fireEvent.touchstart(increment(), {}), "press increment");
    await expectRenderSnapshot(() => fireEvent.touchend(increment(), {}), "release increment");
    await expectRenderSnapshot(() => fireEvent.tap(increment(), {}), "increment");
    expect(valueDisplay()).toHaveAttribute("accessibility-value", "2");
    await expectRenderSnapshot(() => fireEvent.tap(decrement(), {}), "decrement");
    expect(valueDisplay()).toHaveAttribute("accessibility-value", "1");
  });

  it("reaches max", async () => {
    await mount(<Picker min={0} max={3} defaultValue={2} />);
    await expectRenderSnapshot(() => fireEvent.tap(increment(), {}), "increment to max");
    expect(increment()).toHaveAttribute("accessibility-traits", "disabled");
    await expectRenderSnapshot(() => fireEvent.tap(increment(), {}), "tap increment at max");
    expect(valueDisplay()).toHaveAttribute("accessibility-value", "3");
  });

  it("controlled by a parent state", async () => {
    function Parent() {
      const [value, setValue] = useState(1);
      return <Picker min={0} max={3} value={value} onValueChange={setValue} />;
    }

    await mount(<Parent />);
    await expectRenderSnapshot(() => fireEvent.tap(increment(), {}), "increment");
    expect(valueDisplay()).toHaveAttribute("accessibility-value", "2");
  });

  it("controlled value prop change", async () => {
    const view = await mount(<Picker min={0} max={3} value={1} />);
    await expectRenderSnapshot(() => view.rerender(<Picker min={0} max={3} value={2} />), "change");
    expect(valueDisplay()).toHaveAttribute("accessibility-value", "2");
  });

  it("removable at min", async () => {
    const onRemove = rs.fn();
    await mount(<Picker min={1} max={3} removable onRemove={onRemove} />);
    await expectRenderSnapshot(() => fireEvent.tap(decrement(), {}), "remove");
    expect(onRemove).toHaveBeenCalledTimes(1);
  });

  it.each([
    ["disabled", { disabled: true }],
    ["readOnly", { readOnly: true }],
  ] as const)("%s", async (_, blocking) => {
    const view = await mount(<Picker min={0} max={3} defaultValue={1} {...blocking} />);
    await expectRenderSnapshot(() => fireEvent.touchstart(increment(), {}), "press increment");
    await expectRenderSnapshot(() => fireEvent.tap(increment(), {}), "tap increment");
    await expectRenderSnapshot(() => fireEvent.tap(decrement(), {}), "tap decrement");
    expect(valueDisplay()).toHaveAttribute("accessibility-value", "1");

    await expectRenderSnapshot(
      () => view.rerender(<Picker min={0} max={3} defaultValue={1} />),
      "enable",
    );
  });

  it("increment loading", async () => {
    const view = await mount(
      <Picker min={0} max={3} defaultValue={1} loading={{ increment: true }} />,
    );

    await expectRenderSnapshot(() => fireEvent.tap(increment(), {}), "tap loading increment");
    expect(valueDisplay()).toHaveAttribute("accessibility-value", "1");

    await expectRenderSnapshot(
      () => view.rerender(<Picker min={0} max={3} defaultValue={1} />),
      "finish loading",
    );

    expect(increment()).toHaveAttribute("accessibility-traits", "button");
  });
});

describe("QuantityPicker Field inheritance", () => {
  function State() {
    const { disabled, readOnly, invalid } = useQuantityPickerContext();

    return (
      <text className="state">{`disabled=${disabled} readOnly=${readOnly} invalid=${invalid}`}</text>
    );
  }

  function renderInField(
    props: Partial<
      Pick<UseQuantityPickerProps, "disabled" | "readOnly" | "invalid" | "onValueChange">
    >,
    field?: FieldRootProps,
  ) {
    const picker = (
      <QuantityPicker.Root className="root" min={0} max={5} defaultValue={2} {...props}>
        <QuantityPicker.DecrementButton className="decrement" />
        <QuantityPicker.ValueDisplay className="value" />
        <QuantityPicker.IncrementButton className="increment" />
        <State />
      </QuantityPicker.Root>
    );

    render(field ? <FieldRoot {...field}>{picker}</FieldRoot> : picker);
  }

  it("inherits disabled, readOnly and invalid from Field", () => {
    renderInField({}, { disabled: true, readOnly: true, invalid: true });

    expect(element(".state")).toHaveTextContent("disabled=true readOnly=true invalid=true");
    expect(increment()).toHaveAttribute("accessibility-traits", "disabled");
  });

  it("applies control-only states inside a default Field", () => {
    renderInField({ disabled: true, readOnly: true, invalid: true }, {});

    expect(element(".state")).toHaveTextContent("disabled=true readOnly=true invalid=true");
  });

  it("combines disabled and readOnly with OR and lets explicit invalid win", () => {
    renderInField(
      { disabled: false, readOnly: false, invalid: false },
      { disabled: true, readOnly: true, invalid: true },
    );

    expect(element(".state")).toHaveTextContent("disabled=true readOnly=true invalid=false");
  });

  it("keeps its own states outside a Field", () => {
    renderInField({});

    expect(element(".state")).toHaveTextContent("disabled=false readOnly=false invalid=false");
  });

  it("does not change the value when Field is readOnly", () => {
    const onValueChange = rs.fn();
    renderInField({ onValueChange }, { readOnly: true });

    fireEvent.tap(increment());
    fireEvent.tap(decrement());

    expect(onValueChange).not.toHaveBeenCalled();
    expect(valueDisplay()).toHaveAttribute("accessibility-value", "2");
  });
});
