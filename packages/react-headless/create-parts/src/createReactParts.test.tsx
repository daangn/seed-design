import { createChoice, createToggle, primitive } from "@seed-design/headless-core";
import { act, fireEvent, render } from "@testing-library/react";
import { describe, expect, it, mock } from "bun:test";
import { createContext, memo, useContext, useLayoutEffect, useState } from "react";
import { createReactParts } from "./createReactParts";

interface ToggleOptions {
  checked?: boolean;
  defaultChecked?: boolean;
  onCheckedChange?: (checked: boolean) => void;
  disabled?: boolean;
}

const togglePrimitive = primitive<ToggleOptions>("test-toggle")
  .use(createToggle("checked", { locked: (options) => options.disabled ?? false }))
  .define({
    api: ({ checked }) => ({ toggle: checked.toggle, setChecked: checked.set }),
    slots: {
      root: (state, options) => ({ checked: state.checked, disabled: options.disabled ?? false }),
      control: (state) => ({ checked: state.checked }),
    },
  });

const toggleParts = createReactParts(togglePrimitive, {
  root: {
    attrs: (state, { api }) => ({
      "data-checked": String(state.checked),
      "data-disabled": String(state.disabled),
      onClick: () => api.toggle(),
    }),
  },
  thumb: { slot: "control", attrs: (state) => ({ "data-checked": String(state.checked) }) },
});

interface ChoiceOptions {
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string | undefined) => void;
}

const choicePrimitive = primitive<ChoiceOptions>("test-choice")
  .use(createChoice("value"))
  .define({
    api: ({ value }) => ({ select: value.select }),
    slots: { item: (state, _options, key) => ({ selected: state.value === key }) },
  });

const choiceParts = createReactParts(choicePrimitive, {
  item: {
    attrs: (state, { api, key }) => ({
      "data-selected": String(state.selected),
      onClick: () => api.select(key),
    }),
  },
});

interface MultiOptions {
  checked?: boolean;
  defaultChecked?: boolean;
  onCheckedChange?: (checked: boolean) => void;
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string | undefined) => void;
}

const multiPrimitive = primitive<MultiOptions>("test-multi")
  .use(createToggle("checked"))
  .use(createChoice("value"))
  .define({
    api: ({ checked, value }) => ({ toggle: checked.toggle, select: value.select }),
    slots: { item: (state, _options, key) => ({ selected: state.value === key }) },
  });

const multiParts = createReactParts(multiPrimitive, {});

describe("createReactParts types", () => {
  it("types each part by the slot it reads", () => {
    function Test() {
      const root = toggleParts.useRoot({});
      const checked: boolean = toggleParts.getPart("thumb", root).state.checked;
      const disabled: boolean = toggleParts.getPart("root", root).state.disabled;
      // @ts-expect-error `thumb` reads the `control` slot, which has no `disabled`.
      void toggleParts.getPart("thumb", root).state.disabled;
      return <div data-checked={checked} data-disabled={disabled} />;
    }

    render(<Test />);
  });

  it("rejects a part that reads no slot of the primitive", () => {
    // A part whose name is not a slot name and that omits `slot` passes the type check.
    expect(() => createReactParts(togglePrimitive, { thumb: { attrs: () => ({}) } })).toThrow();

    expect(() =>
      createReactParts(togglePrimitive, {
        // @ts-expect-error `unknown` is not a slot of the primitive.
        thumb: { slot: "unknown" },
      }),
    ).toThrow();
  });
});

describe("useRoot", () => {
  it("toggles through a handler from attrs in uncontrolled mode", () => {
    const onCheckedChange = mock((_checked: boolean) => {});

    function Test() {
      const root = toggleParts.useRoot({ onCheckedChange });
      const thumb = toggleParts.getPart("thumb", root);

      return (
        <button type="button" {...toggleParts.getPart("root", root).props}>
          <span data-testid="thumb" {...thumb.props} />
        </button>
      );
    }

    const { getByRole, getByTestId } = render(<Test />);
    fireEvent.click(getByRole("button"));

    expect(onCheckedChange).toHaveBeenCalledWith(true);
    expect(getByRole("button").getAttribute("data-checked")).toBe("true");
    expect(getByTestId("thumb").getAttribute("data-checked")).toBe("true");
  });

  it("follows controlled options on the same render", () => {
    function Test({ checked }: { checked: boolean }) {
      const root = toggleParts.useRoot({ checked });
      return <div data-testid="root" {...toggleParts.getPart("root", root).props} />;
    }

    const { getByTestId, rerender } = render(<Test checked={false} />);
    rerender(<Test checked />);

    expect(getByTestId("root").getAttribute("data-checked")).toBe("true");
  });

  it("does not change state while the api rejects the change", () => {
    function Test() {
      const root = toggleParts.useRoot({ disabled: true });
      return <button type="button" {...toggleParts.getPart("root", root).props} />;
    }

    const { getByRole } = render(<Test />);
    fireEvent.click(getByRole("button"));

    expect(getByRole("button").getAttribute("data-checked")).toBe("false");
  });

  it("exposes a new controlled value to child layout effects in the same commit", () => {
    const received: boolean[] = [];
    let setParentChecked: ((checked: boolean) => void) | undefined;
    type Instance = ReturnType<typeof togglePrimitive.create>;

    function Child({ instance, checked }: { instance: Instance; checked: boolean }) {
      useLayoutEffect(() => {
        if (checked) instance.api.setChecked(!instance.get().checked);
      }, [instance, checked]);

      return null;
    }

    function Test() {
      const [checked, setChecked] = useState(false);
      setParentChecked = setChecked;

      const { instance } = toggleParts.useRoot({
        checked,
        onCheckedChange: (next) => received.push(next),
      });

      return <Child instance={instance} checked={checked} />;
    }

    render(<Test />);
    act(() => setParentChecked!(true));

    expect(received).toEqual([false]);
  });

  it("reverts a rejected controlled change on layout sync during a discrete event", async () => {
    function Test() {
      const [count, setCount] = useState(0);

      const root = toggleParts.useRoot({
        checked: false,
        onCheckedChange: () => setCount((previous) => previous + 1),
      });

      return (
        <button type="button" data-count={count} {...toggleParts.getPart("root", root).props} />
      );
    }

    const { getByRole } = render(<Test />);
    const button = getByRole("button");
    const previousActEnvironment = Reflect.get(globalThis, "IS_REACT_ACT_ENVIRONMENT");
    Reflect.set(globalThis, "IS_REACT_ACT_ENVIRONMENT", false);

    try {
      button.click();
      await Promise.resolve();
      expect(button.getAttribute("data-count")).toBe("1");
      expect(button.getAttribute("data-checked")).toBe("false");
    } finally {
      Reflect.set(globalThis, "IS_REACT_ACT_ENVIRONMENT", previousActEnvironment);
    }
  });

  it("calls the change callback synchronously, before the re-render, in uncontrolled mode", () => {
    const events: string[] = [];
    let latestApi: ReturnType<typeof togglePrimitive.create>["api"] | undefined;

    function Test() {
      const { api, state } = toggleParts.useRoot({
        defaultChecked: false,
        onCheckedChange: (next) => events.push(`callback:${next}`),
      });

      latestApi = api;
      events.push(`render:${state.checked}`);
      return null;
    }

    render(<Test />);

    act(() => {
      events.push("before-toggle");
      latestApi!.toggle();
      events.push("after-toggle");
    });

    expect(events).toEqual([
      "render:false",
      "before-toggle",
      "callback:true",
      "after-toggle",
      "render:true",
    ]);
  });

  it("keeps the controlled value until the parent passes the new one", () => {
    const onCheckedChange = mock((_checked: boolean) => {});
    const seen: boolean[] = [];
    let latestApi: ReturnType<typeof togglePrimitive.create>["api"] | undefined;

    function Test({ checked }: { checked: boolean }) {
      const { api, state } = toggleParts.useRoot({ checked, onCheckedChange });
      latestApi = api;
      seen.push(state.checked);
      return null;
    }

    const { rerender } = render(<Test checked={false} />);
    act(() => latestApi!.setChecked(true));

    expect(onCheckedChange).toHaveBeenCalledTimes(1);
    expect(onCheckedChange).toHaveBeenCalledWith(true);
    expect(seen.at(-1)).toBe(false);

    rerender(<Test checked />);
    expect(seen.at(-1)).toBe(true);
  });

  it("delivers both values in order for two controlled changes in the same tick", () => {
    const received: boolean[] = [];
    let latestApi: ReturnType<typeof togglePrimitive.create>["api"] | undefined;

    function Test({ checked }: { checked: boolean }) {
      latestApi = toggleParts.useRoot({
        checked,
        onCheckedChange: (next) => received.push(next),
      }).api;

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
      const { api, state } = toggleParts.useRoot({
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
    act(() => latestApi!.toggle());

    expect(received).toEqual([true, false]);
    expect(latestChecked).toBe(false);
    expect(renderCount).toBe(2);
  });
});

describe("useSelector and useSlotState", () => {
  it("re-renders a selector subscriber only when its selection changes", () => {
    type Instance = ReturnType<typeof multiPrimitive.create>;
    const InstanceContext = createContext<Instance | null>(null);

    let badgeRenders = 0;
    let latestApi: Instance["api"] | undefined;

    const CheckedBadge = memo(function CheckedBadge() {
      badgeRenders += 1;
      const checked = multiParts.useSelector(useContext(InstanceContext)!, (s) => s.checked);
      return <div data-checked={checked} />;
    });

    function Test() {
      const { instance, api } = multiParts.useRoot(
        { defaultChecked: false, defaultValue: "a" },
        { subscribe: false },
      );

      latestApi = api;

      return (
        <InstanceContext.Provider value={instance}>
          <CheckedBadge />
        </InstanceContext.Provider>
      );
    }

    render(<Test />);

    act(() => latestApi!.select("b"));
    expect(badgeRenders).toBe(1);

    act(() => latestApi!.toggle());
    expect(badgeRenders).toBe(2);
  });

  it("keeps the selected reference while isEqual holds", () => {
    type Instance = ReturnType<typeof multiPrimitive.create>;
    const snapshots: Array<{ checked: boolean }> = [];
    let latestApi: Instance["api"] | undefined;

    function Test({ tick }: { tick: number }) {
      const { instance, api } = multiParts.useRoot({ defaultChecked: false, defaultValue: "a" });
      latestApi = api;

      const selected = multiParts.useSelector(
        instance,
        (s) => ({ checked: s.checked }),
        (a, b) => a.checked === b.checked,
      );

      snapshots.push(selected);
      return <div data-tick={tick} />;
    }

    const { rerender } = render(<Test tick={0} />);
    rerender(<Test tick={1} />);
    act(() => latestApi!.select("b"));

    expect(snapshots).toHaveLength(3);
    expect(snapshots[1]).toBe(snapshots[0]);
    expect(snapshots[2]).toBe(snapshots[0]);

    act(() => latestApi!.toggle());
    expect(snapshots.at(-1)).toEqual({ checked: true });
    expect(snapshots.at(-1)).not.toBe(snapshots[0]);
  });

  it("notifies memo subscribers on external and round-trip controlled updates", () => {
    type Instance = ReturnType<typeof togglePrimitive.create>;
    const InstanceContext = createContext<Instance | null>(null);

    const selectedValues: boolean[] = [];
    const slotValues: boolean[] = [];
    let latestApi: Instance["api"] | undefined;

    const MemoChild = memo(function MemoChild() {
      const instance = useContext(InstanceContext)!;
      selectedValues.push(toggleParts.useSelector(instance, (s) => s.checked));
      slotValues.push(toggleParts.useSlotState("root", instance).checked);
      return null;
    });

    function Host({ externalChecked }: { externalChecked?: boolean }) {
      const [internalChecked, setInternalChecked] = useState(false);

      const { instance, api } = toggleParts.useRoot({
        checked: externalChecked ?? internalChecked,
        onCheckedChange: setInternalChecked,
      });

      latestApi = api;

      return (
        <InstanceContext.Provider value={instance}>
          <MemoChild />
        </InstanceContext.Provider>
      );
    }

    const { rerender } = render(<Host />);
    act(() => latestApi!.toggle());
    rerender(<Host externalChecked={false} />);

    expect(selectedValues).toEqual([false, true, false]);
    expect(slotValues).toEqual([false, true, false]);
  });

  it("notifies memo slot subscribers when a non-controlled option changes", () => {
    type Instance = ReturnType<typeof togglePrimitive.create>;
    const InstanceContext = createContext<Instance | null>(null);
    const disabledValues: boolean[] = [];

    const MemoSlot = memo(function MemoSlot() {
      disabledValues.push(toggleParts.useSlotState("root", useContext(InstanceContext)!).disabled);
      return null;
    });

    function Host({ disabled }: { disabled: boolean }) {
      const { instance } = toggleParts.useRoot({ defaultChecked: false, disabled });

      return (
        <InstanceContext.Provider value={instance}>
          <MemoSlot />
        </InstanceContext.Provider>
      );
    }

    const { rerender } = render(<Host disabled={false} />);
    rerender(<Host disabled />);

    expect(disabledValues).toEqual([false, true]);
  });

  it("does not re-render memo slot subscribers for a new inline callback option", () => {
    type Instance = ReturnType<typeof togglePrimitive.create>;
    const InstanceContext = createContext<Instance | null>(null);
    let slotRenders = 0;

    const MemoSlot = memo(function MemoSlot() {
      slotRenders += 1;
      toggleParts.useSlotState("root", useContext(InstanceContext)!);
      return null;
    });

    function Host({ tick }: { tick: number }) {
      const { instance } = toggleParts.useRoot({
        defaultChecked: false,
        onCheckedChange: () => void tick,
      });

      return (
        <InstanceContext.Provider value={instance}>
          <MemoSlot />
        </InstanceContext.Provider>
      );
    }

    const { rerender } = render(<Host tick={0} />);
    rerender(<Host tick={1} />);

    expect(slotRenders).toBe(1);
  });
});

describe("usePart", () => {
  type Instance = ReturnType<typeof choicePrimitive.create>;
  const InstanceContext = createContext<Instance | null>(null);

  const Item = memo(function Item({
    value,
    renders,
  }: {
    value: string;
    renders: Record<string, number>;
  }) {
    renders[value] = (renders[value] ?? 0) + 1;
    const item = choiceParts.usePart("item", useContext(InstanceContext)!, { key: value });
    return <button type="button" data-testid={value} {...item.props} />;
  });

  it("re-renders only the items whose slot state changed under a root that does not subscribe", () => {
    const renders: Record<string, number> = {};
    let rootRenders = 0;

    function Test() {
      rootRenders += 1;
      const { instance } = choiceParts.useRoot({ defaultValue: "a" }, { subscribe: false });

      return (
        <InstanceContext.Provider value={instance}>
          {["a", "b", "c"].map((value) => (
            <Item key={value} value={value} renders={renders} />
          ))}
        </InstanceContext.Provider>
      );
    }

    const { getByTestId } = render(<Test />);
    fireEvent.click(getByTestId("b"));

    expect(getByTestId("a").getAttribute("data-selected")).toBe("false");
    expect(getByTestId("b").getAttribute("data-selected")).toBe("true");
    expect(rootRenders).toBe(1);
    expect(renders).toEqual({ a: 2, b: 2, c: 1 });
  });
});
