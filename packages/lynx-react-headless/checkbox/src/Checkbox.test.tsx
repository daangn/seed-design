import "@testing-library/jest-dom";
import { useState, type ReactElement } from "@lynx-js/react";
import { runOnBackground } from "@lynx-js/react";
import { fireEvent, render, waitSchedule } from "@lynx-js/react/testing-library";
import { expectRenderSnapshot } from "@seed-design/lynx-rstest-config/renders";
import { describe, expect, it, rs } from "@rstest/core";
import { Checkbox, useCheckboxContext } from "./index.js";
import { FieldRoot, type FieldRootProps } from "@seed-design/lynx-react-field";

function root() {
  const node = elementTree.root?.querySelector<HTMLElement>(".checkbox");
  if (!node) throw new Error("Missing Checkbox root");
  return node;
}

function event(name: string) {
  fireEvent(root(), new Event(`bindEvent:${name}`));
}

function State() {
  const { checked, indeterminate, pressed, disabled } = useCheckboxContext();

  return (
    <Checkbox.Control>
      <text>{`checked=${checked} indeterminate=${indeterminate} pressed=${pressed} disabled=${disabled}`}</text>
    </Checkbox.Control>
  );
}

function expectRefOn(ref: unknown, element: Element | null) {
  // Lynx refs are RefProxies rather than native nodes and attach a `react-ref-<refAttr>` attribute to the target element.
  const { refAttr } = ref as { refAttr: number[] };
  expect(element).toHaveAttribute(`react-ref-${refAttr.join("-")}`);
}

describe("Checkbox.Root", () => {
  it("toggles uncontrolled state on tap after the consumer tap handler", async () => {
    const calls: string[] = [];

    render(
      <Checkbox.Root
        className="checkbox"
        onCheckedChange={(checked) => calls.push(`change:${checked}`)}
        bindtap={() => calls.push("tap")}
      >
        <State />
      </Checkbox.Root>,
      { enableMainThread: true, enableBackgroundThread: true },
    );

    await waitSchedule();

    expect(root()).toHaveAttribute("accessibility-element", "true");
    expect(root()).toHaveAttribute("accessibility-role-description", "checkbox");
    expect(root()).toHaveAttribute("accessibility-value", "not checked");

    fireEvent.touchstart(root(), {});
    await waitSchedule();
    expect(root()).toHaveTextContent("pressed=true");
    fireEvent.touchend(root(), {});
    fireEvent.tap(root(), {});
    await waitSchedule();

    expect(calls).toEqual(["tap", "change:true"]);
    expect(root()).toHaveTextContent("checked=true");
    expect(root()).toHaveTextContent("pressed=false");
    expect(root()).toHaveAttribute("accessibility-value", "checked");
  });

  it("keeps the controlled value until the parent applies its own transform", async () => {
    const onCheckedChange = rs.fn();

    function Parent() {
      const [checked, setChecked] = useState(false);

      return (
        <Checkbox.Root
          className="checkbox"
          checked={checked}
          onCheckedChange={(next) => {
            onCheckedChange(next);
            // The parent accepts only every second request.
            if (onCheckedChange.mock.calls.length % 2 === 0) setChecked(next);
          }}
        >
          <State />
        </Checkbox.Root>
      );
    }

    render(<Parent />);

    event("tap");
    expect(onCheckedChange).toHaveBeenLastCalledWith(true);
    expect(root()).toHaveTextContent("checked=false");
    // A controlled change stays pending within the same tick; real taps are separated by a microtask flush.
    await Promise.resolve();

    event("tap");
    expect(onCheckedChange).toHaveBeenLastCalledWith(true);
    expect(root()).toHaveTextContent("checked=true");
    expect(root()).toHaveAttribute("accessibility-value", "checked");
  });

  it("reports mixed while indeterminate and leaves clearing it to the parent", () => {
    const onCheckedChange = rs.fn();

    const { rerender } = render(
      <Checkbox.Root className="checkbox" indeterminate checked onCheckedChange={onCheckedChange}>
        <State />
      </Checkbox.Root>,
    );

    expect(root()).toHaveAttribute("accessibility-value", "mixed");
    event("tap");
    expect(onCheckedChange).toHaveBeenCalledWith(false);
    expect(root()).toHaveTextContent("indeterminate=true");

    rerender(
      <Checkbox.Root
        className="checkbox"
        indeterminate
        checked={false}
        accessibility-value="일부 선택됨"
        onCheckedChange={onCheckedChange}
      >
        <State />
      </Checkbox.Root>,
    );

    expect(root()).toHaveAttribute("accessibility-value", "일부 선택됨");
  });

  it("blocks press, tap and checked changes while disabled", async () => {
    const onCheckedChange = rs.fn();
    const tap = rs.fn();
    const mainThreadTap = rs.fn();

    function Example(props: { disabled?: boolean }) {
      function handleMainThreadTap() {
        "main thread";
        runOnBackground(mainThreadTap)();
      }

      return (
        <Checkbox.Root
          className="checkbox"
          onCheckedChange={onCheckedChange}
          bindtap={tap}
          main-thread:bindtap={handleMainThreadTap}
          {...props}
        >
          <State />
        </Checkbox.Root>
      );
    }

    const view = render(<Example />, { enableMainThread: true, enableBackgroundThread: true });
    await waitSchedule();
    fireEvent.touchstart(root(), {});
    await waitSchedule();
    expect(root()).toHaveTextContent("pressed=true");

    view.rerender(<Example disabled />);
    await waitSchedule();
    expect(root()).toHaveTextContent("pressed=false");
    expect(root()).toHaveAttribute("accessibility-traits", "disabled");

    fireEvent.tap(root(), {});
    fireEvent.touchstart(root(), {});
    await waitSchedule();

    expect(root()).toHaveTextContent("pressed=false");
    expect(root()).toHaveTextContent("checked=false");
    expect(onCheckedChange).not.toHaveBeenCalled();
    expect(tap).not.toHaveBeenCalled();
    expect(mainThreadTap).not.toHaveBeenCalled();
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
        <Checkbox.Root
          className="checkbox"
          main-thread:bindtouchstart={handleTouchStart}
          main-thread:bindtouchend={handleTouchEnd}
        >
          <State />
        </Checkbox.Root>
      );
    }

    render(<Example />, { enableMainThread: true, enableBackgroundThread: true });
    await waitSchedule();

    fireEvent.touchstart(root(), {});
    await waitSchedule();
    expect(root()).toHaveTextContent("pressed=true");
    fireEvent.touchend(root(), {});
    await waitSchedule();
    expect(root()).toHaveTextContent("pressed=false");
    expect(reports.start).toHaveBeenCalledTimes(1);
    expect(reports.end).toHaveBeenCalledTimes(1);
  });

  it("calls mainThreadOnPressedChange passed to Checkbox.Root on press and release", async () => {
    const onPressedChange = rs.fn();

    function Example() {
      function handlePressedChange(pressed: boolean) {
        "main thread";
        runOnBackground(onPressedChange)(pressed);
      }

      return (
        <Checkbox.Root className="checkbox" mainThreadOnPressedChange={handlePressedChange}>
          <State />
        </Checkbox.Root>
      );
    }

    render(<Example />, { enableMainThread: true, enableBackgroundThread: true });
    await waitSchedule();

    fireEvent.touchstart(root(), {});
    await waitSchedule();
    expect(onPressedChange).toHaveBeenLastCalledWith(true);

    fireEvent.touchend(root(), {});
    await waitSchedule();
    expect(onPressedChange).toHaveBeenLastCalledWith(false);
    expect(onPressedChange).toHaveBeenCalledTimes(2);
  });

  it("forwards Root and Control refs to native views", () => {
    let rootRef: unknown;
    let controlRef: unknown;

    render(
      <Checkbox.Root
        className="checkbox"
        ref={(value) => {
          rootRef = value;
        }}
      >
        <Checkbox.Control
          className="control"
          ref={(value) => {
            controlRef = value;
          }}
        />
      </Checkbox.Root>,
    );

    expectRefOn(rootRef, root());
    expectRefOn(controlRef, root().querySelector(".control"));
  });

  it("requires Control to be rendered inside Root", () => {
    rs.spyOn(console, "error").mockImplementation(() => {});
    expect(() => render(<Checkbox.Control />)).toThrow();
  });
});

// Snapshot render and commit counts using dual-thread rendering like a device; mount is measured through hydration.
describe("Checkbox render scenarios", () => {
  const threads = { enableMainThread: true, enableBackgroundThread: true };

  function Example(props: Checkbox.RootProps) {
    return (
      <Checkbox.Root className="checkbox" {...props}>
        <State />
      </Checkbox.Root>
    );
  }

  async function mount(ui: ReactElement) {
    let view!: ReturnType<typeof render>;

    await expectRenderSnapshot(() => {
      view = render(ui, threads);
    }, "mount");

    return view;
  }

  it("uncontrolled", async () => {
    const view = await mount(<Example />);
    await expectRenderSnapshot(() => view.rerender(<Example />), "rerender");
    await expectRenderSnapshot(() => fireEvent.touchstart(root(), {}), "press");
    await expectRenderSnapshot(() => fireEvent.touchend(root(), {}), "release");
    await expectRenderSnapshot(() => fireEvent.tap(root(), {}), "check");
    expect(root()).toHaveTextContent("checked=true");
    await expectRenderSnapshot(() => fireEvent.tap(root(), {}), "uncheck");
    expect(root()).toHaveTextContent("checked=false");
  });

  it("controlled by a parent state", async () => {
    function Parent() {
      const [checked, setChecked] = useState(false);
      return <Example checked={checked} onCheckedChange={setChecked} />;
    }

    await mount(<Parent />);
    await expectRenderSnapshot(() => fireEvent.tap(root(), {}), "check");
    expect(root()).toHaveTextContent("checked=true");
  });

  it("controlled checked prop change", async () => {
    const view = await mount(<Example checked={false} />);
    await expectRenderSnapshot(() => view.rerender(<Example checked />), "check");
    expect(root()).toHaveTextContent("checked=true");
  });

  it("indeterminate", async () => {
    const onCheckedChange = rs.fn();
    const view = await mount(<Example indeterminate checked onCheckedChange={onCheckedChange} />);
    await expectRenderSnapshot(() => fireEvent.tap(root(), {}), "tap mixed");
    expect(onCheckedChange).toHaveBeenCalledWith(false);

    await expectRenderSnapshot(
      () => view.rerender(<Example checked onCheckedChange={onCheckedChange} />),
      "clear indeterminate",
    );

    expect(root()).toHaveAttribute("accessibility-value", "checked");
  });

  it("disabled", async () => {
    const view = await mount(<Example disabled />);
    await expectRenderSnapshot(() => fireEvent.touchstart(root(), {}), "press disabled");
    await expectRenderSnapshot(() => fireEvent.tap(root(), {}), "tap disabled");
    expect(root()).toHaveTextContent("checked=false");
    await expectRenderSnapshot(() => view.rerender(<Example />), "enable");
  });
});

describe("Checkbox Field inheritance", () => {
  function renderInField(props: Checkbox.RootProps, field?: FieldRootProps) {
    const checkbox = (
      <Checkbox.Root className="checkbox" {...props}>
        <State />
      </Checkbox.Root>
    );

    render(field ? <FieldRoot {...field}>{checkbox}</FieldRoot> : checkbox, {
      enableMainThread: true,
      enableBackgroundThread: true,
    });
  }

  it("inherits disabled from Field and blocks taps", async () => {
    const onCheckedChange = rs.fn();
    renderInField({ onCheckedChange }, { disabled: true });
    await waitSchedule();

    expect(root()).toHaveTextContent("disabled=true");
    expect(root()).toHaveAttribute("accessibility-traits", "disabled");

    fireEvent.tap(root(), {});
    await waitSchedule();
    expect(onCheckedChange).not.toHaveBeenCalled();
  });

  it("applies control-only disabled inside a default Field", () => {
    renderInField({ disabled: true }, {});

    expect(root()).toHaveTextContent("disabled=true");
  });

  it("stays disabled when the control passes disabled={false} inside a disabled Field", () => {
    renderInField({ disabled: false }, { disabled: true });

    expect(root()).toHaveTextContent("disabled=true");
  });

  it("ignores Field readOnly, invalid and required, which have no Checkbox surface", async () => {
    const onCheckedChange = rs.fn();
    renderInField({ onCheckedChange }, { readOnly: true, invalid: true, required: true });
    await waitSchedule();

    expect(root()).toHaveTextContent("disabled=false");
    fireEvent.tap(root(), {});
    await waitSchedule();
    expect(onCheckedChange).toHaveBeenCalledWith(true);
  });

  it("keeps its own disabled outside a Field", () => {
    renderInField({});

    expect(root()).toHaveTextContent("disabled=false");
  });
});
