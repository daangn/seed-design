import { createChoice, createToggle, primitive } from "@seed-design/headless-core";
import { act, render } from "@testing-library/react";
import { describe, expect, it, mock } from "bun:test";
import { createContext, memo, useContext, useLayoutEffect, useState } from "react";
import { usePrimitive, usePrimitiveSelector, useSlotState } from "./usePrimitive";

interface ToggleOptions {
  checked?: boolean;
  defaultChecked?: boolean;
  onCheckedChange?: (checked: boolean) => void;
  disabled?: boolean;
}

const togglePrimitive = primitive<ToggleOptions>("test-toggle")
  .use(createToggle("checked"))
  .define({
    api: ({ checked }) => ({
      toggle: checked.toggle,
      setChecked: checked.set,
    }),
    slots: {
      root: (state, options) => ({
        checked: state.checked,
        disabled: Boolean(options.disabled),
      }),
    },
  });

interface MultiStateOptions {
  checked?: boolean;
  defaultChecked?: boolean;
  onCheckedChange?: (checked: boolean) => void;
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string | undefined) => void;
}

const multiPrimitive = primitive<MultiStateOptions>("test-multi")
  .use(createToggle("checked"))
  .use(createChoice("value"))
  .define({
    api: ({ checked, value }) => ({
      toggle: checked.toggle,
      setChecked: checked.set,
      select: value.select,
    }),
    slots: {
      item: (state, _options, key) => ({
        selected: state.value === key,
      }),
    },
  });

describe("usePrimitive", () => {
  it("updates state and re-renders in uncontrolled mode, invoking callback synchronously", () => {
    const events: string[] = [];

    const onCheckedChange = mock((next: boolean) => {
      events.push(`callback:${next}`);
    });

    let latestApi: ReturnType<typeof togglePrimitive.create>["api"] | undefined;
    let latestChecked = false;

    function Test() {
      const { api, state } = usePrimitive(togglePrimitive, {
        defaultChecked: false,
        onCheckedChange,
      });

      latestApi = api;
      latestChecked = state.checked;
      events.push(`render:${state.checked}`);

      return <div data-checked={state.checked} />;
    }

    render(<Test />);
    expect(latestChecked).toBe(false);
    expect(events).toEqual(["render:false"]);

    act(() => {
      events.push("before-toggle");
      latestApi!.toggle();
      events.push("after-toggle");
    });

    expect(latestChecked).toBe(true);
    expect(onCheckedChange).toHaveBeenCalledTimes(1);
    expect(onCheckedChange).toHaveBeenCalledWith(true);

    expect(events).toEqual([
      "render:false",
      "before-toggle",
      "callback:true",
      "after-toggle",
      "render:true",
    ]);
  });

  it("follows controlled props immediately and calls callback once on api update", () => {
    const onCheckedChange = mock(() => {});
    const seenDuringRender: boolean[] = [];
    let latestApi: ReturnType<typeof togglePrimitive.create>["api"] | undefined;

    function Test({ checked }: { checked: boolean }) {
      const { api, state } = usePrimitive(togglePrimitive, {
        checked,
        onCheckedChange,
      });

      latestApi = api;
      seenDuringRender.push(state.checked);

      return <div data-checked={state.checked} />;
    }

    const { rerender } = render(<Test checked={false} />);
    expect(seenDuringRender).toEqual([false]);

    act(() => {
      latestApi!.setChecked(true);
    });

    expect(onCheckedChange).toHaveBeenCalledTimes(1);
    expect(onCheckedChange).toHaveBeenCalledWith(true);

    rerender(<Test checked={true} />);
    expect(seenDuringRender).toEqual([false, true]);
  });

  it("reflects controlled prop changes on the same render when using a selector", () => {
    const seen: boolean[] = [];

    function Test({ checked }: { checked: boolean }) {
      const { state } = usePrimitive(togglePrimitive, { checked }, (s) => s.checked);
      seen.push(state);
      return <div data-checked={state} />;
    }

    const { rerender } = render(<Test checked={false} />);
    expect(seen).toEqual([false]);

    rerender(<Test checked={true} />);
    expect(seen).toEqual([false, true]);
  });

  it("does not re-render when unsubscribed state changes via selector", () => {
    let renderCount = 0;
    let latestApi: ReturnType<typeof multiPrimitive.create>["api"] | undefined;
    let latestChecked = false;

    function Test() {
      renderCount += 1;

      const { api, state } = usePrimitive(
        multiPrimitive,
        { defaultChecked: false, defaultValue: "a" },
        (s) => s.checked,
      );

      latestApi = api;
      latestChecked = state;
      return <div data-checked={state} />;
    }

    render(<Test />);
    expect(renderCount).toBe(1);
    expect(latestChecked).toBe(false);

    act(() => {
      latestApi!.select("b");
    });

    expect(renderCount).toBe(1);
    expect(latestChecked).toBe(false);

    act(() => {
      latestApi!.toggle();
    });

    expect(renderCount).toBe(2);
    expect(latestChecked).toBe(true);
  });

  it("delivers both values in order for two controlled changes in the same tick", () => {
    const received: boolean[] = [];
    let latestApi: ReturnType<typeof togglePrimitive.create>["api"] | undefined;

    function Test({ checked }: { checked: boolean }) {
      const { api } = usePrimitive(togglePrimitive, {
        checked,
        onCheckedChange: (next) => {
          received.push(next);
        },
      });

      latestApi = api;
      return null;
    }

    render(<Test checked={false} />);

    act(() => {
      latestApi!.toggle();
      latestApi!.toggle();
    });

    expect(received).toEqual([true, false]);
  });

  it("keeps the value set inside an uncontrolled change callback", () => {
    const received: boolean[] = [];
    let latestApi: ReturnType<typeof togglePrimitive.create>["api"] | undefined;
    let latestChecked = false;
    let renderCount = 0;

    function Test() {
      const { api, state } = usePrimitive(togglePrimitive, {
        defaultChecked: false,
        onCheckedChange: (next) => {
          received.push(next);
          if (next) latestApi!.setChecked(false);
        },
      });

      latestApi = api;
      latestChecked = state.checked;
      renderCount += 1;
      return null;
    }

    render(<Test />);

    act(() => {
      latestApi!.toggle();
    });

    expect(received).toEqual([true, false]);
    expect(latestChecked).toBe(false);
    expect(renderCount).toBe(2);
  });

  it("exposes a new controlled value to child layout effects in the same commit", () => {
    const received: boolean[] = [];
    let setParentChecked: ((checked: boolean) => void) | undefined;

    function Child({
      instance,
      checked,
    }: {
      instance: ReturnType<typeof togglePrimitive.create>;
      checked: boolean;
    }) {
      useLayoutEffect(() => {
        if (checked) instance.api.setChecked(!instance.get().checked);
      }, [instance, checked]);

      return null;
    }

    function Test() {
      const [checked, setChecked] = useState(false);
      setParentChecked = setChecked;

      const { instance } = usePrimitive(togglePrimitive, {
        checked,
        onCheckedChange: (next) => {
          received.push(next);
        },
      });

      return <Child instance={instance} checked={checked} />;
    }

    render(<Test />);

    act(() => {
      setParentChecked!(true);
    });

    expect(received).toEqual([false]);
  });
});

describe("usePrimitiveSelector and useSlotState", () => {
  it("re-renders only the subscribed child part for keyed slots", () => {
    type Instance = ReturnType<typeof multiPrimitive.create>;
    const InstanceContext = createContext<Instance | null>(null);

    const renders = { a: 0, b: 0, checked: 0 };
    let latestApi: Instance["api"] | undefined;

    function Item({ itemKey }: { itemKey: "a" | "b" }) {
      renders[itemKey] += 1;
      const instance = useContext(InstanceContext)!;
      const slot = useSlotState(multiPrimitive, "item", instance, itemKey);
      return <div data-selected={slot.selected} />;
    }

    function CheckedBadge() {
      renders.checked += 1;
      const instance = useContext(InstanceContext)!;
      const checked = usePrimitiveSelector(instance, (s) => s.checked);
      return <div data-checked={checked} />;
    }

    function Root() {
      const { instance, api } = usePrimitive(
        multiPrimitive,
        { defaultChecked: false, defaultValue: "a" },
        () => null,
      );

      latestApi = api;

      return (
        <InstanceContext.Provider value={instance}>
          <Item itemKey="a" />
          <Item itemKey="b" />
          <CheckedBadge />
        </InstanceContext.Provider>
      );
    }

    render(<Root />);
    expect(renders).toEqual({ a: 1, b: 1, checked: 1 });

    act(() => {
      latestApi!.select("b");
    });

    expect(renders).toEqual({ a: 2, b: 2, checked: 1 });

    act(() => {
      latestApi!.toggle();
    });

    expect(renders).toEqual({ a: 2, b: 2, checked: 2 });
  });

  it("preserves referential stability when usePrimitive selector satisfies isEqual", () => {
    const snapshots: Array<{ checked: boolean }> = [];
    let latestApi: ReturnType<typeof multiPrimitive.create>["api"] | undefined;

    function Test({ tick }: { tick: number }) {
      const { api, state } = usePrimitive(
        multiPrimitive,
        { defaultChecked: false, defaultValue: "a" },
        (s) => ({ checked: s.checked }),
        (a, b) => a.checked === b.checked,
      );

      latestApi = api;
      snapshots.push(state);
      return <div data-tick={tick} data-checked={state.checked} />;
    }

    const { rerender } = render(<Test tick={0} />);
    rerender(<Test tick={1} />);

    expect(snapshots).toHaveLength(2);
    expect(snapshots[0]).toBe(snapshots[1]);

    act(() => {
      latestApi!.toggle();
    });

    expect(snapshots).toHaveLength(3);
    expect(snapshots[2]).toEqual({ checked: true });
    expect(snapshots[2]).not.toBe(snapshots[1]);
  });

  it("notifies memo children on external and round-trip controlled updates", () => {
    type Instance = ReturnType<typeof togglePrimitive.create>;
    const InstanceContext = createContext<Instance | null>(null);

    const childValues: boolean[] = [];
    const slotValues: boolean[] = [];
    let latestApi: Instance["api"] | undefined;

    const MemoChild = memo(function MemoChild() {
      const instance = useContext(InstanceContext)!;
      const checked = usePrimitiveSelector(instance, (s) => s.checked);
      const slot = useSlotState(togglePrimitive, "root", instance);
      childValues.push(checked);
      slotValues.push(slot.checked);
      return <div data-checked={checked} />;
    });

    function ControlledHost({ externalChecked }: { externalChecked?: boolean }) {
      const [internalChecked, setInternalChecked] = useState(false);
      const checked = externalChecked ?? internalChecked;

      const { instance, api } = usePrimitive(togglePrimitive, {
        checked,
        onCheckedChange: setInternalChecked,
      });

      latestApi = api;

      return (
        <InstanceContext.Provider value={instance}>
          <MemoChild />
        </InstanceContext.Provider>
      );
    }

    const { rerender } = render(<ControlledHost />);
    expect(childValues).toEqual([false]);
    expect(slotValues).toEqual([false]);

    act(() => {
      latestApi!.toggle();
    });

    expect(childValues).toEqual([false, true]);
    expect(slotValues).toEqual([false, true]);

    rerender(<ControlledHost externalChecked={false} />);
    expect(childValues).toEqual([false, true, false]);
    expect(slotValues).toEqual([false, true, false]);
  });

  it("notifies memo slot subscribers when a non-controlled option changes", () => {
    type Instance = ReturnType<typeof togglePrimitive.create>;
    const InstanceContext = createContext<Instance | null>(null);

    const disabledValues: boolean[] = [];

    const MemoSlot = memo(function MemoSlot() {
      const instance = useContext(InstanceContext)!;
      const slot = useSlotState(togglePrimitive, "root", instance);
      disabledValues.push(slot.disabled);
      return <div data-disabled={slot.disabled} />;
    });

    function Host({ disabled }: { disabled: boolean }) {
      const { instance } = usePrimitive(togglePrimitive, { defaultChecked: false, disabled });

      return (
        <InstanceContext.Provider value={instance}>
          <MemoSlot />
        </InstanceContext.Provider>
      );
    }

    const { rerender } = render(<Host disabled={false} />);
    expect(disabledValues).toEqual([false]);

    rerender(<Host disabled={true} />);
    expect(disabledValues).toEqual([false, true]);
  });

  it("does not re-render memo slot subscribers when parent re-renders with a new inline callback", () => {
    type Instance = ReturnType<typeof togglePrimitive.create>;
    const InstanceContext = createContext<Instance | null>(null);

    let slotRenders = 0;

    const MemoSlot = memo(function MemoSlot() {
      slotRenders += 1;
      const instance = useContext(InstanceContext)!;
      const slot = useSlotState(togglePrimitive, "root", instance);
      return <div data-disabled={slot.disabled} />;
    });

    function Host({ tick }: { tick: number }) {
      const { instance } = usePrimitive(togglePrimitive, {
        defaultChecked: false,
        disabled: false,
        onCheckedChange: () => {
          void tick;
        },
      });

      return (
        <InstanceContext.Provider value={instance}>
          <MemoSlot />
        </InstanceContext.Provider>
      );
    }

    const { rerender } = render(<Host tick={0} />);
    expect(slotRenders).toBe(1);

    rerender(<Host tick={1} />);
    expect(slotRenders).toBe(1);
  });

  it("reverts a rejected controlled change synchronously on layout sync during a discrete event", async () => {
    function Test() {
      const [count, setCount] = useState(0);

      const { api, state } = usePrimitive(togglePrimitive, {
        checked: false,
        onCheckedChange: () => {
          setCount((prev) => prev + 1);
        },
      });

      return (
        <button
          type="button"
          data-count={count}
          data-checked={String(state.checked)}
          onClick={() => api.toggle()}
        >
          toggle
        </button>
      );
    }

    const { getByRole } = render(<Test />);
    const button = getByRole("button");
    expect(button.getAttribute("data-checked")).toBe("false");

    const prevActEnv = Reflect.get(globalThis, "IS_REACT_ACT_ENVIRONMENT");
    Reflect.set(globalThis, "IS_REACT_ACT_ENVIRONMENT", false);

    try {
      button.click();
      await Promise.resolve();
      expect(button.getAttribute("data-count")).toBe("1");
      expect(button.getAttribute("data-checked")).toBe("false");
    } finally {
      Reflect.set(globalThis, "IS_REACT_ACT_ENVIRONMENT", prevActEnv);
    }
  });
});
