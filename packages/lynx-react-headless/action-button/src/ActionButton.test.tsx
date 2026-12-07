import "@testing-library/jest-dom";
import { fireEvent, render, waitSchedule } from "@lynx-js/react/testing-library";
import { runOnBackground, type ReactElement } from "@lynx-js/react";
import { expectRenderSnapshot } from "@seed-design/lynx-rstest-config/renders";
import { describe, expect, it, rs } from "@rstest/core";
import { ActionButton, useActionButtonContext } from "./index.js";

function button() {
  const node = elementTree.root?.querySelector<HTMLElement>(".button");
  if (!node) throw new Error("Missing ActionButton root");
  return node;
}

function event(name: string) {
  fireEvent(button(), new Event(`bindEvent:${name}`));
}

function State() {
  const { pressed, loading, disabled } = useActionButtonContext();
  return <text>{`pressed=${pressed} loading=${loading} disabled=${disabled}`}</text>;
}

function expectRefOn(ref: unknown, element: Element | null) {
  // Lynx ref는 native node 대신 RefProxy이고, 붙은 요소에 `react-ref-<refAttr>` 속성을 남긴다.
  const { refAttr } = ref as { refAttr: number[] };
  expect(element).toHaveAttribute(`react-ref-${refAttr.join("-")}`);
}

describe("ActionButton.Root", () => {
  it("clears pressed on tap, touchend and touchcancel and calls the consumer tap once", () => {
    const tap = rs.fn();
    const touchStart = rs.fn();
    render(
      <ActionButton.Root className="button" bindtap={tap} bindtouchstart={touchStart}>
        <State />
      </ActionButton.Root>,
    );

    event("touchstart");
    expect(button()).toHaveTextContent("pressed=true");
    event("touchend");
    expect(button()).toHaveTextContent("pressed=false");
    event("touchstart");
    event("touchcancel");
    expect(button()).toHaveTextContent("pressed=false");
    event("touchstart");
    event("tap");
    expect(button()).toHaveTextContent("pressed=false");
    expect(tap).toHaveBeenCalledTimes(1);
    expect(touchStart).toHaveBeenCalledTimes(3);
  });

  it.each([
    ["disabled", { disabled: true }],
    ["loading", { loading: true }],
  ])("blocks tap, Main Thread tap and pressed and reports disabled while %s", async (_, state) => {
    const tap = rs.fn();
    const mainThreadTap = rs.fn();
    function Example(props: { disabled?: boolean; loading?: boolean }) {
      function handleMainThreadTap() {
        "main thread";
        runOnBackground(mainThreadTap)();
      }
      return (
        <ActionButton.Root
          className="button"
          bindtap={tap}
          main-thread:bindtap={handleMainThreadTap}
          {...props}
        >
          <State />
        </ActionButton.Root>
      );
    }
    const view = render(<Example />, { enableMainThread: true, enableBackgroundThread: true });
    await waitSchedule();
    fireEvent.touchstart(button(), {});
    await waitSchedule();
    expect(button()).toHaveTextContent("pressed=true");

    view.rerender(<Example {...state} />);
    await waitSchedule();
    expect(button()).toHaveTextContent("pressed=false");
    expect(button()).toHaveAttribute("accessibility-traits", "disabled");
    fireEvent.tap(button(), {});
    fireEvent.touchstart(button(), {});
    await waitSchedule();

    expect(button()).toHaveTextContent("pressed=false");
    expect(tap).not.toHaveBeenCalled();
    expect(mainThreadTap).not.toHaveBeenCalled();
  });

  it("keeps pressed state when the consumer installs Main Thread touch handlers", async () => {
    const reports = { start: rs.fn(), end: rs.fn(), cancel: rs.fn() };
    function Example() {
      function handleTouchStart() {
        "main thread";
        runOnBackground(reports.start)();
      }
      function handleTouchEnd() {
        "main thread";
        runOnBackground(reports.end)();
      }
      function handleTouchCancel() {
        "main thread";
        runOnBackground(reports.cancel)();
      }
      return (
        <ActionButton.Root
          className="button"
          main-thread:bindtouchstart={handleTouchStart}
          main-thread:bindtouchend={handleTouchEnd}
          main-thread:bindtouchcancel={handleTouchCancel}
        >
          <State />
        </ActionButton.Root>
      );
    }
    render(<Example />, { enableMainThread: true, enableBackgroundThread: true });
    await waitSchedule();

    fireEvent.touchstart(button(), {});
    await waitSchedule();
    expect(button()).toHaveTextContent("pressed=true");
    fireEvent.touchend(button(), {});
    await waitSchedule();
    expect(button()).toHaveTextContent("pressed=false");
    fireEvent.touchstart(button(), {});
    await waitSchedule();
    fireEvent.touchcancel(button(), {});
    await waitSchedule();
    expect(button()).toHaveTextContent("pressed=false");
    expect(reports.start).toHaveBeenCalledTimes(2);
    expect(reports.end).toHaveBeenCalledTimes(1);
    expect(reports.cancel).toHaveBeenCalledTimes(1);
  });

  it("forwards the ref to a non-flattened native view with button accessibility defaults", () => {
    let nativeRef: unknown;
    render(
      <ActionButton.Root
        className="button"
        accessibility-label="저장"
        ref={(value) => {
          nativeRef = value;
        }}
      />,
    );

    expectRefOn(nativeRef, button());
    expect(button()).toHaveAttribute("flatten", "false");
    expect(button()).toHaveAttribute("accessibility-element", "true");
    expect(button()).toHaveAttribute("accessibility-traits", "button");
    expect(button()).toHaveAttribute("accessibility-label", "저장");
  });
});

// 렌더·commit 수를 스냅숏으로 남긴다. 기기처럼 두 thread로 렌더하고 mount는 hydration까지 잰다.
describe("ActionButton render scenarios", () => {
  const threads = { enableMainThread: true, enableBackgroundThread: true };

  function Example(props: ActionButton.RootProps) {
    return (
      <ActionButton.Root className="button" {...props}>
        <State />
      </ActionButton.Root>
    );
  }

  async function mount(ui: ReactElement) {
    let view!: ReturnType<typeof render>;
    await expectRenderSnapshot(() => {
      view = render(ui, threads);
    }, "mount");
    return view;
  }

  it("press and tap", async () => {
    const tap = rs.fn();
    const view = await mount(<Example bindtap={tap} />);
    await expectRenderSnapshot(() => view.rerender(<Example bindtap={tap} />), "rerender");
    await expectRenderSnapshot(() => fireEvent.touchstart(button(), {}), "press");
    expect(button()).toHaveTextContent("pressed=true");
    await expectRenderSnapshot(() => fireEvent.touchend(button(), {}), "release");
    await expectRenderSnapshot(() => fireEvent.tap(button(), {}), "tap");
    expect(tap).toHaveBeenCalledTimes(1);
    await expectRenderSnapshot(() => fireEvent.touchstart(button(), {}), "press again");
    await expectRenderSnapshot(() => fireEvent.touchcancel(button(), {}), "cancel");
    expect(button()).toHaveTextContent("pressed=false");
  });

  it("loading prop change", async () => {
    const view = await mount(<Example />);
    await expectRenderSnapshot(() => view.rerender(<Example loading />), "start loading");
    expect(button()).toHaveTextContent("loading=true");
    await expectRenderSnapshot(() => view.rerender(<Example />), "stop loading");
    expect(button()).toHaveTextContent("loading=false");
  });

  it.each([
    ["disabled", { disabled: true }],
    ["loading", { loading: true }],
  ])("%s", async (_, state) => {
    const tap = rs.fn();
    await mount(<Example bindtap={tap} {...state} />);
    await expectRenderSnapshot(() => fireEvent.touchstart(button(), {}), "press blocked");
    await expectRenderSnapshot(() => fireEvent.tap(button(), {}), "tap blocked");
    expect(button()).toHaveTextContent("pressed=false");
    expect(tap).not.toHaveBeenCalled();
  });
});
