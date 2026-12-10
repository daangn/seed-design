import "@testing-library/jest-dom";
import { act, fireEvent, render } from "@lynx-js/react/testing-library";
import type { NodesRef } from "@lynx-js/types";
import { expectRenderSnapshot } from "@seed-design/lynx-rstest-config/renders";
import { beforeEach, describe, expect, it, rs } from "@rstest/core";

interface MockEngineOptions {
  driver: unknown;
  scheduler: unknown;
  getRootNode(): unknown;
  getScrollNode(): unknown;
  getSpacerNode(): unknown;
  hasFooter(): boolean;
  setFooterOffset(offset: number): void;
  onEvaluated?(): void;
  getKeyboardGap(): number;
  getToolbarHeight(): number;
  getSmooth(): boolean;
}

const mocks = rs.hoisted(() => {
  const engine = {
    focus: rs.fn(),
    blur: rs.fn(),
    layoutChanged: rs.fn(),
    unregister: rs.fn(),
    keyboardChanged: rs.fn(),
    viewportChanged: rs.fn(),
    userScrollStarted: rs.fn(),
    userScrollEnded: rs.fn(),
    dispose: rs.fn(),
  };

  const unsubscribe = rs.fn();

  return {
    engine,
    createEngine: rs.fn((_options: MockEngineOptions) => engine),
    nativeDriver: {},
    keyboardSource: {
      listener: null as ((state: { visible: boolean; height: number }) => void) | null,
      initialStateDelay: 0,
      subscribe: rs.fn(),
      unsubscribe,
    },
  };
});

rs.mock("./engine.js", () => ({
  createKeyboardAvoidingEngine: mocks.createEngine,
}));

rs.mock("./native-driver.js", () => ({
  lynxKeyboardAvoidingNativeDriver: mocks.nativeDriver,
}));

rs.mock("./keyboard-event-source.js", () => ({
  lynxKeyboardEventSource: {
    subscribe: mocks.keyboardSource.subscribe,
    getInitialStateDelay: () => mocks.keyboardSource.initialStateDelay,
  },
}));

import { type ReactElement, useEffect } from "@lynx-js/react";

import * as KeyboardAvoidingScrollView from "./KeyboardAvoidingScrollView.namespace.js";
import type { KeyboardAvoidanceRegistration } from "./useKeyboardAvoidingScrollView.js";
import { useKeyboardAvoidingScrollViewContext } from "./useKeyboardAvoidingScrollViewContext.js";

function ContextConsumer({ registration }: { registration: KeyboardAvoidanceRegistration }) {
  const actions = useKeyboardAvoidingScrollViewContext();

  useEffect(() => {
    actions.focus(registration);
    actions.layoutChanged(registration.owner);

    return () => {
      actions.blur(registration.owner);
      actions.unregister(registration.owner);
    };
  }, [actions, registration]);

  return <view />;
}

function getElement(container: HTMLElement, selector: string): Element {
  const element = container.querySelector(selector);

  if (!element) {
    throw new Error(`${selector}가 렌더되어야 합니다.`);
  }

  return element;
}

function getEventTargetRef(ref: { current: NodesRef | null }): HTMLElement {
  if (!ref.current) {
    throw new Error("scroll-view NodesRef가 연결되어야 합니다.");
  }

  return ref.current as unknown as HTMLElement;
}

function getEngineOptions(): MockEngineOptions {
  const options = mocks.createEngine.mock.calls[0]?.[0];

  if (!options) {
    throw new Error("엔진이 생성되어야 합니다.");
  }

  return options;
}

describe("KeyboardAvoidingScrollView", () => {
  beforeEach(() => {
    rs.clearAllMocks();
    mocks.keyboardSource.listener = null;
    mocks.keyboardSource.initialStateDelay = 0;

    mocks.keyboardSource.subscribe.mockImplementation((listener) => {
      mocks.keyboardSource.listener = listener;
      return mocks.keyboardSource.unsubscribe;
    });
  });

  it("composes viewport and user-scroll event handlers", () => {
    const bindlayoutchange = rs.fn();
    const bindtouchstart = rs.fn();
    const bindtouchend = rs.fn();
    const bindtouchcancel = rs.fn();
    const bindscroll = rs.fn();
    const bindscrollend = rs.fn();
    const scrollRef = { current: null as NodesRef | null };

    render(
      <KeyboardAvoidingScrollView.Root>
        <KeyboardAvoidingScrollView.Content
          ref={scrollRef}
          bindlayoutchange={bindlayoutchange}
          bindtouchstart={bindtouchstart}
          bindtouchend={bindtouchend}
          bindtouchcancel={bindtouchcancel}
          bindscroll={bindscroll}
          bindscrollend={bindscrollend}
        />
      </KeyboardAvoidingScrollView.Root>,
    );

    const scrollView = getEventTargetRef(scrollRef);

    act(() => {
      fireEvent.layoutchange(scrollView, {});
      fireEvent.touchstart(scrollView, {});
      fireEvent.scroll(scrollView, {});
      fireEvent.touchend(scrollView, {});
    });

    expect(bindlayoutchange).toHaveBeenCalledTimes(1);
    expect(mocks.engine.viewportChanged).toHaveBeenCalledTimes(1);
    expect(bindtouchstart).toHaveBeenCalledTimes(1);
    expect(mocks.engine.userScrollStarted).toHaveBeenCalledTimes(1);
    expect(bindscroll).toHaveBeenCalledTimes(1);
    expect(bindtouchend).toHaveBeenCalledTimes(1);
    expect(mocks.engine.userScrollEnded).not.toHaveBeenCalled();

    act(() => {
      fireEvent.scrollend(scrollView, {});
      fireEvent.touchstart(scrollView, {});
      fireEvent.touchcancel(scrollView, {});
    });

    expect(bindscrollend).toHaveBeenCalledTimes(1);
    expect(bindtouchcancel).toHaveBeenCalledTimes(1);
    expect(mocks.engine.userScrollStarted).toHaveBeenCalledTimes(2);
    expect(mocks.engine.userScrollEnded).toHaveBeenCalledTimes(2);
  });

  it("ends a touch that did not scroll without waiting for scrollend", () => {
    const scrollRef = { current: null as NodesRef | null };

    render(
      <KeyboardAvoidingScrollView.Root>
        <KeyboardAvoidingScrollView.Content ref={scrollRef} />
      </KeyboardAvoidingScrollView.Root>,
    );

    const scrollView = getEventTargetRef(scrollRef);

    act(() => {
      fireEvent.touchstart(scrollView, {});
      fireEvent.touchend(scrollView, {});
    });

    expect(mocks.engine.userScrollStarted).toHaveBeenCalledTimes(1);
    expect(mocks.engine.userScrollEnded).toHaveBeenCalledTimes(1);
  });

  it("keeps engine options live without recreating the engine", () => {
    const { rerender } = render(
      <KeyboardAvoidingScrollView.Root keyboardGap={32} scrollBehavior="smooth" />,
    );

    const options = getEngineOptions();

    expect(options.driver).toBe(mocks.nativeDriver);
    expect(options.getKeyboardGap()).toBe(32);
    expect(options.getToolbarHeight()).toBe(0);
    expect(options.getSmooth()).toBe(true);

    rerender(<KeyboardAvoidingScrollView.Root keyboardGap={-8} scrollBehavior="instant" />);

    expect(mocks.createEngine).toHaveBeenCalledTimes(1);
    expect(options.getKeyboardGap()).toBe(-8);
    expect(options.getSmooth()).toBe(false);
    expect(mocks.engine.viewportChanged).toHaveBeenCalledTimes(1);
  });

  it("forwards registration actions through a stable context", () => {
    const registration: KeyboardAvoidanceRegistration = {
      owner: {},
      nativeRef: { current: null },
    };

    const { rerender, unmount } = render(
      <KeyboardAvoidingScrollView.Root keyboardGap={24}>
        <KeyboardAvoidingScrollView.Content>
          <ContextConsumer registration={registration} />
        </KeyboardAvoidingScrollView.Content>
      </KeyboardAvoidingScrollView.Root>,
    );

    expect(mocks.engine.focus).toHaveBeenCalledWith(registration);
    expect(mocks.engine.layoutChanged).toHaveBeenCalledWith(registration.owner);

    rerender(
      <KeyboardAvoidingScrollView.Root keyboardGap={48}>
        <KeyboardAvoidingScrollView.Content>
          <ContextConsumer registration={registration} />
        </KeyboardAvoidingScrollView.Content>
      </KeyboardAvoidingScrollView.Root>,
    );

    expect(mocks.engine.focus).toHaveBeenCalledTimes(1);

    unmount();
    expect(mocks.engine.blur).toHaveBeenCalledWith(registration.owner);
    expect(mocks.engine.unregister).toHaveBeenCalledWith(registration.owner);
  });

  it("registers inputs inside the Footer as Footer placements", () => {
    const registration: KeyboardAvoidanceRegistration = {
      owner: {},
      nativeRef: { current: null },
    };

    render(
      <KeyboardAvoidingScrollView.Root>
        <KeyboardAvoidingScrollView.Content />
        <KeyboardAvoidingScrollView.Footer>
          <ContextConsumer registration={registration} />
        </KeyboardAvoidingScrollView.Footer>
      </KeyboardAvoidingScrollView.Root>,
    );

    expect(mocks.engine.focus).toHaveBeenCalledWith({ ...registration, placement: "footer" });
  });

  it("moves the Footer by the offset the engine applies while it is mounted", () => {
    const { container, rerender } = render(
      <KeyboardAvoidingScrollView.Root>
        <KeyboardAvoidingScrollView.Content />
        <KeyboardAvoidingScrollView.Footer id="footer" style={{ paddingBottom: "8px" }} />
      </KeyboardAvoidingScrollView.Root>,
    );

    const options = getEngineOptions();

    expect(options.hasFooter()).toBe(true);

    expect(getElement(container, "#footer")).toHaveStyle({
      paddingBottom: "8px",
      transform: "translateY(0px)",
    });

    act(() => {
      options.setFooterOffset(300);
    });

    expect(getElement(container, "#footer")).toHaveStyle({ transform: "translateY(-300px)" });

    rerender(
      <KeyboardAvoidingScrollView.Root>
        <KeyboardAvoidingScrollView.Content />
      </KeyboardAvoidingScrollView.Root>,
    );

    expect(options.hasFooter()).toBe(false);
  });

  it("keeps the Footer hidden and unplaced until Android's initial keyboard state can arrive", () => {
    const registration: KeyboardAvoidanceRegistration = { owner: {}, nativeRef: { current: null } };
    mocks.keyboardSource.initialStateDelay = 100;

    const { container } = render(
      <KeyboardAvoidingScrollView.Root>
        <KeyboardAvoidingScrollView.Content>
          <ContextConsumer registration={registration} />
        </KeyboardAvoidingScrollView.Content>
        <KeyboardAvoidingScrollView.Footer id="footer" />
      </KeyboardAvoidingScrollView.Root>,
    );

    const options = getEngineOptions();

    act(() => {
      options.onEvaluated?.();
    });

    // Even with an input focused, keep it hidden without a transition while waiting for the initial
    // state.
    expect(getElement(container, "#footer")).toHaveStyle({
      opacity: "0",
      transition: "transform 0s",
    });

    mocks.keyboardSource.initialStateDelay = 0;

    act(() => {
      options.setFooterOffset(48);
      options.onEvaluated?.();
    });

    expect(getElement(container, "#footer")).toHaveStyle({
      transform: "translateY(-48px)",
    });
  });

  it("places the Footer without a transition until an input focuses after the first evaluation", () => {
    const registration: KeyboardAvoidanceRegistration = { owner: {}, nativeRef: { current: null } };

    const { container, rerender } = render(
      <KeyboardAvoidingScrollView.Root>
        <KeyboardAvoidingScrollView.Content />
        <KeyboardAvoidingScrollView.Footer id="footer" />
      </KeyboardAvoidingScrollView.Root>,
    );

    const options = getEngineOptions();

    // Like Lynx Go, a navigation bar height that arrives after the first evaluation without input
    // focus is also placed as the first position.
    act(() => {
      options.onEvaluated?.();
      options.setFooterOffset(48);
    });

    expect(getElement(container, "#footer")).toHaveStyle({
      transform: "translateY(-48px)",
      transition: "transform 0s",
    });

    rerender(
      <KeyboardAvoidingScrollView.Root>
        <KeyboardAvoidingScrollView.Content>
          <ContextConsumer registration={registration} />
        </KeyboardAvoidingScrollView.Content>
        <KeyboardAvoidingScrollView.Footer id="footer" style={{ transition: "transform 1s" }} />
      </KeyboardAvoidingScrollView.Root>,
    );

    expect(getElement(container, "#footer")).toHaveStyle({ transition: "transform 1s" });

    rerender(
      <KeyboardAvoidingScrollView.Root>
        <KeyboardAvoidingScrollView.Content>
          <ContextConsumer registration={registration} />
        </KeyboardAvoidingScrollView.Content>
        <KeyboardAvoidingScrollView.Footer id="footer" />
      </KeyboardAvoidingScrollView.Root>,
    );

    // Opening (rising) and closing (falling) each use a curve matched to the keyboard.
    act(() => {
      getEngineOptions().setFooterOffset(300);
    });

    expect(getElement(container, "#footer").style.transition).toMatch(/^transform 0\.4s/);

    act(() => {
      getEngineOptions().setFooterOffset(0);
    });

    expect(getElement(container, "#footer").style.transition).toMatch(/^transform 0\.3s/);
  });

  it("subscribes keyboard state and cleans up the shared source and engine", () => {
    const { unmount } = render(<KeyboardAvoidingScrollView.Root />);

    expect(mocks.keyboardSource.subscribe).toHaveBeenCalledTimes(1);

    act(() => {
      mocks.keyboardSource.listener?.({ visible: true, height: 320 });
    });

    expect(mocks.engine.keyboardChanged).toHaveBeenCalledWith({ visible: true, height: 320 });

    unmount();
    expect(mocks.keyboardSource.unsubscribe).toHaveBeenCalledTimes(1);
    expect(mocks.engine.dispose).toHaveBeenCalledTimes(1);
  });
});

// Record render·commit counts as a snapshot. Render on two threads like a device, and measure mount
// through hydration.
describe("KeyboardAvoidingScrollView render scenarios", () => {
  const threads = { enableMainThread: true, enableBackgroundThread: true };

  beforeEach(() => {
    rs.clearAllMocks();
    mocks.keyboardSource.listener = null;
    mocks.keyboardSource.initialStateDelay = 0;

    mocks.keyboardSource.subscribe.mockImplementation((listener) => {
      mocks.keyboardSource.listener = listener;
      return mocks.keyboardSource.unsubscribe;
    });
  });

  function getBackgroundEngineOptions(): MockEngineOptions {
    const options = mocks.createEngine.mock.calls.at(-1)?.[0];

    if (!options) {
      throw new Error("엔진이 생성되어야 합니다.");
    }

    return options;
  }

  function fireScrollViewEvent(
    element: Element,
    eventName: string,
    detail: Record<string, unknown> = {},
  ) {
    const event = new Event(`bindEvent:${eventName}`);
    Object.assign(event, { eventType: "bindEvent", eventName, detail });
    element.dispatchEvent(event);
  }

  async function mount(ui: ReactElement) {
    let view!: ReturnType<typeof render>;

    await expectRenderSnapshot(() => {
      view = render(ui, threads);
    }, "mount");

    return view;
  }

  it("layout and scroll events", async () => {
    const ui = (
      <KeyboardAvoidingScrollView.Root>
        <KeyboardAvoidingScrollView.Content />
        <KeyboardAvoidingScrollView.Footer id="footer" />
      </KeyboardAvoidingScrollView.Root>
    );

    const view = await mount(ui);
    await expectRenderSnapshot(() => view.rerender(ui), "rerender");

    const scrollView = getElement(view.container, "scroll-view");
    mocks.engine.viewportChanged.mockClear();

    await expectRenderSnapshot(
      () => fireScrollViewEvent(scrollView, "layoutchange"),
      "layoutchange",
    );

    await expectRenderSnapshot(
      () => fireScrollViewEvent(scrollView, "layoutchange"),
      "same layoutchange",
    );

    expect(mocks.engine.viewportChanged).toHaveBeenCalledTimes(2);

    await expectRenderSnapshot(() => {
      fireScrollViewEvent(scrollView, "touchstart");
      fireScrollViewEvent(scrollView, "scroll");
      fireScrollViewEvent(scrollView, "touchend");
      fireScrollViewEvent(scrollView, "scrollend");
    }, "user scroll");

    expect(mocks.engine.userScrollStarted).toHaveBeenCalledTimes(1);
    expect(mocks.engine.userScrollEnded).toHaveBeenCalledTimes(1);
  });

  it("footer offset and keyboard state transitions", async () => {
    const registration: KeyboardAvoidanceRegistration = {
      owner: {},
      nativeRef: { current: null },
    };

    const view = await mount(
      <KeyboardAvoidingScrollView.Root>
        <KeyboardAvoidingScrollView.Content>
          <ContextConsumer registration={registration} />
        </KeyboardAvoidingScrollView.Content>
        <KeyboardAvoidingScrollView.Footer id="footer" />
      </KeyboardAvoidingScrollView.Root>,
    );

    const options = getBackgroundEngineOptions();

    await expectRenderSnapshot(() => {
      options.onEvaluated?.();
    }, "initial evaluate");

    await expectRenderSnapshot(() => {
      options.setFooterOffset(300);
    }, "footer offset up");

    expect(getElement(view.container, "#footer")).toHaveStyle({
      transform: "translateY(-300px)",
    });

    await expectRenderSnapshot(() => {
      options.setFooterOffset(300);
    }, "same footer offset");

    await expectRenderSnapshot(() => {
      options.setFooterOffset(0);
    }, "footer offset down");

    expect(getElement(view.container, "#footer")).toHaveStyle({
      transform: "translateY(0px)",
    });

    await expectRenderSnapshot(() => {
      mocks.keyboardSource.listener?.({ visible: true, height: 320 });
    }, "keyboard show event");

    expect(mocks.engine.keyboardChanged).toHaveBeenCalledWith({ visible: true, height: 320 });
  });

  it("option prop changes", async () => {
    const view = await mount(
      <KeyboardAvoidingScrollView.Root keyboardGap={32} scrollBehavior="smooth">
        <KeyboardAvoidingScrollView.Content />
      </KeyboardAvoidingScrollView.Root>,
    );

    await expectRenderSnapshot(
      () =>
        view.rerender(
          <KeyboardAvoidingScrollView.Root keyboardGap={48} scrollBehavior="instant">
            <KeyboardAvoidingScrollView.Content />
          </KeyboardAvoidingScrollView.Root>,
        ),
      "update options",
    );

    expect(getBackgroundEngineOptions().getKeyboardGap()).toBe(48);
    expect(getBackgroundEngineOptions().getSmooth()).toBe(false);
  });
});
