import "@testing-library/jest-dom";
import { type ReactElement, runOnBackground, useState } from "@lynx-js/react";
import { fireEvent, render, waitSchedule } from "@lynx-js/react/testing-library";
import { expectRenderSnapshot } from "@seed-design/lynx-rstest-config/renders";
import { describe, expect, it, rs } from "@rstest/core";
import { Switch, useSwitchContext } from "./index.js";
import { FieldRoot, type FieldRootProps } from "@seed-design/lynx-react-field";

function root() {
  const node = elementTree.root?.querySelector<HTMLElement>(".switch");
  if (!node) throw new Error("Missing Switch root");
  return node;
}

function event(name: string) {
  fireEvent(root(), new Event(`bindEvent:${name}`));
}

function State() {
  const { checked, pressed, disabled } = useSwitchContext();

  return (
    <Switch.Control>
      <Switch.Thumb />
      <text>{`checked=${checked} pressed=${pressed} disabled=${disabled}`}</text>
    </Switch.Control>
  );
}

describe("Switch.Root", () => {
  it("toggles uncontrolled state on tap after the consumer tap handler", async () => {
    const calls: string[] = [];

    render(
      <Switch.Root
        className="switch"
        onCheckedChange={(checked) => calls.push(`change:${checked}`)}
        bindtap={() => calls.push("tap")}
      >
        <State />
      </Switch.Root>,
      { enableMainThread: true, enableBackgroundThread: true },
    );

    await waitSchedule();

    expect(root()).toHaveAttribute("accessibility-element", "true");
    expect(root()).toHaveAttribute("accessibility-role-description", "switch");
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
        <Switch.Root
          className="switch"
          checked={checked}
          onCheckedChange={(next) => {
            onCheckedChange(next);
            // The parent accepts only every second request.
            if (onCheckedChange.mock.calls.length % 2 === 0) setChecked(next);
          }}
        >
          <State />
        </Switch.Root>
      );
    }

    render(<Parent />);

    event("tap");
    expect(onCheckedChange).toHaveBeenLastCalledWith(true);
    expect(root()).toHaveTextContent("checked=false");

    await Promise.resolve();

    event("tap");
    expect(onCheckedChange).toHaveBeenLastCalledWith(true);
    expect(root()).toHaveTextContent("checked=true");
    expect(root()).toHaveAttribute("accessibility-value", "checked");
  });

  it("lets consumer accessibility props override the defaults", () => {
    render(
      <Switch.Root
        className="switch"
        disabled
        accessibility-value="켜짐"
        accessibility-traits="none"
      >
        <State />
      </Switch.Root>,
    );

    expect(root()).toHaveAttribute("accessibility-value", "켜짐");
    expect(root()).toHaveAttribute("accessibility-traits", "none");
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
        <Switch.Root
          className="switch"
          onCheckedChange={onCheckedChange}
          bindtap={tap}
          main-thread:bindtap={handleMainThreadTap}
          {...props}
        >
          <State />
        </Switch.Root>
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

    // The testing environment keeps one handler per event key, so the Main Thread tap wins here.
    view.rerender(<Example />);
    await waitSchedule();
    fireEvent.tap(root(), {});
    await waitSchedule();
    expect(mainThreadTap).toHaveBeenCalledTimes(1);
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
        <Switch.Root
          className="switch"
          main-thread:bindtouchstart={handleTouchStart}
          main-thread:bindtouchend={handleTouchEnd}
        >
          <State />
        </Switch.Root>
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

  it("forwards Root, Control and Thumb refs to native views", () => {
    const refs: Record<string, unknown> = {};

    render(
      <Switch.Root className="switch" ref={(value) => (refs.root = value)}>
        <Switch.Control className="control" ref={(value) => (refs.control = value)}>
          <Switch.Thumb className="thumb" ref={(value) => (refs.thumb = value)} />
        </Switch.Control>
      </Switch.Root>,
    );

    expect(refs.root).toBeTruthy();
    expect(refs.control).toBeTruthy();
    expect(refs.thumb).toBeTruthy();
    expect(root().querySelector(".control .thumb")).not.toBeNull();
  });

  it("renders Thumb with only the Root context and requires Root for parts", () => {
    render(
      <Switch.Root className="switch">
        <Switch.Thumb className="thumb" />
      </Switch.Root>,
    );

    expect(root().querySelector(".thumb")).not.toBeNull();

    rs.spyOn(console, "error").mockImplementation(() => {});
    expect(() => render(<Switch.Thumb />)).toThrow();
  });
});

describe("Switch render scenarios", () => {
  const threads = { enableMainThread: true, enableBackgroundThread: true };

  function Example(props: Switch.RootProps) {
    return (
      <Switch.Root className="switch" {...props}>
        <State />
      </Switch.Root>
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
    await expectRenderSnapshot(() => fireEvent.tap(root(), {}), "toggle on");
    expect(root()).toHaveTextContent("checked=true");
  });

  it("controlled by a parent state", async () => {
    function Parent() {
      const [checked, setChecked] = useState(false);
      return <Example checked={checked} onCheckedChange={setChecked} />;
    }

    await mount(<Parent />);
    await expectRenderSnapshot(() => fireEvent.tap(root(), {}), "toggle on");
    expect(root()).toHaveTextContent("checked=true");
  });

  it("controlled checked prop change", async () => {
    const view = await mount(<Example checked={false} />);
    await expectRenderSnapshot(() => view.rerender(<Example checked />), "check");
    expect(root()).toHaveTextContent("checked=true");
  });

  it("disabled", async () => {
    const view = await mount(<Example disabled />);
    await expectRenderSnapshot(() => fireEvent.touchstart(root(), {}), "press disabled");
    await expectRenderSnapshot(() => fireEvent.tap(root(), {}), "tap disabled");
    expect(root()).toHaveTextContent("checked=false");
    await expectRenderSnapshot(() => view.rerender(<Example />), "enable");
  });
});

describe("Switch Field inheritance", () => {
  function renderInField(props: Switch.RootProps, field?: FieldRootProps) {
    const control = (
      <Switch.Root className="switch" {...props}>
        <State />
      </Switch.Root>
    );

    render(field ? <FieldRoot {...field}>{control}</FieldRoot> : control, {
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

  it("ignores Field readOnly, invalid and required, which have no Switch surface", async () => {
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
