import { DialogRoot as LynxDialogRoot } from "@lynx-js/lynx-ui-dialog";
import { type ReactElement, useState } from "@lynx-js/react";
import { act, fireEvent, render } from "@lynx-js/react/testing-library";
import { expectRenderSnapshot } from "@seed-design/lynx-rstest-config/renders";
import { afterEach, beforeEach, describe, expect, it, rs } from "@rstest/core";

import { Dialog } from "./index.js";

// lynx-ui-presence advances open/close states with `lynx.requestAnimationFrame`, which the
// testing environment does not provide. Frames run on fake timers so each test can finish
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
  const tap = (selector: string) => {
    const element = query(selector);
    if (!element) throw new Error(`Expected ${selector} to be rendered.`);
    fireEvent.tap(element);
  };

  return { ...view, query, tap, trigger: () => tap("view") };
}

describe("Dialog", () => {
  beforeEach(() => {
    rs.useFakeTimers();
    installAnimationFrames();
  });

  afterEach(() => {
    rs.useRealTimers();
  });

  it("relies on a lynx-ui DialogRoot that is a plain function component", () => {
    // Dialog.Root calls it directly, which breaks if lynx-ui wraps it in memo, forwardRef or a class.
    expect(typeof LynxDialogRoot).toBe("function");
    expect(LynxDialogRoot.prototype?.isReactComponent).toBeUndefined();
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
});

// 렌더·commit 수를 스냅숏으로 남긴다. 기기처럼 두 thread로 렌더하고 mount는 hydration까지 잰다.
describe("Dialog render scenarios", () => {
  const threads = { enableMainThread: true, enableBackgroundThread: true };

  function Example(props: Dialog.RootProps) {
    return (
      <Dialog.Root {...props}>
        <Dialog.Trigger className="trigger">
          <text>Open</text>
        </Dialog.Trigger>
        <Dialog.Positioner>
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

  it("skipAnimation open and close", async () => {
    const view = await mount(<Example skipAnimation />);
    await expectRenderSnapshot(() => tap(view.container, ".trigger"), "open");
    expect(view.container.querySelector(".content")).not.toBeNull();
    await expectRenderSnapshot(() => tap(view.container, ".close"), "close");
    expect(view.container.querySelector(".content")).toBeNull();
  });
});
