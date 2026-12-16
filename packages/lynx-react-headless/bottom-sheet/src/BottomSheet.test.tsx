import "@testing-library/jest-dom";
import * as actualReactLynx from "@lynx-js/react" with { rstest: "importActual" };
import * as React from "@lynx-js/react";
import { act, fireEvent, render, waitFor } from "@lynx-js/react/testing-library";
import { expectRenderSnapshot } from "@seed-design/lynx-rstest-config/renders";
import type { SheetRootRef } from "./engine";
import { beforeEach, describe, expect, it, rs } from "@rstest/core";

const sheetMocks = rs.hoisted(() => {
  // Like the lynx-ui-sheet SheetRoot, calls `onShowChange` only when the open value changes and updates its state when uncontrolled.
  const engine = {
    change: (_open: boolean) => {},
    // Tests drive the engine's presence results (calling `onOpen`, unmounting the layer after close) directly.
    entered: () => {},
    setMounted: (_mounted: boolean) => {},
  };

  const calls: string[] = [];

  return {
    contentProps: [] as Array<Record<string, unknown>>,
    viewProps: [] as Array<Record<string, unknown>>,
    viewInstanceCount: 0,
    calls,
    engine,
    rootRef: {
      open: rs.fn((_options?: unknown) => {
        calls.push("open");
        engine.change(true);
      }),
      close: rs.fn((_options?: unknown) => {
        calls.push("close");
        engine.change(false);
      }),
      snapTo: rs.fn(),
      expand: rs.fn(),
      collapse: rs.fn(),
    },
  };
});

rs.mock("./engine", () => {
  const { createContext, forwardRef, useContext, useImperativeHandle, useRef, useState } =
    actualReactLynx;

  // Like the engine, keep the same layer size object before measuring.
  const layerSize = {};
  const MockSheetContext = createContext({ layerSize, mounted: false });

  const SheetRoot = forwardRef<
    unknown,
    {
      children?: React.ReactNode;
      show?: boolean;
      defaultShow?: boolean;
      onShowChange?: (open: boolean) => void;
      onOpen?: () => void;
    }
  >((props, ref) => {
    const { show, defaultShow = false, onShowChange, onOpen } = props;
    const [uncontrolledShow, setUncontrolledShow] = useState(defaultShow);
    const [mounted, setMounted] = useState(show ?? defaultShow);
    sheetMocks.engine.entered = () => onOpen?.();
    sheetMocks.engine.setMounted = setMounted;
    const actualShow = useRef(false);
    actualShow.current = show ?? uncontrolledShow;

    sheetMocks.engine.change = (next) => {
      if (next === actualShow.current) return;
      onShowChange?.(next);

      if (show === undefined) {
        actualShow.current = next;
        setUncontrolledShow(next);
      }
    };

    useImperativeHandle(ref, () => sheetMocks.rootRef);

    return (
      <MockSheetContext.Provider value={{ layerSize, mounted }}>
        {props.children}
      </MockSheetContext.Provider>
    );
  });

  const SheetContent = (props: Record<string, unknown>) => {
    sheetMocks.contentProps.push(props);
    return null;
  };

  const SheetBackdrop = (props: {
    children?: React.ReactNode;
    clickToClose?: boolean;
    onClick?: () => void;
  }) => {
    const handleTap = () => {
      if (props.clickToClose ?? true) sheetMocks.engine.change(false);
      props.onClick?.();
    };

    return <view bindtap={handleTap}>{props.children}</view>;
  };

  const passthrough = (props: { children?: React.ReactNode }) => <>{props.children}</>;

  return {
    SheetRoot,
    SheetContent,
    SheetView: (props: { children?: React.ReactNode }) => {
      // The same instance keeps its id. A remount from a new key gets a new id.
      const [instance] = useState(() => ++sheetMocks.viewInstanceCount);
      sheetMocks.viewProps.push({ ...props, instance });
      return <>{props.children}</>;
    },
    SheetBackdrop,
    SheetHandle: passthrough,
    useSheetContext: () => useContext(MockSheetContext),
  };
});

import { BottomSheet, useBottomSheetTrigger } from "./index.js";

function tap(label: HTMLElement) {
  const target = label.parentElement;
  if (!target) throw new Error("Expected a tappable parent element.");
  fireEvent.tap(target);
}

function requestClose() {
  const nativeProps = sheetMocks.viewProps.at(-1)?.nativeProps as
    | { bindrequestclose?: (event: unknown) => void }
    | undefined;

  if (!nativeProps?.bindrequestclose) throw new Error("Expected a close request handler.");
  nativeProps.bindrequestclose({});
}

function recordOpenChange() {
  return rs.fn((open: boolean, details: { reason: string }) => {
    sheetMocks.calls.push(`onOpenChange:${open}:${details.reason}`);
  });
}

describe("BottomSheet", () => {
  beforeEach(() => {
    sheetMocks.contentProps = [];
    sheetMocks.viewProps = [];
    sheetMocks.calls.length = 0;
    for (const method of Object.values(sheetMocks.rootRef)) method.mockClear();
  });

  it("calls the consumer tap before opening from Trigger with the trigger reason", () => {
    const onOpenChange = recordOpenChange();

    const { getByText } = render(
      <BottomSheet.Root onOpenChange={onOpenChange}>
        <BottomSheet.Trigger bindtap={() => sheetMocks.calls.push("bindtap")}>
          <text>Open sheet</text>
        </BottomSheet.Trigger>
      </BottomSheet.Root>,
    );

    tap(getByText("Open sheet") as HTMLElement);

    expect(sheetMocks.calls).toEqual(["bindtap", "open", "onOpenChange:true:trigger"]);
  });

  it("opens without animation from Trigger when Root skips animation", () => {
    const { getByText } = render(
      <BottomSheet.Root skipAnimation>
        <BottomSheet.Trigger>
          <text>Open sheet</text>
        </BottomSheet.Trigger>
      </BottomSheet.Root>,
    );

    tap(getByText("Open sheet") as HTMLElement);

    expect(sheetMocks.rootRef.open).toHaveBeenCalledWith({ animate: false });
  });

  it("keeps Trigger props across renders while tapping with the latest Root and handler", () => {
    const rendered: unknown[] = [];

    function Probe(props: { bindtap: () => void }) {
      const { triggerProps } = useBottomSheetTrigger(props);
      rendered.push(triggerProps);

      return (
        <view {...triggerProps}>
          <text>Open sheet</text>
        </view>
      );
    }

    const firstTap = rs.fn();
    const latestTap = rs.fn();

    const { getByText, rerender } = render(
      <BottomSheet.Root>
        <Probe bindtap={firstTap} />
      </BottomSheet.Root>,
    );

    const firstProps = rendered.at(-1);

    rerender(
      <BottomSheet.Root skipAnimation>
        <Probe bindtap={latestTap} />
      </BottomSheet.Root>,
    );

    tap(getByText("Open sheet") as HTMLElement);

    expect(rendered.at(-1)).toBe(firstProps);
    expect(sheetMocks.rootRef.open).toHaveBeenCalledWith({ animate: false });
    expect(latestTap).toHaveBeenCalledTimes(1);
    expect(firstTap).not.toHaveBeenCalled();
  });

  it("calls consumer handlers before closing from CloseButton and Backdrop with their reasons", () => {
    const onOpenChange = recordOpenChange();

    const { getByText } = render(
      <BottomSheet.Root defaultOpen onOpenChange={onOpenChange}>
        <BottomSheet.Trigger>
          <text>Open sheet</text>
        </BottomSheet.Trigger>
        <BottomSheet.Backdrop onClick={() => sheetMocks.calls.push("onClick")}>
          <text>Backdrop</text>
        </BottomSheet.Backdrop>
        <BottomSheet.CloseButton bindtap={() => sheetMocks.calls.push("bindtap")}>
          <text>Close</text>
        </BottomSheet.CloseButton>
      </BottomSheet.Root>,
    );

    tap(getByText("Close") as HTMLElement);
    tap(getByText("Open sheet") as HTMLElement);
    tap(getByText("Backdrop") as HTMLElement);

    expect(sheetMocks.calls).toEqual([
      "bindtap",
      "close",
      "onOpenChange:false:closeButton",
      "open",
      "onOpenChange:true:trigger",
      "onClick",
      "close",
      "onOpenChange:false:interactOutside",
    ]);
  });

  it("keeps the sheet open on a Backdrop tap without clickToClose", () => {
    const onOpenChange = recordOpenChange();
    const onClick = rs.fn();

    const { getByText } = render(
      <BottomSheet.Root defaultOpen onOpenChange={onOpenChange}>
        <BottomSheet.Backdrop clickToClose={false} onClick={onClick}>
          <text>Backdrop</text>
        </BottomSheet.Backdrop>
      </BottomSheet.Root>,
    );

    tap(getByText("Backdrop") as HTMLElement);

    expect(sheetMocks.rootRef.close).not.toHaveBeenCalled();
    expect(onOpenChange).not.toHaveBeenCalled();
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it("reports engine-driven changes as drag even after a Trigger tap that changed nothing", () => {
    const onOpenChange = recordOpenChange();

    const { getByText } = render(
      <BottomSheet.Root defaultOpen onOpenChange={onOpenChange}>
        <BottomSheet.Trigger>
          <text>Open sheet</text>
        </BottomSheet.Trigger>
      </BottomSheet.Root>,
    );

    tap(getByText("Open sheet") as HTMLElement);
    sheetMocks.engine.change(false);

    expect(onOpenChange.mock.calls).toEqual([[false, { reason: "drag" }]]);
  });

  it("does not report changes made through the Root ref, including the engine's follow-up", () => {
    const onOpenChange = recordOpenChange();
    const ref = React.createRef<SheetRootRef>();
    const { rerender } = render(<BottomSheet.Root ref={ref} open onOpenChange={onOpenChange} />);

    ref.current?.close();
    // The engine reports the same value once more when the close animation starts.
    sheetMocks.engine.change(false);
    expect(sheetMocks.rootRef.close).toHaveBeenCalledTimes(1);
    expect(onOpenChange).not.toHaveBeenCalled();

    rerender(<BottomSheet.Root ref={ref} onOpenChange={onOpenChange} />);
    ref.current?.open();
    expect(onOpenChange).not.toHaveBeenCalled();

    sheetMocks.engine.change(false);
    expect(onOpenChange.mock.calls).toEqual([[false, { reason: "drag" }]]);
  });

  it("reports user changes without driving the engine when open is controlled", () => {
    const onOpenChange = recordOpenChange();

    const sheet = (open: boolean) => (
      <BottomSheet.Root open={open} onOpenChange={onOpenChange}>
        <BottomSheet.Trigger>
          <text>Open sheet</text>
        </BottomSheet.Trigger>
        <BottomSheet.CloseButton>
          <text>Close</text>
        </BottomSheet.CloseButton>
      </BottomSheet.Root>
    );

    const { getByText, rerender } = render(sheet(false));

    tap(getByText("Close") as HTMLElement);
    tap(getByText("Open sheet") as HTMLElement);
    rerender(sheet(true));
    tap(getByText("Close") as HTMLElement);

    expect(sheetMocks.calls).toEqual([
      "onOpenChange:true:trigger",
      "onOpenChange:false:closeButton",
    ]);
  });

  it("reports the end of the open animation with the engine's onOpen", () => {
    const onAnimationEnd = rs.fn();
    const onOpen = rs.fn();
    render(<BottomSheet.Root defaultOpen onAnimationEnd={onAnimationEnd} onOpen={onOpen} />);

    act(() => sheetMocks.engine.entered());

    expect(onOpen).toHaveBeenCalledTimes(1);
    expect(onAnimationEnd.mock.calls).toEqual([[true]]);
  });

  it("reports the end of the close animation only after the layer unmount reaches the main thread", async () => {
    const onAnimationEnd = rs.fn();
    render(<BottomSheet.Root defaultOpen onAnimationEnd={onAnimationEnd} />);

    act(() => sheetMocks.engine.setMounted(false));

    expect(onAnimationEnd).not.toHaveBeenCalled();
    await waitFor(() => expect(onAnimationEnd.mock.calls).toEqual([[false]]));
  });

  it("does not report a close that the sheet reopened from before the layer removal settled", async () => {
    const onAnimationEnd = rs.fn();
    render(<BottomSheet.Root defaultOpen onAnimationEnd={onAnimationEnd} />);

    act(() => sheetMocks.engine.setMounted(false));
    act(() => sheetMocks.engine.setMounted(true));
    await new Promise((resolve) => setTimeout(resolve, 0));

    expect(onAnimationEnd).not.toHaveBeenCalled();
  });

  it("reports only the latest close when the sheet reopens and closes again before the first settles", async () => {
    const onAnimationEnd = rs.fn();
    render(<BottomSheet.Root defaultOpen onAnimationEnd={onAnimationEnd} />);

    act(() => sheetMocks.engine.setMounted(false));
    act(() => sheetMocks.engine.setMounted(true));
    act(() => sheetMocks.engine.setMounted(false));
    await waitFor(() => expect(onAnimationEnd).toHaveBeenCalled());
    await new Promise((resolve) => setTimeout(resolve, 0));

    expect(onAnimationEnd.mock.calls).toEqual([[false]]);
  });

  it("leaves Content transitions to the engine unless Root skips animation", () => {
    render(
      <BottomSheet.Root>
        <BottomSheet.Content />
      </BottomSheet.Root>,
    );

    expect(sheetMocks.contentProps.at(-1)).toMatchObject({
      snapAnimation: undefined,
      enterAnimation: undefined,
      exitAnimation: undefined,
    });
  });

  it("ends only the transitions Content does not set when Root skips animation", () => {
    const snapAnimation = { type: "tween", duration: 120 } as const;

    render(
      <BottomSheet.Root skipAnimation>
        <BottomSheet.Content snapAnimation={snapAnimation} />
      </BottomSheet.Root>,
    );

    expect(sheetMocks.contentProps.at(-1)).toMatchObject({
      snapAnimation,
      enterAnimation: { type: "tween", duration: 0 },
      exitAnimation: { type: "tween", duration: 0 },
    });
  });

  it("fills the native overlay only in container mode", () => {
    render(
      <BottomSheet.Root>
        <BottomSheet.Positioner container="window" style={{ width: "80%" }} />
        <BottomSheet.Positioner style={{ top: "0px" }} />
      </BottomSheet.Root>,
    );

    const [overlayLayer, viewLayer] = sheetMocks.viewProps;

    expect(overlayLayer).toMatchObject({
      container: "window",
      style: { width: "80%", height: "100%" },
    });

    expect(viewLayer?.style).toEqual({ top: "0px" });
  });

  it("closes with the dismiss reason on a native overlay close request without clickToClose", () => {
    const onOpenChange = recordOpenChange();
    const bindrequestclose = rs.fn(() => sheetMocks.calls.push("bindrequestclose"));

    render(
      <BottomSheet.Root defaultOpen onOpenChange={onOpenChange}>
        <BottomSheet.Positioner container="window" nativeProps={{ bindrequestclose }}>
          <BottomSheet.Backdrop clickToClose={false} />
        </BottomSheet.Positioner>
      </BottomSheet.Root>,
    );

    act(() => requestClose());

    expect(sheetMocks.calls).toEqual(["bindrequestclose", "close", "onOpenChange:false:dismiss"]);
  });

  it("only reports a native overlay close request when open is controlled", () => {
    const onOpenChange = recordOpenChange();

    render(
      <BottomSheet.Root open onOpenChange={onOpenChange}>
        <BottomSheet.Positioner container="window" />
      </BottomSheet.Root>,
    );

    act(() => requestClose());

    expect(sheetMocks.calls).toEqual(["onOpenChange:false:dismiss"]);
  });
});

// Snapshots render and commit counts. Renders on both threads like a device, and mount includes hydration.
// The engine is the mock above, so renders inside the engine are not measured.
describe("BottomSheet render scenarios", () => {
  const threads = { enableMainThread: true, enableBackgroundThread: true };

  beforeEach(() => {
    sheetMocks.calls.length = 0;
    for (const method of Object.values(sheetMocks.rootRef)) method.mockClear();
  });

  function Example(
    props: BottomSheet.RootProps & { container?: BottomSheet.PositionerProps["container"] },
  ) {
    const { container, ...rootProps } = props;

    return (
      <BottomSheet.Root {...rootProps}>
        <BottomSheet.Trigger>
          <text>Open sheet</text>
        </BottomSheet.Trigger>
        <BottomSheet.Positioner container={container}>
          <BottomSheet.Backdrop>
            <text>Backdrop</text>
          </BottomSheet.Backdrop>
          <BottomSheet.CloseButton>
            <text>Close</text>
          </BottomSheet.CloseButton>
        </BottomSheet.Positioner>
      </BottomSheet.Root>
    );
  }

  async function mount(ui: React.ReactElement) {
    let view!: ReturnType<typeof render>;

    await expectRenderSnapshot(() => {
      view = render(ui, threads);
    }, "mount");

    return view;
  }

  it("uncontrolled", async () => {
    const onOpenChange = recordOpenChange();
    const onAnimationEnd = rs.fn();
    const ui = () => <Example onOpenChange={onOpenChange} onAnimationEnd={onAnimationEnd} />;
    const view = await mount(ui());
    await expectRenderSnapshot(() => view.rerender(ui()), "rerender");
    await expectRenderSnapshot(() => tap(view.getByText("Open sheet") as HTMLElement), "open");

    // Like the engine, mounts the layer on open and calls onOpen when the open animation ends.
    await expectRenderSnapshot(
      () =>
        act(() => {
          sheetMocks.engine.setMounted(true);
          sheetMocks.engine.entered();
        }),
      "open end",
    );

    await expectRenderSnapshot(() => tap(view.getByText("Close") as HTMLElement), "close");
    await expectRenderSnapshot(() => act(() => sheetMocks.engine.setMounted(false)), "close end");
    await expectRenderSnapshot(() => tap(view.getByText("Open sheet") as HTMLElement), "reopen");

    await expectRenderSnapshot(
      () => tap(view.getByText("Backdrop") as HTMLElement),
      "close by backdrop",
    );

    await expectRenderSnapshot(
      () => tap(view.getByText("Open sheet") as HTMLElement),
      "open again",
    );

    await expectRenderSnapshot(() => act(() => sheetMocks.engine.change(false)), "drag close");

    expect(sheetMocks.calls).toEqual([
      "open",
      "onOpenChange:true:trigger",
      "close",
      "onOpenChange:false:closeButton",
      "open",
      "onOpenChange:true:trigger",
      "close",
      "onOpenChange:false:interactOutside",
      "open",
      "onOpenChange:true:trigger",
      "onOpenChange:false:drag",
    ]);

    expect(onAnimationEnd.mock.calls).toEqual([[true], [false]]);
  });

  it("uncontrolled native overlay close request", async () => {
    const onOpenChange = recordOpenChange();

    const view = await mount(
      <Example container="window" defaultOpen onOpenChange={onOpenChange} />,
    );

    await expectRenderSnapshot(() => act(() => requestClose()), "close request");
    await expectRenderSnapshot(() => tap(view.getByText("Open sheet") as HTMLElement), "reopen");

    expect(sheetMocks.calls).toEqual([
      "close",
      "onOpenChange:false:dismiss",
      "open",
      "onOpenChange:true:trigger",
    ]);
  });

  it("forceMount native overlay close request", async () => {
    const view = await mount(<Example container="window" defaultOpen forceMount />);
    const instance = sheetMocks.viewProps.at(-1)?.instance;
    await expectRenderSnapshot(() => act(() => requestClose()), "close request");
    expect(sheetMocks.viewProps.at(-1)?.instance).not.toBe(instance);
    await expectRenderSnapshot(() => tap(view.getByText("Open sheet") as HTMLElement), "reopen");
    expect(sheetMocks.calls).toEqual(["close", "open"]);
  });

  it("controlled by a parent state", async () => {
    const onOpenChange = recordOpenChange();

    function Parent() {
      const [open, setOpen] = React.useState(false);

      return (
        <Example
          open={open}
          onOpenChange={(next, details) => {
            onOpenChange(next, details);
            setOpen(next);
          }}
        />
      );
    }

    const view = await mount(<Parent />);
    await expectRenderSnapshot(() => tap(view.getByText("Open sheet") as HTMLElement), "open");
    await expectRenderSnapshot(() => tap(view.getByText("Close") as HTMLElement), "close");

    expect(sheetMocks.calls).toEqual([
      "onOpenChange:true:trigger",
      "onOpenChange:false:closeButton",
    ]);
  });

  it("controlled open prop change", async () => {
    const onOpenChange = recordOpenChange();
    const view = await mount(<Example open={false} onOpenChange={onOpenChange} />);

    await expectRenderSnapshot(
      () => view.rerender(<Example open onOpenChange={onOpenChange} />),
      "open",
    );

    await expectRenderSnapshot(
      () => view.rerender(<Example open={false} onOpenChange={onOpenChange} />),
      "close",
    );

    expect(onOpenChange).not.toHaveBeenCalled();
  });
});
