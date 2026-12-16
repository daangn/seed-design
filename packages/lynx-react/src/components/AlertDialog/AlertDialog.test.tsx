import * as actualOverlay from "@lynx-js/lynx-ui-overlay" with { rstest: "importActual" };
import type { ViewProps } from "@lynx-js/types";
import { act, cleanup, fireEvent, render } from "@lynx-js/react/testing-library";
import { afterEach, beforeEach, describe, expect, it, rs } from "@rstest/core";

const dialogViewStyles = rs.hoisted(() => [] as Array<Record<string, unknown> | undefined>);

// Records the layer style that the headless Positioner passes to `OverlayView`.
rs.mock("@lynx-js/lynx-ui-overlay", () => {
  const OverlayView = (props: Parameters<typeof actualOverlay.OverlayView>[0]) => {
    dialogViewStyles.push(props.style as Record<string, unknown> | undefined);

    return <actualOverlay.OverlayView {...props} />;
  };

  return { ...actualOverlay, OverlayView };
});

import { SafeAreaProvider } from "@seed-design/lynx-react-use-safe-area";

import * as AlertDialog from "./AlertDialog.namespace";
import { ActionButton } from "../ActionButton";

// Open/close transitions are covered in `@seed-design/lynx-react-dialog`. These tests cover the
// alert defaults layered on top of it. Dialog presence counts frames with
// `lynx.requestAnimationFrame`, which the testing environment does not provide, so frames run on
// fake timers.
function installAnimationFrames() {
  const frames = {
    requestAnimationFrame: (callback: () => void) => setTimeout(callback, 16),
    cancelAnimationFrame: (id: number) => clearTimeout(id),
  };

  Object.assign(lynx, frames);
  Object.assign(lynxTestingEnv.backgroundThread["lynx"], frames);
  Object.assign(lynxTestingEnv.mainThread["lynx"], frames);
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

function tap(container: Element, selector: string) {
  const element = container.querySelector(selector);
  if (!element) throw new Error(`Expected ${selector} to be rendered.`);
  fireEvent.tap(element);
}

interface TestLynxGlobal {
  lynx?: {
    __globalProps?: {
      safeAreaInsetTop?: number;
      safeAreaInsetRight?: number;
      safeAreaInsetBottom?: number;
      safeAreaInsetLeft?: number;
    };
  };
  lynxTestingEnv?: {
    backgroundThread: { globalThis: TestLynxGlobal };
    mainThread: { globalThis: TestLynxGlobal };
  };
}

function setGlobalProps(
  globalProps: NonNullable<NonNullable<TestLynxGlobal["lynx"]>["__globalProps"]>,
) {
  const lynxTestingEnv = (globalThis as TestLynxGlobal).lynxTestingEnv;

  const globals = [
    globalThis as TestLynxGlobal,
    lynxTestingEnv?.backgroundThread.globalThis,
    lynxTestingEnv?.mainThread.globalThis,
  ].filter((global): global is TestLynxGlobal => Boolean(global));

  for (const global of globals) {
    global.lynx = { ...global.lynx, __globalProps: globalProps };
  }
}

function renderPositioner(props?: Omit<AlertDialog.PositionerProps, "children">) {
  render(
    <AlertDialog.Root open>
      <AlertDialog.Positioner {...props}>
        <AlertDialog.Backdrop />
        <AlertDialog.Content />
      </AlertDialog.Positioner>
    </AlertDialog.Root>,
  );

  return dialogViewStyles.at(-1);
}

describe("AlertDialog", () => {
  beforeEach(() => {
    rs.useFakeTimers();
    installAnimationFrames();
  });

  afterEach(() => {
    rs.useRealTimers();
    setGlobalProps({});
  });

  it("owns the trigger label while preserving its nested button's visual content", () => {
    const { container, rerender } = render(
      <AlertDialog.Root>
        <AlertDialog.Trigger className="trigger">
          <ActionButton>열기</ActionButton>
        </AlertDialog.Trigger>
      </AlertDialog.Root>,
    );

    const trigger = container.querySelector('.trigger > view[accessibility-element="true"]');
    expect(trigger?.getAttribute("accessibility-label")).toBe("열기");
    expect(trigger?.getAttribute("accessibility-role-description")).toBe("button");
    expect(trigger?.getAttribute("flatten")).toBe("false");

    expect(
      trigger?.querySelector(".seed-action-button__root")?.getAttribute("accessibility-element"),
    ).toBe("false");

    rerender(
      <AlertDialog.Root>
        <AlertDialog.Trigger className="trigger" accessibility-label="확인 창 열기">
          {({ busy }) => <ActionButton>{busy ? "Wait" : "Open"}</ActionButton>}
        </AlertDialog.Trigger>
      </AlertDialog.Root>,
    );

    const namedTrigger = container.querySelector('.trigger > view[accessibility-element="true"]');
    expect(namedTrigger?.getAttribute("accessibility-label")).toBe("확인 창 열기");
    expect(namedTrigger?.textContent).toBe("Open");
  });

  it("opens from Trigger, ignores Backdrop taps by default, and closes from Action", () => {
    const onOpenChange = rs.fn();

    const { container } = render(
      <AlertDialog.Root onOpenChange={onOpenChange}>
        <AlertDialog.Trigger className="trigger">
          <text>Open</text>
        </AlertDialog.Trigger>
        <AlertDialog.Positioner>
          <AlertDialog.Backdrop />
          <AlertDialog.Content>
            <AlertDialog.Header>
              <AlertDialog.Title>Title</AlertDialog.Title>
              <AlertDialog.Description>Description</AlertDialog.Description>
            </AlertDialog.Header>
            <AlertDialog.Footer>
              <AlertDialog.Action>
                <text>Confirm</text>
              </AlertDialog.Action>
            </AlertDialog.Footer>
          </AlertDialog.Content>
        </AlertDialog.Positioner>
      </AlertDialog.Root>,
    );

    tap(container, ".trigger");
    flushPresence();

    expect(onOpenChange.mock.calls).toEqual([[true]]);

    tap(container, ".seed-alert-dialog__backdrop");
    flushPresence();

    expect(onOpenChange.mock.calls).toEqual([[true]]);
    expect(container.querySelector(".seed-alert-dialog__content")).not.toBeNull();

    tap(container, ".seed-alert-dialog__action");
    flushPresence();

    expect(onOpenChange.mock.calls).toEqual([[true], [false]]);
    expect(container.querySelector(".seed-alert-dialog__content")).toBeNull();
  });

  it("closes from the Backdrop only when clickToClose is set", () => {
    const onOpenChange = rs.fn();

    const { container } = render(
      <AlertDialog.Root defaultOpen onOpenChange={onOpenChange}>
        <AlertDialog.Positioner>
          <AlertDialog.Backdrop clickToClose />
          <AlertDialog.Content />
        </AlertDialog.Positioner>
      </AlertDialog.Root>,
    );

    flushPresence();

    tap(container, ".seed-alert-dialog__backdrop");
    flushPresence();

    expect(onOpenChange.mock.calls).toEqual([[false]]);
    expect(container.querySelector(".seed-alert-dialog__content")).toBeNull();
  });

  it("keeps the content view out of the accessibility tree so its parts stay exposed", () => {
    const { container } = render(
      <AlertDialog.Root defaultOpen>
        <AlertDialog.Positioner>
          <AlertDialog.Content>
            <AlertDialog.Title>Title</AlertDialog.Title>
          </AlertDialog.Content>
        </AlertDialog.Positioner>
      </AlertDialog.Root>,
    );

    flushPresence();

    const content = container.querySelector(".seed-alert-dialog__content");
    expect(content?.hasAttribute("accessibility-element")).toBe(false);
    expect(content?.hasAttribute("accessibility-role-description")).toBe(false);

    expect(
      container.querySelector(".seed-alert-dialog__title")?.getAttribute("accessibility-heading"),
    ).toBe("true");

    const { container: overridden } = render(
      <AlertDialog.Root defaultOpen>
        <AlertDialog.Positioner>
          <AlertDialog.Content
            accessibility-element={true}
            accessibility-role-description="custom dialog"
            dialogContentProps={{ "accessibility-label": "From native props" }}
            accessibility-label="From top-level props"
          >
            <AlertDialog.Title accessibility-heading={false}>Title</AlertDialog.Title>
          </AlertDialog.Content>
        </AlertDialog.Positioner>
      </AlertDialog.Root>,
    );

    flushPresence();

    const overriddenContent = overridden.querySelector(".seed-alert-dialog__content");
    expect(overriddenContent?.getAttribute("accessibility-element")).toBe("true");
    expect(overriddenContent?.getAttribute("accessibility-role-description")).toBe("custom dialog");
    expect(overriddenContent?.getAttribute("accessibility-label")).toBe("From native props");

    expect(
      overridden.querySelector(".seed-alert-dialog__title")?.getAttribute("accessibility-heading"),
    ).toBe("false");
  });

  it("forwards native content callbacks", () => {
    const contentTap = rs.fn();

    const { container } = render(
      <AlertDialog.Root defaultOpen>
        <AlertDialog.Positioner>
          <AlertDialog.Content dialogContentProps={{ bindtap: contentTap }} />
        </AlertDialog.Positioner>
      </AlertDialog.Root>,
    );

    flushPresence();

    tap(container, ".seed-alert-dialog__content");

    expect(contentTap).toHaveBeenCalledTimes(1);
  });

  it("tags the content view and lets dialogContentProps win", () => {
    const userTagProps = { "ios-platform-accessibility-id": "delete-confirm" } as ViewProps;

    const { container } = render(
      <AlertDialog.Root defaultOpen>
        <AlertDialog.Positioner>
          <AlertDialog.Content />
        </AlertDialog.Positioner>
      </AlertDialog.Root>,
    );

    flushPresence();

    expect(
      container
        .querySelector(".seed-alert-dialog__content")
        ?.getAttribute("ios-platform-accessibility-id"),
    ).toBe("seed:AlertDialog");

    const { container: overridden } = render(
      <AlertDialog.Root defaultOpen>
        <AlertDialog.Positioner>
          <AlertDialog.Content dialogContentProps={userTagProps} />
        </AlertDialog.Positioner>
      </AlertDialog.Root>,
    );

    flushPresence();

    expect(
      overridden
        .querySelector(".seed-alert-dialog__content")
        ?.getAttribute("ios-platform-accessibility-id"),
    ).toBe("delete-confirm");
  });

  it("pads the positioner by the side insets and the larger block inset on both sides", () => {
    setGlobalProps({
      safeAreaInsetTop: 0,
      safeAreaInsetRight: 84,
      safeAreaInsetBottom: 34,
      safeAreaInsetLeft: 0,
    });

    expect(renderPositioner()).toEqual({
      paddingTop: "34px",
      paddingRight: "84px",
      paddingBottom: "34px",
      paddingLeft: "0px",
      position: "fixed",
    });

    cleanup();

    setGlobalProps({
      safeAreaInsetTop: 47,
      safeAreaInsetRight: 0,
      safeAreaInsetBottom: 34,
      safeAreaInsetLeft: 59,
    });

    expect(renderPositioner()).toEqual({
      paddingTop: "47px",
      paddingRight: "0px",
      paddingBottom: "47px",
      paddingLeft: "59px",
      position: "fixed",
    });
  });

  it("computes the larger block inset from the provider's numeric insets", () => {
    // The provider takes precedence over the deprecated global props.
    setGlobalProps({ safeAreaInsetTop: 10, safeAreaInsetBottom: 20 });

    render(
      <SafeAreaProvider insets={{ top: 47, right: 0, bottom: 34, left: 59 }}>
        <AlertDialog.Root open>
          <AlertDialog.Positioner>
            <AlertDialog.Content />
          </AlertDialog.Positioner>
        </AlertDialog.Root>
      </SafeAreaProvider>,
    );

    expect(dialogViewStyles.at(-1)).toEqual({
      paddingTop: "47px",
      paddingRight: "0px",
      paddingBottom: "47px",
      paddingLeft: "59px",
      position: "fixed",
    });
  });

  it("keeps the safe area padding in a container and lets the positioner style override it", () => {
    setGlobalProps({ safeAreaInsetTop: 47, safeAreaInsetBottom: 34, safeAreaInsetLeft: 59 });

    expect(renderPositioner({ container: "window" })).toEqual({
      paddingTop: "47px",
      paddingRight: "env(safe-area-inset-right)",
      paddingBottom: "47px",
      paddingLeft: "59px",
      width: "100%",
      height: "100%",
      position: "relative",
    });

    expect(renderPositioner({ style: { paddingLeft: "0px", opacity: 0.5 } })).toMatchObject({
      paddingLeft: "0px",
      opacity: 0.5,
    });
  });

  it("wraps the content children in a vertical scroll area", () => {
    const { container } = render(
      <AlertDialog.Root open>
        <AlertDialog.Positioner>
          <AlertDialog.Content>
            <AlertDialog.Header>
              <AlertDialog.Title>Title</AlertDialog.Title>
            </AlertDialog.Header>
          </AlertDialog.Content>
        </AlertDialog.Positioner>
      </AlertDialog.Root>,
    );

    const scrollArea = container.querySelector(
      ".seed-alert-dialog__content > scroll-view.seed-alert-dialog__scrollArea",
    );

    expect(scrollArea?.getAttribute("scroll-orientation")).toBe("vertical");

    expect(
      scrollArea?.querySelector(
        ":scope > .seed-alert-dialog__scrollContent > .seed-alert-dialog__header",
      ),
    ).not.toBeNull();
  });
});
