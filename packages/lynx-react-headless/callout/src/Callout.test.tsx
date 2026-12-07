import "@testing-library/jest-dom";
import { fireEvent, render, waitSchedule } from "@lynx-js/react/testing-library";
import { runOnBackground, useState, type ReactElement } from "@lynx-js/react";
import { expectRenderSnapshot } from "@seed-design/lynx-rstest-config/renders";
import { describe, expect, it, rs } from "@rstest/core";
import { Callout, useCalloutContext } from "./index.js";

function query(selector: string) {
  return elementTree.root?.querySelector<HTMLElement>(selector) ?? null;
}

function get(selector: string) {
  const node = query(selector);
  if (!node) throw new Error(`Missing ${selector}`);
  return node;
}

function eventKeys(node: HTMLElement) {
  return Object.keys((node as HTMLElement & { eventMap?: object }).eventMap ?? {}).sort();
}

function Pressed() {
  const { pressed } = useCalloutContext();
  return <text>{`pressed=${pressed}`}</text>;
}

function expectRefOn(ref: unknown, element: Element | null) {
  // Lynx ref는 native node 대신 RefProxy이고, 붙은 요소에 `react-ref-<refAttr>` 속성을 남긴다.
  const { refAttr } = ref as { refAttr: number[] };
  expect(element).toHaveAttribute(`react-ref-${refAttr.join("-")}`);
}

describe("Callout.Root", () => {
  it("hides after an uncontrolled dismiss and ignores later dismiss calls", () => {
    const onDismiss = rs.fn();
    let dismiss = () => {};
    function Capture() {
      dismiss = useCalloutContext().dismiss;
      return null;
    }
    render(
      <Callout.Root className="root" onDismiss={onDismiss}>
        <Capture />
        <Callout.CloseButton className="close" accessibility-label="닫기" />
      </Callout.Root>,
    );

    fireEvent.tap(get(".close"));
    expect(query(".root")).not.toBeInTheDocument();
    dismiss();
    expect(onDismiss).toHaveBeenCalledTimes(1);
  });

  it("renders nothing when defaultOpen is false", () => {
    render(<Callout.Root className="root" defaultOpen={false} />);
    expect(query(".root")).not.toBeInTheDocument();
  });

  it("notifies without hiding while controlled and follows the controlled value", () => {
    const onDismiss = rs.fn();
    function Example() {
      const [open, setOpen] = useState(true);
      return (
        <view>
          <view className="hide" bindtap={() => setOpen(false)} />
          <Callout.Root className="root" open={open} onDismiss={onDismiss}>
            <Callout.CloseButton className="close" accessibility-label="닫기" />
          </Callout.Root>
        </view>
      );
    }
    render(<Example />);

    fireEvent.tap(get(".close"));
    fireEvent.tap(get(".close"));
    expect(onDismiss).toHaveBeenCalledTimes(2);
    expect(query(".root")).toBeInTheDocument();

    fireEvent.tap(get(".hide"));
    expect(query(".root")).not.toBeInTheDocument();
  });

  it("maps an actionable Root to press state, tap and button accessibility", () => {
    const tap = rs.fn();
    render(
      <Callout.Root className="root" bindtap={tap}>
        <Pressed />
      </Callout.Root>,
    );

    expect(get(".root")).toHaveAttribute("accessibility-element", "true");
    expect(get(".root")).toHaveAttribute("accessibility-traits", "button");
    fireEvent.touchstart(get(".root"), {});
    expect(get(".root")).toHaveTextContent("pressed=true");
    fireEvent.tap(get(".root"));
    expect(get(".root")).toHaveTextContent("pressed=false");
    expect(tap).toHaveBeenCalledTimes(1);
  });

  it("leaves a Root without tap handlers non-interactive", () => {
    render(
      <Callout.Root className="root">
        <Pressed />
      </Callout.Root>,
    );

    fireEvent.touchstart(get(".root"), {});
    expect(get(".root")).toHaveTextContent("pressed=false");
    expect(get(".root")).not.toHaveAttribute("accessibility-element");
    expect(get(".root")).not.toHaveAttribute("accessibility-traits");
    expect(eventKeys(get(".root"))).toEqual([]);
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
        <Callout.Root
          className="root"
          bindtap={() => {}}
          main-thread:bindtouchstart={handleTouchStart}
          main-thread:bindtouchend={handleTouchEnd}
        >
          <Pressed />
        </Callout.Root>
      );
    }
    render(<Example />, { enableMainThread: true, enableBackgroundThread: true });
    await waitSchedule();

    fireEvent.touchstart(get(".root"), {});
    await waitSchedule();
    expect(get(".root")).toHaveTextContent("pressed=true");
    fireEvent.touchend(get(".root"), {});
    await waitSchedule();
    expect(get(".root")).toHaveTextContent("pressed=false");
    expect(reports.start).toHaveBeenCalledTimes(1);
    expect(reports.end).toHaveBeenCalledTimes(1);
  });
});

describe("Callout.CloseButton", () => {
  it("runs the consumer tap before dismiss and lets the tap bubble to an actionable Root", () => {
    const calls: string[] = [];
    render(
      <Callout.Root
        className="root"
        open
        bindtap={() => calls.push("root")}
        onDismiss={() => calls.push("dismiss")}
      >
        <Callout.CloseButton
          className="close"
          accessibility-label="닫기"
          bindtap={() => calls.push("close")}
        />
      </Callout.Root>,
    );

    expect(eventKeys(get(".close"))).toEqual(["bindEvent:tap"]);
    // Native taps bubble to Root; the testing library only bubbles when asked.
    fireEvent(get(".close"), new Event("bindEvent:tap", { bubbles: true }));
    expect(calls).toEqual(["close", "dismiss", "root"]);
  });

  it("forwards the ref with button accessibility defaults", () => {
    let nativeRef: unknown;
    render(
      <Callout.Root>
        <Callout.CloseButton
          className="close"
          accessibility-label="닫기"
          ref={(value) => {
            nativeRef = value;
          }}
        />
      </Callout.Root>,
    );

    expectRefOn(nativeRef, get(".close"));
    expect(get(".close")).toHaveAttribute("accessibility-element", "true");
    expect(get(".close")).toHaveAttribute("accessibility-traits", "button");
    expect(get(".close")).toHaveAttribute("accessibility-label", "닫기");
  });

  it("requires a CalloutRoot", () => {
    rs.spyOn(console, "error").mockImplementation(() => {});
    expect(() => render(<Callout.CloseButton accessibility-label="닫기" />)).toThrow();
  });
});

// 렌더·commit 수를 스냅숏으로 남긴다. 기기처럼 두 thread로 렌더하고 mount는 hydration까지 잰다.
describe("Callout render scenarios", () => {
  const threads = { enableMainThread: true, enableBackgroundThread: true };

  function Dismissible(props: Callout.RootProps) {
    return (
      <Callout.Root className="root" {...props}>
        <Pressed />
        <Callout.CloseButton className="close" accessibility-label="닫기" />
      </Callout.Root>
    );
  }

  async function mount(ui: ReactElement) {
    let view!: ReturnType<typeof render>;
    await expectRenderSnapshot(() => {
      view = render(ui, threads);
    }, "mount");
    return view;
  }

  it("uncontrolled dismiss", async () => {
    const onDismiss = rs.fn();
    const view = await mount(<Dismissible onDismiss={onDismiss} />);
    await expectRenderSnapshot(
      () => view.rerender(<Dismissible onDismiss={onDismiss} />),
      "rerender",
    );
    await expectRenderSnapshot(() => fireEvent.tap(get(".close"), {}), "dismiss");
    expect(query(".root")).not.toBeInTheDocument();
    expect(onDismiss).toHaveBeenCalledTimes(1);
  });

  it("actionable root", async () => {
    const tap = rs.fn();
    await mount(<Dismissible bindtap={tap} />);
    await expectRenderSnapshot(() => fireEvent.touchstart(get(".root"), {}), "press");
    expect(get(".root")).toHaveTextContent("pressed=true");
    await expectRenderSnapshot(() => fireEvent.touchend(get(".root"), {}), "release");
    await expectRenderSnapshot(() => fireEvent.tap(get(".root"), {}), "tap");
    expect(tap).toHaveBeenCalledTimes(1);
  });

  it("non-actionable root", async () => {
    await mount(<Dismissible />);
    await expectRenderSnapshot(() => fireEvent.touchstart(get(".root"), {}), "press ignored");
    expect(get(".root")).toHaveTextContent("pressed=false");
  });

  it("controlled by a parent state", async () => {
    function Parent() {
      const [open, setOpen] = useState(true);
      return <Dismissible open={open} onDismiss={() => setOpen(false)} />;
    }
    await mount(<Parent />);
    await expectRenderSnapshot(() => fireEvent.tap(get(".close"), {}), "dismiss");
    expect(query(".root")).not.toBeInTheDocument();
  });

  it("controlled open prop change", async () => {
    const onDismiss = rs.fn();
    const view = await mount(<Dismissible open onDismiss={onDismiss} />);
    await expectRenderSnapshot(() => fireEvent.tap(get(".close"), {}), "dismiss ignored by parent");
    expect(onDismiss).toHaveBeenCalledTimes(1);
    expect(query(".root")).toBeInTheDocument();
    await expectRenderSnapshot(
      () => view.rerender(<Dismissible open={false} onDismiss={onDismiss} />),
      "close",
    );
    expect(query(".root")).not.toBeInTheDocument();
  });
});
