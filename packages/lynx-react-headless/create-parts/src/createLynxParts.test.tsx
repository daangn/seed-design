import { createContext, runOnBackground, useContext, useState } from "@lynx-js/react";
import { act, fireEvent, render, renderHook } from "@lynx-js/react/testing-library";
import { expectRenderSnapshot } from "@seed-design/lynx-rstest-config/renders";
import { createChoice, createToggle, primitive } from "@seed-design/headless-core";
import { beforeEach, describe, expect, it, rs } from "@rstest/core";
import { PressDelayContext, ScrollContainerContext } from "@seed-design/lynx-react-use-press-tap";
import { createLynxParts } from "./createLynxParts";

interface ToggleOptions {
  pressed?: boolean;
  defaultPressed?: boolean;
  disabled?: boolean;
  onPressedChange?: (pressed: boolean) => void;
}

const togglePrimitive = primitive<ToggleOptions>("test-toggle")
  .use(
    createToggle("pressed", {
      locked: (o) => o.disabled ?? false,
    }),
  )
  .define({
    api: (uses) => ({
      toggle: uses.pressed.toggle,
      setPressed: uses.pressed.set,
    }),
    slots: {
      trigger: (state, options) => ({
        pressed: state.pressed,
        disabled: options.disabled ?? false,
      }),
      indicator: (state) => ({
        pressed: state.pressed,
      }),
    },
  });

const toggleParts = createLynxParts(togglePrimitive, {
  trigger: {
    press: {
      onPress: ({ api }) => api.toggle(),
      disabled: (state) => state.disabled,
    },
    native: (state) => ({
      "accessibility-element": true,
      "accessibility-traits": state.pressed ? "selected" : "none",
    }),
  },
  indicator: {},
});

interface ChoiceOptions {
  value?: string;
  defaultValue?: string;
  disabled?: boolean;
  onValueChange?: (value: string) => void;
}

const choicePrimitive = primitive<ChoiceOptions>("test-choice")
  .use(
    createChoice("value", {
      locked: (o) => o.disabled ?? false,
    }),
  )
  .define({
    api: (uses) => ({
      select: uses.value.select,
    }),
    slots: {
      item: (state, options, key: string) => ({
        selected: state.value === key,
        disabled: options.disabled ?? false,
      }),
    },
  });

const choiceParts = createLynxParts(choicePrimitive, {
  item: {
    press: {
      onPress: ({ api, key }) => {
        api.select(key);
      },
      disabled: (state) => state.disabled,
      trackPressed: false,
    },
    native: (state) => ({
      "accessibility-traits": state.selected ? "selected" : "none",
    }),
  },
});

const fakeEvent = {} as Parameters<
  NonNullable<ReturnType<typeof toggleParts.usePart<"trigger">>["props"]["bindtap"]>
>[0];

function query(selector: string): HTMLElement {
  const node = elementTree.root?.querySelector<HTMLElement>(selector);
  if (!node) throw new Error(`Missing element: ${selector}`);
  return node;
}

describe("createLynxParts", () => {
  it("attaches and looks up instances via WeakMap", () => {
    const { result } = renderHook(() => toggleParts.useRoot({}));
    const token = {};

    expect(toggleParts.getInstance(token)).toBeUndefined();
    toggleParts.attachInstance(token, result.current.instance);
    expect(toggleParts.getInstance(token)).toBe(result.current.instance);
  });

  it("passes key to slot function in usePart and lets user props override native defaults", () => {
    const { result } = renderHook(() => {
      const root = choiceParts.useRoot({ defaultValue: "b" });
      const a = choiceParts.usePart("item", root, {}, { key: "a" });

      const b = choiceParts.usePart(
        "item",
        root,
        { "accessibility-traits": "button" },
        { key: "b" },
      );

      return { a, b };
    });

    expect(result.current.a.state.selected).toBe(false);
    expect(result.current.a.props["accessibility-traits"]).toBe("none");
    expect(result.current.b.state.selected).toBe(true);
    expect(result.current.b.props["accessibility-traits"]).toBe("button");
  });

  it("blocks press for a part disabled through options", () => {
    const onValueChange = rs.fn();
    const userTap = rs.fn();

    const { result } = renderHook(() => {
      const root = choiceParts.useRoot({ onValueChange });
      return choiceParts.usePart("item", root, { bindtap: userTap }, { key: "a", disabled: true });
    });

    act(() => {
      result.current.props.bindtap(fakeEvent);
    });

    expect(userTap).not.toHaveBeenCalled();
    expect(onValueChange).not.toHaveBeenCalled();
    expect(result.current.interaction.pressed).toBe(false);
  });

  it("respects user-first and primitive-first press order", () => {
    const order: string[] = [];

    const primitiveFirstParts = createLynxParts(togglePrimitive, {
      trigger: {
        press: {
          onPress: ({ api }) => {
            order.push("primitive");
            api.toggle();
          },
          order: "primitive-first",
        },
      },
    });

    const { result: userFirst } = renderHook(() => {
      const root = toggleParts.useRoot({
        onPressedChange: () => order.push("primitive"),
      });

      return toggleParts.usePart("trigger", root, {
        bindtap: () => order.push("user"),
      });
    });

    act(() => {
      userFirst.current.props.bindtap(fakeEvent);
    });

    expect(order).toEqual(["user", "primitive"]);

    order.length = 0;

    const { result: primFirst } = renderHook(() => {
      const root = primitiveFirstParts.useRoot({});

      return primitiveFirstParts.usePart("trigger", root, {
        bindtap: () => order.push("user"),
      });
    });

    act(() => {
      primFirst.current.props.bindtap(fakeEvent);
    });

    expect(order).toEqual(["primitive", "user"]);
  });

  it("does not rerender a subscribe: false root on state transitions", () => {
    const rootRender = rs.fn();
    const itemRenders = { a: rs.fn(), b: rs.fn(), c: rs.fn() };

    const Ctx = createContext<ReturnType<typeof choiceParts.useRoot> | null>(null);

    function ChoiceItem({ itemKey }: { itemKey: "a" | "b" | "c" }) {
      itemRenders[itemKey]();
      const root = useContext(Ctx)!;
      choiceParts.useSlotState("item", root.instance, itemKey);

      const part = choiceParts.usePart("item", root, {}, { key: itemKey });

      return (
        <view
          className={`item-${itemKey}`}
          data-selected={String(part.state.selected)}
          {...part.props}
        />
      );
    }

    function ChoiceRoot() {
      rootRender();
      const root = choiceParts.useRoot({ defaultValue: "a" }, { subscribe: false });

      return (
        <Ctx.Provider value={root}>
          <ChoiceItem itemKey="a" />
          <ChoiceItem itemKey="b" />
          <ChoiceItem itemKey="c" />
        </Ctx.Provider>
      );
    }

    render(<ChoiceRoot />);

    expect(rootRender).toHaveBeenCalledTimes(1);
    expect(itemRenders.a).toHaveBeenCalledTimes(1);
    expect(itemRenders.b).toHaveBeenCalledTimes(1);
    expect(itemRenders.c).toHaveBeenCalledTimes(1);

    act(() => {
      // Select "b": only "a" (deselected) and "b" (selected) should rerender; root and "c" must not.
      fireEvent.tap(query(".item-b"), {});
    });

    expect(rootRender).toHaveBeenCalledTimes(1);
    expect(itemRenders.a).toHaveBeenCalledTimes(2);
    expect(itemRenders.b).toHaveBeenCalledTimes(2);
    expect(itemRenders.c).toHaveBeenCalledTimes(1);
    expect(query(".item-a").getAttribute("data-selected")).toBe("false");
    expect(query(".item-b").getAttribute("data-selected")).toBe("true");
    expect(query(".item-c").getAttribute("data-selected")).toBe("false");
  });

  it("rerenders only the affected keyed item when selecting from unselected", () => {
    const itemRenders = { a: rs.fn(), b: rs.fn(), c: rs.fn() };
    const Ctx = createContext<ReturnType<typeof choiceParts.useRoot> | null>(null);

    function ChoiceItem({ itemKey }: { itemKey: "a" | "b" | "c" }) {
      itemRenders[itemKey]();
      const root = useContext(Ctx)!;
      const slotState = choiceParts.useSlotState("item", root.instance, itemKey);

      return (
        <view
          className={`item-${itemKey}`}
          data-selected={String(slotState?.selected ?? false)}
          bindtap={() => root.api.select(itemKey)}
        />
      );
    }

    function ChoiceRoot() {
      const root = choiceParts.useRoot({}, { subscribe: false });

      return (
        <Ctx.Provider value={root}>
          <ChoiceItem itemKey="a" />
          <ChoiceItem itemKey="b" />
          <ChoiceItem itemKey="c" />
        </Ctx.Provider>
      );
    }

    render(<ChoiceRoot />);

    act(() => {
      fireEvent.tap(query(".item-b"), {});
    });

    expect(itemRenders.a).toHaveBeenCalledTimes(1);
    expect(itemRenders.b).toHaveBeenCalledTimes(2);
    expect(itemRenders.c).toHaveBeenCalledTimes(1);
  });
});

describe("createLynxParts render scenarios", () => {
  // The test environment runs Main Thread timer callbacks with Background globals active.
  beforeEach(() => {
    const originalSetTimeout = globalThis.setTimeout;

    const mainThreadSetTimeout = ((callback: () => void, ms?: number) => {
      if (!__MAIN_THREAD__) return originalSetTimeout(callback, ms);

      return originalSetTimeout(() => {
        const wasMainThread = __MAIN_THREAD__;
        if (!wasMainThread) lynxTestingEnv.switchToMainThread();

        try {
          callback();
        } finally {
          if (!wasMainThread) lynxTestingEnv.switchToBackgroundThread();
        }
      }, ms);
    }) as typeof setTimeout;

    globalThis.setTimeout = mainThreadSetTimeout;
    lynxTestingEnv.mainThread.globalThis.setTimeout = mainThreadSetTimeout;

    return () => {
      globalThis.setTimeout = originalSetTimeout;
      lynxTestingEnv.mainThread.globalThis.setTimeout = undefined as unknown as typeof setTimeout;
    };
  });

  function ToggleExample({ disabled = false }: { disabled?: boolean }) {
    const root = toggleParts.useRoot({ defaultPressed: false, disabled });
    const trigger = toggleParts.usePart("trigger", root, { className: "trigger" });

    return (
      <view
        {...trigger.props}
        data-pressed={String(trigger.state.pressed)}
        data-active={String(trigger.interaction.pressed)}
      />
    );
  }

  function ControlledToggleExample() {
    const [pressed, setPressed] = useState(false);
    const root = toggleParts.useRoot({ pressed, onPressedChange: setPressed });
    const trigger = toggleParts.usePart("trigger", root, { className: "trigger" });

    return <view {...trigger.props} data-pressed={String(trigger.state.pressed)} />;
  }

  it("measures mount, same-props rerender, and uncontrolled toggle", async () => {
    let view!: ReturnType<typeof render>;

    await expectRenderSnapshot(() => {
      view = render(<ToggleExample />, {
        enableMainThread: true,
        enableBackgroundThread: true,
      });
    }, "mount");

    await expectRenderSnapshot(() => view.rerender(<ToggleExample />), "rerender");

    await expectRenderSnapshot(() => fireEvent.tap(query(".trigger"), {}), "toggle on");
    expect(query(".trigger").getAttribute("data-pressed")).toBe("true");
  });

  it("produces zero renders and commits when disabled", async () => {
    await expectRenderSnapshot(() => {
      render(<ToggleExample disabled />, {
        enableMainThread: true,
        enableBackgroundThread: true,
      });
    }, "mount disabled");

    await expectRenderSnapshot(() => fireEvent.tap(query(".trigger"), {}), "tap disabled");
    expect(query(".trigger").getAttribute("data-pressed")).toBe("false");
  });

  it("measures controlled toggle transition", async () => {
    await expectRenderSnapshot(() => {
      render(<ControlledToggleExample />, {
        enableMainThread: true,
        enableBackgroundThread: true,
      });
    }, "mount controlled");

    await expectRenderSnapshot(() => fireEvent.tap(query(".trigger"), {}), "controlled toggle on");
    expect(query(".trigger").getAttribute("data-pressed")).toBe("true");
  });

  const PRESS_DELAY = 30;
  // Matches the short-tap pulse in `@seed-design/lynx-react-use-press-tap`.
  const PRESS_PULSE_DURATION = 150;

  function wait(ms: number) {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  function touchAt(x: number, y: number) {
    return { detail: { x, y } };
  }

  function ScrollToggleExample() {
    return (
      <PressDelayContext.Provider value={PRESS_DELAY}>
        <ScrollContainerContext.Provider value={true}>
          <ToggleExample />
        </ScrollContainerContext.Provider>
      </PressDelayContext.Provider>
    );
  }

  function active() {
    return query(".trigger").getAttribute("data-active");
  }

  function renderDualThread(ui: Parameters<typeof render>[0]) {
    return render(ui, { enableMainThread: true, enableBackgroundThread: true });
  }

  it("keeps domain state.pressed separate from interaction.pressed", async () => {
    await expectRenderSnapshot(() => {
      renderDualThread(<ToggleExample />);
    }, "mount");

    await expectRenderSnapshot(() => fireEvent.touchstart(query(".trigger"), {}), "touchstart");
    expect(active()).toBe("true");
    expect(query(".trigger").getAttribute("data-pressed")).toBe("false");

    await expectRenderSnapshot(() => {
      fireEvent.touchend(query(".trigger"), {});
      fireEvent.tap(query(".trigger"), {});
    }, "touchend and tap");

    expect(active()).toBe("false");
    expect(query(".trigger").getAttribute("data-pressed")).toBe("true");
  });

  it("presses after the delay inside a scroll container", async () => {
    await expectRenderSnapshot(() => {
      renderDualThread(<ScrollToggleExample />);
    }, "mount");

    await expectRenderSnapshot(
      () => fireEvent.touchstart(query(".trigger"), touchAt(10, 10)),
      "touchstart",
    );

    expect(active()).toBe("false");

    await expectRenderSnapshot(() => wait(PRESS_DELAY * 2), "delay elapsed");
    expect(active()).toBe("true");

    await expectRenderSnapshot(
      () => fireEvent.touchmove(query(".trigger"), touchAt(10, 30)),
      "scroll after press",
    );

    expect(active()).toBe("false");
  });

  it("never presses when scrolling starts before the delay", async () => {
    await expectRenderSnapshot(() => {
      renderDualThread(<ScrollToggleExample />);
    }, "mount");

    await expectRenderSnapshot(async () => {
      fireEvent.touchstart(query(".trigger"), touchAt(10, 10));
      fireEvent.touchmove(query(".trigger"), touchAt(10, 18));
      fireEvent.touchmove(query(".trigger"), touchAt(10, 30));
      await wait(PRESS_DELAY * 2);
      fireEvent.touchcancel(query(".trigger"), touchAt(10, 30));
    }, "scroll before delay");

    expect(active()).toBe("false");
  });

  it("keeps the move cancel when the consumer binds a main-thread touchmove", async () => {
    const onTouchMove = rs.fn();

    function ConsumerMoveExample() {
      const root = toggleParts.useRoot({ defaultPressed: false });

      function handleTouchMove() {
        "main thread";
        runOnBackground(onTouchMove)();
      }

      const trigger = toggleParts.usePart("trigger", root, {
        className: "trigger",
        "main-thread:bindtouchmove": handleTouchMove,
      });

      return <view {...trigger.props} data-active={String(trigger.interaction.pressed)} />;
    }

    await expectRenderSnapshot(() => {
      renderDualThread(
        <PressDelayContext.Provider value={PRESS_DELAY}>
          <ScrollContainerContext.Provider value={true}>
            <ConsumerMoveExample />
          </ScrollContainerContext.Provider>
        </PressDelayContext.Provider>,
      );
    }, "mount");

    await expectRenderSnapshot(async () => {
      fireEvent.touchstart(query(".trigger"), touchAt(10, 10));
      fireEvent.touchmove(query(".trigger"), touchAt(10, 30));
      fireEvent.touchend(query(".trigger"), touchAt(10, 30));
      await wait(PRESS_DELAY * 2);
    }, "consumer move before delay");

    expect(onTouchMove).toHaveBeenCalledTimes(1);
    expect(active()).toBe("false");
  });

  it("shows a short press for a tap released before the delay", async () => {
    await expectRenderSnapshot(() => {
      renderDualThread(<ScrollToggleExample />);
    }, "mount");

    await expectRenderSnapshot(() => {
      fireEvent.touchstart(query(".trigger"), touchAt(10, 10));
      fireEvent.touchend(query(".trigger"), touchAt(10, 10));
      fireEvent.tap(query(".trigger"), {});
    }, "short tap");

    expect(active()).toBe("true");
    expect(query(".trigger").getAttribute("data-pressed")).toBe("true");

    await expectRenderSnapshot(() => wait(PRESS_PULSE_DURATION + PRESS_DELAY), "pulse end");
    expect(active()).toBe("false");
  });
});
