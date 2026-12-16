import { type ReactElement, useState } from "@lynx-js/react";
import { act, createEvent, fireEvent, render } from "@lynx-js/react/testing-library";
import { expectRenderSnapshot } from "@seed-design/lynx-rstest-config/renders";
import { afterEach, beforeEach, describe, expect, it, rs } from "@rstest/core";

import { Dialog, DialogProvider } from "./index.js";

// Dialog presence counts frames with `lynx.requestAnimationFrame`, which the testing environment
// does not provide. Frames run on fake timers so each test can finish
// the enter/exit lifecycle explicitly.
function installAnimationFrames() {
  const frames = {
    requestAnimationFrame: (callback: () => void) => setTimeout(callback, 16),
    cancelAnimationFrame: (id: number) => clearTimeout(id),
  };
  Object.assign(lynx, frames);
  Object.assign(lynxTestingEnv.backgroundThread.lynx, frames);
  Object.assign(lynxTestingEnv.mainThread.lynx, frames);
}

// Each state change schedules the next frames from an effect, so frames run across several act() rounds.
function flushPresence() {
  for (let round = 0; round < 8; round += 1) {
    installAnimationFrames();
    act(() => {
      rs.advanceTimersByTime(500);
    });
  }
}

function fireRequestClose(element: Element) {
  const init = { eventType: "bindEvent", eventName: "requestclose", detail: {} };
  const event = createEvent("bindEvent:requestclose", element, init);
  Object.assign(event, init);
  lynxTestingEnv.switchToBackgroundThread();
  act(() => {
    element.dispatchEvent(event);
  });
}

function renderOverlayDialog(props: Dialog.RootProps) {
  const onRequestClose = rs.fn();
  const view = render(
    <Dialog.Root {...props}>
      <Dialog.Trigger>
        <text>Open</text>
      </Dialog.Trigger>
      <Dialog.Positioner container="window" dialogViewProps={{ bindrequestclose: onRequestClose }}>
        <Dialog.Backdrop clickToClose={false} />
        <Dialog.Content className="content" />
      </Dialog.Positioner>
    </Dialog.Root>,
  );
  const overlay = () => view.container.querySelector("overlay");
  const requestClose = () => {
    const element = overlay();
    if (!element) throw new Error("Expected the native overlay to be rendered.");
    fireRequestClose(element);
    flushPresence();
  };

  return { ...view, overlay, requestClose, onRequestClose };
}

function advanceFrames(count: number) {
  act(() => {
    rs.advanceTimersByTime(16 * count);
  });
}

function renderDialog(props: Dialog.RootProps, contentProps: Dialog.ContentProps = {}) {
  const view = render(
    <Dialog.Root {...props}>
      <Dialog.Trigger>
        <text>Open</text>
      </Dialog.Trigger>
      <Dialog.Positioner>
        <Dialog.Backdrop className="backdrop" />
        <Dialog.Content className="content" {...contentProps}>
          <Dialog.Title>Title</Dialog.Title>
          <Dialog.CloseButton className="close">
            <text>Close</text>
          </Dialog.CloseButton>
        </Dialog.Content>
      </Dialog.Positioner>
    </Dialog.Root>,
  );
  const query = (selector: string) => view.container.querySelector(selector);
  const get = (selector: string) => {
    const element = query(selector);
    if (!element) throw new Error(`Expected ${selector} to be rendered.`);
    return element;
  };
  const tap = (selector: string) => fireEvent.tap(get(selector));

  return { ...view, query, get, tap, trigger: () => tap("view") };
}

describe("Dialog", () => {
  beforeEach(() => {
    rs.useFakeTimers();
    installAnimationFrames();
  });

  afterEach(() => {
    rs.useRealTimers();
  });

  it("opens from Trigger and closes from CloseButton in uncontrolled mode", () => {
    const onOpenChange = rs.fn();
    const dialog = renderDialog({ onOpenChange });

    expect(dialog.query(".content")).toBeNull();

    dialog.trigger();
    flushPresence();

    expect(onOpenChange.mock.calls).toEqual([[true]]);
    expect(dialog.query(".content")).not.toBeNull();

    dialog.tap(".close");
    flushPresence();

    expect(onOpenChange.mock.calls).toEqual([[true], [false]]);
    expect(dialog.query(".content")).toBeNull();
  });

  it("only requests changes in controlled mode", () => {
    const onOpenChange = rs.fn();
    const closed = renderDialog({ open: false, onOpenChange });

    closed.trigger();
    flushPresence();

    expect(onOpenChange.mock.calls).toEqual([[true]]);
    expect(closed.query(".content")).toBeNull();
    closed.unmount();

    onOpenChange.mockClear();
    const opened = renderDialog({ open: true, onOpenChange });
    flushPresence();

    opened.tap(".backdrop");
    flushPresence();

    expect(onOpenChange.mock.calls).toEqual([[false]]);
    expect(opened.query(".content")).not.toBeNull();
  });

  it("does not report a request for the current open state", () => {
    const onOpenChange = rs.fn();
    const dialog = renderDialog({ defaultOpen: true, onOpenChange });
    flushPresence();

    dialog.trigger();
    flushPresence();

    expect(onOpenChange).not.toHaveBeenCalled();
    expect(dialog.query(".content")).not.toBeNull();
  });

  it("keeps the dialog open on a Backdrop tap without clickToClose", () => {
    const onOpenChange = rs.fn();
    const onClick = rs.fn();
    const view = render(
      <Dialog.Root defaultOpen onOpenChange={onOpenChange}>
        <Dialog.Positioner>
          <Dialog.Backdrop className="backdrop" clickToClose={false} onClick={onClick} />
          <Dialog.Content className="content" />
        </Dialog.Positioner>
      </Dialog.Root>,
    );
    flushPresence();

    const backdrop = view.container.querySelector(".backdrop");
    if (!backdrop) throw new Error("Expected backdrop to be rendered.");
    fireEvent.tap(backdrop);
    flushPresence();

    expect(onOpenChange).not.toHaveBeenCalled();
    expect(onClick).not.toHaveBeenCalled();
    expect(view.container.querySelector(".content")).not.toBeNull();
  });

  it("fills the native overlay with the layer view only in container mode", () => {
    const view = render(
      <Dialog.Root defaultOpen>
        <Dialog.Positioner className="overlay-layer" container="window" style={{ width: "80%" }}>
          <Dialog.Content />
        </Dialog.Positioner>
        <Dialog.Positioner className="view-layer" style={{ top: "0px" }}>
          <Dialog.Content />
        </Dialog.Positioner>
      </Dialog.Root>,
    );
    const overlayLayer = view.container.querySelector<HTMLElement>("overlay > .overlay-layer");
    const viewLayer = view.container.querySelector<HTMLElement>(".view-layer");

    expect(overlayLayer?.style.width).toBe("80%");
    expect(overlayLayer?.style.height).toBe("100%");
    expect(overlayLayer?.style.position).toBe("relative");
    expect(viewLayer?.style.height).toBe("");
    expect(viewLayer?.style.position).toBe("fixed");
  });

  it("closes on a native overlay close request even when Backdrop does not close", () => {
    const onOpenChange = rs.fn();
    const dialog = renderOverlayDialog({ defaultOpen: true, onOpenChange });
    flushPresence();

    dialog.requestClose();

    expect(dialog.onRequestClose).toHaveBeenCalledTimes(1);
    expect(onOpenChange.mock.calls).toEqual([[false]]);
    expect(dialog.overlay()).toBeNull();

    const trigger = dialog.container.querySelector("view");
    if (!trigger) throw new Error("Expected Trigger to be rendered.");
    fireEvent.tap(trigger);
    flushPresence();

    expect(onOpenChange.mock.calls).toEqual([[false], [true]]);
    expect(dialog.container.querySelector("overlay .content")).not.toBeNull();
  });

  it("only requests the close on a native overlay close request in controlled mode", () => {
    const onOpenChange = rs.fn();
    const dialog = renderOverlayDialog({ open: true, onOpenChange });
    flushPresence();

    dialog.requestClose();

    expect(onOpenChange.mock.calls).toEqual([[false]]);
    expect(dialog.overlay()).not.toBeNull();
  });

  it("replaces the native overlay closed by a close request when forceMount keeps it mounted", () => {
    const dialog = renderOverlayDialog({ defaultOpen: true, forceMount: true });
    flushPresence();
    const overlay = dialog.overlay();

    dialog.requestClose();

    expect(dialog.overlay()).not.toBeNull();
    expect(dialog.overlay()).not.toBe(overlay);
  });

  it("marks Title as an accessibility heading unless overridden", () => {
    const { container } = render(
      <Dialog.Root defaultOpen>
        <Dialog.Positioner>
          <Dialog.Content>
            <Dialog.Title className="default-title">Title</Dialog.Title>
            <Dialog.Title className="plain-title" accessibility-heading={false}>
              Not a heading
            </Dialog.Title>
          </Dialog.Content>
        </Dialog.Positioner>
      </Dialog.Root>,
    );
    flushPresence();

    expect(container.querySelector(".default-title")?.getAttribute("accessibility-heading")).toBe(
      "true",
    );
    expect(container.querySelector(".plain-title")?.getAttribute("accessibility-heading")).toBe(
      "false",
    );
  });

  it("drops transition classes with skipAnimation", () => {
    const animated = renderDialog({ defaultOpen: true }, { transition: true });
    expect(animated.query(".content")?.classList.contains("ui-entering")).toBe(false);
    act(() => {
      rs.advanceTimersByTime(16 * 8);
    });
    expect(animated.query(".content")?.classList.contains("ui-entering")).toBe(true);
    animated.unmount();

    const skipped = renderDialog({ defaultOpen: true, skipAnimation: true }, { transition: true });
    act(() => {
      rs.advanceTimersByTime(16 * 8);
    });
    expect(skipped.query(".content")?.classList.contains("ui-entering")).toBe(false);
    expect(skipped.query(".content")?.classList.contains("ui-open")).toBe(true);
  });

  it("keeps user native callbacks without replacing dialog handlers", () => {
    const onOpenChange = rs.fn();
    const contentTap = rs.fn();
    const backdropTap = rs.fn();
    const onBackdropClick = rs.fn();
    const view = render(
      <Dialog.Root defaultOpen onOpenChange={onOpenChange}>
        <Dialog.Positioner>
          <Dialog.Backdrop
            className="backdrop"
            onClick={onBackdropClick}
            // @ts-expect-error `bindtap` is reserved for backdrop dismissal.
            dialogBackdropProps={{ bindtap: backdropTap }}
          />
          <Dialog.Content className="content" dialogContentProps={{ bindtap: contentTap }} />
        </Dialog.Positioner>
      </Dialog.Root>,
    );
    flushPresence();

    const content = view.container.querySelector(".content");
    const backdrop = view.container.querySelector(".backdrop");
    if (!content || !backdrop) throw new Error("Expected content and backdrop to be rendered.");

    fireEvent.tap(content);
    expect(contentTap).toHaveBeenCalledTimes(1);

    fireEvent.tap(backdrop);
    flushPresence();

    expect(backdropTap).not.toHaveBeenCalled();
    expect(onBackdropClick).toHaveBeenCalledTimes(1);
    expect(onOpenChange.mock.calls).toEqual([[false]]);
    expect(view.container.querySelector(".content")).toBeNull();
  });
  it("unmounts only after both Backdrop and Content finish their exit", () => {
    const onClose = rs.fn();
    const dialog = renderDialog({ defaultOpen: true, onClose });
    flushPresence();

    dialog.tap(".close");
    fireEvent.transitionstart(dialog.get(".backdrop"));
    fireEvent.animationstart(dialog.get(".content"));
    flushPresence();

    expect(dialog.get(".content").classList.contains("ui-closed")).toBe(true);

    fireEvent.transitionend(dialog.get(".backdrop"));
    flushPresence();

    expect(dialog.query(".content")).not.toBeNull();
    expect(onClose).not.toHaveBeenCalled();

    fireEvent.animationend(dialog.get(".content"));

    expect(dialog.query(".content")).toBeNull();
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("reveals the parts after 8 frames and settles 24 frames later without animations", () => {
    const onOpen = rs.fn();
    const onClose = rs.fn();
    const dialog = renderDialog({ onOpen, onClose });

    dialog.trigger();
    expect(dialog.get(".content").classList.contains("ui-closed")).toBe(true);

    advanceFrames(8);
    expect(dialog.get(".content").classList.contains("ui-open")).toBe(true);

    advanceFrames(23);
    expect(onOpen).not.toHaveBeenCalled();
    advanceFrames(1);
    expect(onOpen).toHaveBeenCalledTimes(1);

    dialog.tap(".close");
    advanceFrames(23);
    expect(dialog.query(".content")).not.toBeNull();
    advanceFrames(1);
    expect(dialog.query(".content")).toBeNull();
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("does not wait for a part that starts animating after the start wait", () => {
    const onOpen = rs.fn();
    const dialog = renderDialog({ onOpen });

    dialog.trigger();
    advanceFrames(8);
    fireEvent.transitionstart(dialog.get(".content"));
    advanceFrames(24);
    fireEvent.transitionstart(dialog.get(".backdrop"));
    fireEvent.transitionend(dialog.get(".content"));

    expect(onOpen).toHaveBeenCalledTimes(1);
  });

  it("lets a nested DialogProvider override only skipAnimation", () => {
    const view = render(
      <Dialog.Root defaultOpen>
        <Dialog.Positioner>
          <DialogProvider value={{ skipAnimation: true, forceMount: false, setOpen: () => {} }}>
            <Dialog.Content className="content" transition />
          </DialogProvider>
        </Dialog.Positioner>
      </Dialog.Root>,
    );
    advanceFrames(8);

    expect(view.container.querySelector(".content")?.className).toBe("content ui-open");
  });

  it("ignores Trigger, CloseButton and Backdrop taps while opening or closing", () => {
    const onOpenChange = rs.fn();
    const dialog = renderDialog({ onOpenChange });

    dialog.trigger();
    advanceFrames(8);

    expect(dialog.get(".close").className).toBe("close ui-open ui-busy ui-disabled");
    dialog.tap(".close");
    dialog.tap(".backdrop");
    expect(onOpenChange.mock.calls).toEqual([[true]]);

    flushPresence();
    expect(dialog.get(".close").className).toBe("close ui-open");
    dialog.tap(".close");
    dialog.trigger();
    dialog.tap(".backdrop");

    expect(onOpenChange.mock.calls).toEqual([[true], [false]]);
  });

  it("unmounts at once when closed before Backdrop and Content are revealed", () => {
    const onClose = rs.fn();
    const dialog = renderDialog({ onClose });

    dialog.trigger();
    dialog.tap(".backdrop");

    expect(dialog.query(".content")).toBeNull();
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("keeps the parts mounted and closed while closed with forceMount", () => {
    const dialog = renderDialog({ forceMount: true });
    expect(dialog.get(".content").className).toBe("content ui-closed");

    dialog.trigger();
    flushPresence();
    expect(dialog.get(".content").className).toBe("content ui-open");

    dialog.tap(".close");
    flushPresence();
    expect(dialog.get(".content").className).toBe("content ui-closed");
  });
});

// 렌더·commit 수를 스냅숏으로 남긴다. 기기처럼 두 thread로 렌더하고 mount는 hydration까지 잰다.
describe("Dialog render scenarios", () => {
  const threads = { enableMainThread: true, enableBackgroundThread: true };

  function Example(props: Dialog.RootProps & { container?: Dialog.PositionerProps["container"] }) {
    const { container, ...rootProps } = props;
    return (
      <Dialog.Root {...rootProps}>
        <Dialog.Trigger className="trigger">
          <text>Open</text>
        </Dialog.Trigger>
        <Dialog.Positioner container={container}>
          <Dialog.Backdrop className="backdrop" />
          <Dialog.Content className="content">
            <Dialog.Title>Title</Dialog.Title>
            <Dialog.CloseButton className="close">
              <text>Close</text>
            </Dialog.CloseButton>
          </Dialog.Content>
        </Dialog.Positioner>
      </Dialog.Root>
    );
  }

  function tap(container: HTMLElement, selector: string) {
    const element = container.querySelector(selector);
    if (!element) throw new Error(`Expected ${selector} to be rendered.`);
    fireEvent.tap(element);
  }

  async function mount(ui: ReactElement) {
    let view!: ReturnType<typeof render>;
    await expectRenderSnapshot(() => {
      view = render(ui, threads);
    }, "mount");
    return view;
  }

  it("uncontrolled open and close", async () => {
    const view = await mount(<Example />);
    expect(view.container.querySelector(".content")).toBeNull();
    await expectRenderSnapshot(() => view.rerender(<Example />), "rerender");
    await expectRenderSnapshot(() => tap(view.container, ".trigger"), "open");
    expect(view.container.querySelector(".content")).not.toBeNull();
    await expectRenderSnapshot(() => tap(view.container, ".close"), "close");
    expect(view.container.querySelector(".content")).toBeNull();
  });

  it("uncontrolled backdrop dismiss", async () => {
    const view = await mount(<Example defaultOpen />);
    expect(view.container.querySelector(".content")).not.toBeNull();
    await expectRenderSnapshot(() => tap(view.container, ".backdrop"), "backdrop dismiss");
    expect(view.container.querySelector(".content")).toBeNull();
  });

  it("controlled by a parent state", async () => {
    function Parent() {
      const [open, setOpen] = useState(false);
      return <Example open={open} onOpenChange={setOpen} />;
    }
    const view = await mount(<Parent />);
    await expectRenderSnapshot(() => tap(view.container, ".trigger"), "open");
    expect(view.container.querySelector(".content")).not.toBeNull();
    await expectRenderSnapshot(() => tap(view.container, ".close"), "close");
    expect(view.container.querySelector(".content")).toBeNull();
  });

  it("controlled open prop change", async () => {
    const view = await mount(<Example open={false} />);
    await expectRenderSnapshot(() => view.rerender(<Example open />), "open");
    expect(view.container.querySelector(".content")).not.toBeNull();
    await expectRenderSnapshot(() => view.rerender(<Example open={false} />), "close");
    expect(view.container.querySelector(".content")).toBeNull();
  });

  it("uncontrolled native overlay close request", async () => {
    const view = await mount(<Example container="window" defaultOpen />);
    const overlay = view.container.querySelector("overlay");
    if (!overlay) throw new Error("Expected the native overlay to be rendered.");
    await expectRenderSnapshot(() => fireRequestClose(overlay), "close request");
    expect(view.container.querySelector(".content")).toBeNull();
    await expectRenderSnapshot(() => tap(view.container, ".trigger"), "reopen");
    expect(view.container.querySelector("overlay .content")).not.toBeNull();
  });

  it("skipAnimation open and close", async () => {
    const view = await mount(<Example skipAnimation />);
    await expectRenderSnapshot(() => tap(view.container, ".trigger"), "open");
    expect(view.container.querySelector(".content")).not.toBeNull();
    await expectRenderSnapshot(() => tap(view.container, ".close"), "close");
    expect(view.container.querySelector(".content")).toBeNull();
  });
});
