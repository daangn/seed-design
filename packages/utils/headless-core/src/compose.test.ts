import { describe, expect, it, mock } from "bun:test";
import {
  createChoice,
  createPresence,
  createSelection,
  createToggle,
  createValue,
  dismissGuard,
} from "./behaviors";
import { primitive } from "./compose";

interface DisclosureOptions {
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean, details?: { reason?: "trigger" | "interactOutside" }) => void;
  disabled?: boolean;
  closeOnInteractOutside?: boolean;
}

const disclosure = primitive<DisclosureOptions>("disclosure")
  .use(
    createToggle("open", {
      locked: (options) => options.disabled ?? false,
      guard: dismissGuard({ outside: (options) => options.closeOnInteractOutside ?? true }),
      toggleDetails: { reason: "trigger" },
    }),
  )
  .define({
    api: ({ open }) => ({ setOpen: open.set, toggle: open.toggle }),
    slots: { trigger: (state) => ({ open: state.open }) },
  });

describe("primitive builder", () => {
  it("compiles behaviors into one controlled store", async () => {
    const onOpenChange = mock(() => {});
    const instance = disclosure.create({ open: false, onOpenChange });

    expect(instance.api.toggle()).toBe(true);
    expect(onOpenChange).toHaveBeenCalledWith(true, { reason: "trigger" });
    expect(instance.get().open).toBe(true);
    expect(instance.version()).toBe(0);

    await Promise.resolve();
    expect(instance.get().open).toBe(false);

    expect(disclosure.definition.slots.trigger(instance.get())).toEqual({
      open: false,
    });
  });

  it("extends the same store with presence", () => {
    const lynx = disclosure
      .extend<{ label?: string }>("lynx-disclosure")
      .use(createPresence("open"))
      .define({
        api: ({ presence, base }) => ({ unmount: presence.unmount, close: base.setOpen }),
      });

    const instance = lynx.create({ open: false, label: "a" });

    instance.setOptions({ open: true });

    expect(instance.resolve({ open: true })).toEqual({
      open: true,
      mounted: true,
      phase: "entering",
      openEpoch: 1,
    });

    expect(instance.version()).toBe(0);
    instance.syncControlled();
    expect(instance.version()).toBe(1);
    expect(instance.api.unmount()).toBe(false);

    instance.setOptions({ open: false });
    instance.syncControlled();
    expect(instance.get().mounted).toBe(true);
    expect(instance.api.unmount()).toBe(true);
    expect(instance.get().mounted).toBe(false);
    expect(typeof instance.api.toggle).toBe("function");
    expect(lynx.definition.name).toBe("lynx-disclosure");
    expect(Object.keys(lynx.definition.slots)).toEqual(["trigger"]);
  });

  it("snapshots uses.base per extend layer so chained extensions do not recurse", () => {
    const base = primitive<{}>("counter").define({
      api: () => ({ read: (): number => 1 }),
    });

    const first = base.extend().define({
      api: ({ base: prev }) => ({ read: () => prev.read() + 10 }),
    });

    const second = first.extend().define({
      api: ({ base: prev }) => ({ read: () => prev.read() + 100 }),
    });

    expect(second.create({}).api.read()).toBe(111);
  });

  it("rejects duplicate keys, missing requirements and unconventional options at compile time", () => {
    const build = () => {
      // @ts-expect-error duplicate state key "open"
      disclosure.extend().use(createToggle("open"));
      // @ts-expect-error missing required state key "expanded"
      disclosure.extend().use(createPresence("expanded"));
      const radio = primitive<{ selected?: string; onSelect?: (value: string) => void }>("radio");
      // @ts-expect-error missing conventional option "onSelectedChange"
      radio.use(createChoice("selected"));

      disclosure.extend().define({
        // @ts-expect-error invalid reason for "open" details
        api: (_uses, context) => ({ close: () => context.change("open", false, { reason: "x" }) }),
      });
    };

    expect(build).toBeFunction();
  });
});

describe("behaviors", () => {
  it("createToggle: locked blocks only the user path, guard blocks both", () => {
    const disabled = disclosure.create({ disabled: true });
    expect(disabled.api.toggle()).toBe(false);
    expect(disabled.api.setOpen(true)).toBe(true);
    expect(disabled.get().open).toBe(true);

    const pinned = disclosure.create({ defaultOpen: true, closeOnInteractOutside: false });
    expect(pinned.api.setOpen(false, { reason: "interactOutside" })).toBe(false);
    expect(pinned.api.setOpen(false)).toBe(true);
  });

  it("createValue reads options through explicit accessors", async () => {
    interface Options {
      amount?: number | null;
      initial?: number;
      onAmount?: (amount: number) => void;
    }

    const onAmount = mock(() => {});

    const quantity = primitive<Options>("quantity")
      .use(
        createValue("amount", {
          fallback: 0,
          value: (options) => options.amount ?? undefined,
          defaultValue: (options) => options.initial,
          onChange: (options) => options.onAmount,
        }),
      )
      .define({ api: ({ amount }) => amount });

    const instance = quantity.create({ initial: 3, onAmount });
    expect(instance.get().amount).toBe(3);
    expect(instance.api.set(3)).toBe(false);
    expect(instance.api.set(4)).toBe(true);
    expect(onAmount).toHaveBeenCalledWith(4);
    expect(instance.get().amount).toBe(4);

    const controlled = quantity.create({ amount: 1, onAmount });
    controlled.api.set(2);
    expect(controlled.get().amount).toBe(2);
    await Promise.resolve();
    expect(controlled.get().amount).toBe(1);
  });

  it("createChoice keeps a scalar and does not deselect by default", () => {
    interface Options {
      value?: string;
      defaultValue?: string;
      onValueChange?: (value: string | undefined) => void;
      deselectable?: boolean;
    }

    const tabs = primitive<Options>("tabs")
      .use(createChoice("value", { deselectable: (options) => options.deselectable ?? false }))
      .define({ api: ({ value }) => value });

    const instance = tabs.create({});
    expect(instance.api.toggle("a")).toBe(true);
    expect(instance.get().value).toBe("a");
    expect(instance.api.toggle("a")).toBe(false);
    expect(instance.api.select("b")).toBe(true);
    expect(instance.api.has("b")).toBe(true);

    const clearable = tabs.create({ defaultValue: "a", deselectable: true });
    expect(clearable.api.toggle("a")).toBe(true);
    expect(clearable.get().value).toBeUndefined();
  });

  it("createSelection keeps one item unless multiple", () => {
    interface Options {
      values?: string[];
      defaultValues?: string[];
      onValuesChange?: (values: string[]) => void;
      multiple?: boolean;
    }

    const list = primitive<Options>("list")
      .use(createSelection("values", { multiple: (options) => options.multiple ?? false }))
      .define({ api: ({ values }) => values });

    const single = list.create({ defaultValues: ["a", "b"] });
    expect(single.api.keys()).toEqual(["a"]);
    expect(single.api.has("b")).toBe(false);
    single.api.toggle("c");
    expect(single.get().values).toEqual(["c"]);
    single.api.toggle("c");
    expect(single.get().values).toEqual([]);

    const multiple = list.create({ multiple: true, defaultValues: ["a"] });
    multiple.api.select("b");
    expect(multiple.get().values).toEqual(["a", "b"]);
    multiple.api.deselect("a");
    expect(multiple.get().values).toEqual(["b"]);
  });

  it("dismissGuard blocks only the configured close reasons", () => {
    const guard = dismissGuard<{ outside: boolean; escape: boolean }>({
      outside: (options) => options.outside,
      escape: (options) => options.escape,
    });

    const strict = { outside: false, escape: false };

    expect(guard(true, { reason: "interactOutside" }, strict)).toBe(true);
    expect(guard(false, { reason: "interactOutside" }, strict)).toBe(false);
    expect(guard(false, { reason: "focusOut" }, strict)).toBe(false);
    expect(guard(false, { reason: "escapeKeyDown" }, strict)).toBe(false);
    expect(guard(false, { reason: "trigger" }, strict)).toBe(true);
    expect(guard(false, undefined, strict)).toBe(true);
    expect(guard(false, { reason: "escapeKeyDown" }, { outside: false, escape: true })).toBe(true);
  });
});
