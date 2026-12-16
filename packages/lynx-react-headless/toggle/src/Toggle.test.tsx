import "@testing-library/jest-dom";
import { fireEvent, render, waitSchedule } from "@lynx-js/react/testing-library";
import { type ReactElement, runOnBackground, useState } from "@lynx-js/react";
import { expectRenderSnapshot } from "@seed-design/lynx-rstest-config/renders";
import { describe, expect, it, rs } from "@rstest/core";
import { Toggle, useToggleContext } from "./index";

function Label() {
  const { pressed, active } = useToggleContext();
  return <text>{`${pressed}/${active}`}</text>;
}

function root() {
  const node =
    elementTree.root?.querySelector(".toggle") ??
    (elementTree.root?.matches(".toggle") ? elementTree.root : null);

  if (!node) throw new Error("Missing root");
  return node;
}

function event(name: string) {
  fireEvent(root(), new Event(`bindEvent:${name}`));
}

describe("Toggle.Root", () => {
  it("shares state with children, composes handlers and updates accessibility", async () => {
    const onChange = rs.fn();
    const tap = rs.fn();

    render(
      <Toggle.Root className="toggle" onPressedChange={onChange} bindtap={tap}>
        <Label />
      </Toggle.Root>,
      { enableMainThread: true, enableBackgroundThread: true },
    );

    await waitSchedule();

    fireEvent.touchstart(root(), {});
    await waitSchedule();
    expect(root()).toHaveTextContent("false/true");
    fireEvent.touchcancel(root(), {});
    await waitSchedule();
    expect(root()).toHaveTextContent("false/false");
    fireEvent.tap(root(), {});
    await waitSchedule();
    expect(root()).toHaveTextContent("true/false");
    expect(root()).toHaveAttribute("accessibility-value", "pressed");
    expect(onChange).toHaveBeenCalledWith(true);
    expect(tap).toHaveBeenCalledTimes(1);
  });

  it("keeps controlled state and blocks disabled handlers", () => {
    const onChange = rs.fn();
    const tap = rs.fn();

    const { rerender } = render(
      <Toggle.Root className="toggle" pressed={false} onPressedChange={onChange} bindtap={tap}>
        <Label />
      </Toggle.Root>,
    );

    event("tap");
    expect(onChange).toHaveBeenCalledWith(true);
    expect(root()).toHaveTextContent("false/false");

    rerender(
      <Toggle.Root className="toggle" pressed disabled onPressedChange={onChange} bindtap={tap}>
        <Label />
      </Toggle.Root>,
    );

    event("tap");
    event("touchstart");
    expect(tap).toHaveBeenCalledTimes(1);
    expect(root()).toHaveTextContent("true/false");
    expect(root()).toHaveAttribute("accessibility-traits", "disabled");
  });

  it("keeps the active state when the consumer installs Main Thread touch handlers", async () => {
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
        <Toggle.Root
          className="toggle"
          main-thread:bindtouchstart={handleTouchStart}
          main-thread:bindtouchend={handleTouchEnd}
        >
          <Label />
        </Toggle.Root>
      );
    }

    render(<Example />, { enableMainThread: true, enableBackgroundThread: true });
    await waitSchedule();

    fireEvent.touchstart(root(), {});
    await waitSchedule();
    expect(root()).toHaveTextContent("false/true");
    fireEvent.touchend(root(), {});
    await waitSchedule();
    expect(root()).toHaveTextContent("false/false");
    expect(reports.start).toHaveBeenCalledTimes(1);
    expect(reports.end).toHaveBeenCalledTimes(1);
  });
});

describe("Toggle render scenarios", () => {
  const threads = { enableMainThread: true, enableBackgroundThread: true };

  function Example(props: Toggle.RootProps) {
    return (
      <Toggle.Root className="toggle" {...props}>
        <Label />
      </Toggle.Root>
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
    expect(root()).toHaveTextContent("true/false");
  });

  it("controlled by a parent state", async () => {
    function Parent() {
      const [pressed, setPressed] = useState(false);
      return <Example pressed={pressed} onPressedChange={setPressed} />;
    }

    await mount(<Parent />);
    await expectRenderSnapshot(() => fireEvent.tap(root(), {}), "toggle on");
    expect(root()).toHaveTextContent("true/false");
  });

  it("controlled pressed prop change", async () => {
    const view = await mount(<Example pressed={false} />);
    await expectRenderSnapshot(() => view.rerender(<Example pressed />), "press on");
    expect(root()).toHaveTextContent("true/false");
  });

  it("disabled", async () => {
    const view = await mount(<Example disabled />);
    await expectRenderSnapshot(() => fireEvent.touchstart(root(), {}), "press disabled");
    await expectRenderSnapshot(() => fireEvent.tap(root(), {}), "tap disabled");
    expect(root()).toHaveTextContent("false/false");
    await expectRenderSnapshot(() => view.rerender(<Example />), "enable");
  });
});
