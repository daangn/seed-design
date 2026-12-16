import { describe, expect, it, mock } from "bun:test";
import { definePrimitive } from "./definePrimitive";

interface Options {
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
}

const disclosure = definePrimitive({
  name: "disclosure",
  state: (options: Options) => ({ open: options.open ?? options.defaultOpen ?? false, epoch: 0 }),
  controlled: (options) => (options.open === undefined ? {} : { open: options.open }),
  callbacks: { open: (options) => options.onOpenChange },
  derive: (previous, next) =>
    !previous.open && next.open ? { epoch: previous.epoch + 1 } : undefined,
  api: (context) => ({
    setOpen: (open: boolean) => context.change("open", open),
    toggle: () => context.change("open", !context.get().open),
  }),
  slots: {},
});

describe("definePrimitive", () => {
  it("reports a controlled change without notifying synchronously and reverts after microtask if parent ignores it", async () => {
    const onOpenChange = mock(() => {});
    const instance = disclosure.create({ open: false, onOpenChange });
    const listener = mock(() => {});
    instance.subscribe(listener);

    expect(instance.api.setOpen(true)).toBe(true);
    expect(onOpenChange).toHaveBeenCalledWith(true);
    expect(instance.get().open).toBe(true);
    expect(listener).not.toHaveBeenCalled();

    expect(instance.api.setOpen(true)).toBe(false);
    expect(onOpenChange).toHaveBeenCalledTimes(1);

    await Promise.resolve();
    expect(instance.get().open).toBe(false);
    expect(instance.version()).toBe(1);
    expect(listener).toHaveBeenCalledTimes(1);
  });

  it("lets consecutive controlled toggles in the same tick see the pending value", async () => {
    const calls: boolean[] = [];

    const instance = disclosure.create({
      open: false,
      onOpenChange: (next) => calls.push(next),
    });

    const listener = mock(() => {});
    instance.subscribe(listener);

    expect(instance.api.toggle()).toBe(true);
    expect(instance.api.toggle()).toBe(true);
    expect(calls).toEqual([true, false]);
    expect(instance.get().open).toBe(false);
    expect(listener).not.toHaveBeenCalled();

    await Promise.resolve();
    expect(instance.get().open).toBe(false);
    expect(instance.version()).toBe(0);
    expect(listener).not.toHaveBeenCalled();
  });

  it("clears pending quietly on syncControlled when parent accepts the change", async () => {
    const onOpenChange = mock(() => {});
    const instance = disclosure.create({ open: false, onOpenChange });
    const listener = mock(() => {});
    instance.subscribe(listener);

    expect(instance.api.toggle()).toBe(true);
    expect(instance.get()).toEqual({ open: true, epoch: 1 });
    expect(listener).not.toHaveBeenCalled();

    instance.setOptions({ open: true, onOpenChange });
    expect(listener).not.toHaveBeenCalled();

    instance.syncControlled();
    expect(instance.get()).toEqual({ open: true, epoch: 1 });
    expect(instance.version()).toBe(1);
    expect(listener).toHaveBeenCalledTimes(1);

    await Promise.resolve();
    expect(instance.version()).toBe(1);
    expect(listener).toHaveBeenCalledTimes(1);
  });

  it("notifies once on syncControlled when parent rejects the pending change before microtask", async () => {
    const onOpenChange = mock(() => {});
    const instance = disclosure.create({ open: false, onOpenChange });
    const listener = mock(() => {});
    instance.subscribe(listener);

    expect(instance.api.toggle()).toBe(true);
    expect(instance.get().open).toBe(true);

    instance.setOptions({ open: false, onOpenChange });
    expect(listener).not.toHaveBeenCalled();

    instance.syncControlled();
    expect(instance.get().open).toBe(false);
    expect(instance.version()).toBe(1);
    expect(listener).toHaveBeenCalledTimes(1);

    await Promise.resolve();
    expect(instance.version()).toBe(1);
    expect(listener).toHaveBeenCalledTimes(1);
  });

  it("drops controlled pending on setOptions so a parent render with rejected value reads the controlled prop", async () => {
    const onOpenChange = mock(() => {});
    const instance = disclosure.create({ open: false, onOpenChange });
    const listener = mock(() => {});
    instance.subscribe(listener);

    expect(instance.api.toggle()).toBe(true);
    expect(instance.get().open).toBe(true);

    // Parent re-renders with the rejected controlled value (e.g. alongside another prop change).
    instance.setOptions({ open: false, onOpenChange });
    expect(instance.resolve({ open: false, onOpenChange }).open).toBe(false);
    expect(instance.get().open).toBe(false);
    expect(listener).not.toHaveBeenCalled();

    instance.syncControlled();
    expect(instance.get().open).toBe(false);
    expect(listener).toHaveBeenCalledTimes(1);

    await Promise.resolve();
    expect(listener).toHaveBeenCalledTimes(1);
  });

  it("resolves new options from their controlled values, ignoring the current options' pending", () => {
    const onOpenChange = mock(() => {});
    const options = { open: false, onOpenChange };
    const instance = disclosure.create(options);

    expect(instance.api.toggle()).toBe(true);
    expect(instance.resolve(options).open).toBe(true);
    expect(instance.resolve({ open: false, onOpenChange }).open).toBe(false);
    expect(instance.resolve({ open: true, onOpenChange })).toEqual({ open: true, epoch: 1 });
  });

  it("lets a parent microtask scheduled inside the callback sync before pending flushes", async () => {
    const listener = mock(() => {});

    const instance = disclosure.create({
      open: false,
      onOpenChange: (next) => {
        Promise.resolve().then(() => {
          instance.setOptions({ open: next });
          instance.syncControlled();
        });
      },
    });

    instance.subscribe(listener);

    expect(instance.api.toggle()).toBe(true);
    expect(instance.get()).toEqual({ open: true, epoch: 1 });

    await Promise.resolve();
    await Promise.resolve();
    expect(instance.get()).toEqual({ open: true, epoch: 1 });
    expect(instance.version()).toBe(1);
    expect(listener).toHaveBeenCalledTimes(1);
  });

  it("keeps the value set inside an uncontrolled change callback", () => {
    const calls: boolean[] = [];
    const listener = mock(() => {});

    const instance = disclosure.create({
      onOpenChange: (next) => {
        calls.push(next);
        if (next) instance.api.setOpen(false);
      },
    });

    instance.subscribe(listener);

    expect(instance.api.setOpen(true)).toBe(true);
    expect(calls).toEqual([true, false]);
    expect(instance.get()).toEqual({ open: false, epoch: 1 });
    expect(listener).toHaveBeenCalledTimes(2);
  });

  it("stores an uncontrolled change before its callback reads state", () => {
    let observed: boolean | undefined;

    const instance = disclosure.create({
      onOpenChange: () => {
        observed = instance.get().open;
      },
    });

    instance.api.setOpen(true);
    expect(observed).toBe(true);
  });

  it("derives state from an uncontrolled change", () => {
    const instance = disclosure.create({});

    instance.api.setOpen(true);

    expect(instance.get()).toEqual({ open: true, epoch: 1 });
    expect(instance.version()).toBe(1);
  });

  it("derives from a controlled transition on read and writes it only on sync", () => {
    const instance = disclosure.create({ open: false });

    instance.setOptions({ open: true });
    expect(instance.resolve({ open: true })).toEqual({ open: true, epoch: 1 });
    expect(instance.version()).toBe(0);

    instance.syncControlled();
    expect(instance.version()).toBe(1);
    expect(instance.get()).toEqual({ open: true, epoch: 1 });

    instance.syncControlled();
    expect(instance.get().epoch).toBe(1);
  });

  it("notifies on syncControlled when a controlled value changes without derive", () => {
    const plain = definePrimitive<
      { checked?: boolean; disabled?: boolean; onCheckedChange?: (v: boolean) => void },
      { checked: boolean },
      { setChecked: (v: boolean) => boolean },
      {}
    >({
      name: "plain",
      state: (options) => ({ checked: options.checked ?? false }),
      controlled: (options) => (options.checked !== undefined ? { checked: options.checked } : {}),
      callbacks: { checked: (options) => options.onCheckedChange },
      api: ({ change }) => ({ setChecked: (v) => change("checked", v) }),
      slots: {},
    });

    const instance = plain.create({ checked: false, disabled: false });
    let notified = 0;

    instance.subscribe(() => {
      notified += 1;
    });

    instance.setOptions({ checked: true, disabled: false });
    instance.syncControlled();

    expect(notified).toBe(1);
    expect(instance.get()).toEqual({ checked: true });
  });

  it("notifies on non-controlled option changes but ignores inline callback identity changes", () => {
    const plain = definePrimitive<
      { disabled?: boolean; onChange?: (v: boolean) => void },
      { checked: boolean },
      {},
      {}
    >({
      name: "plain-options",
      state: () => ({ checked: false }),
      api: () => ({}),
      slots: {},
    });

    const instance = plain.create({ disabled: false, onChange: () => {} });
    let notified = 0;

    instance.subscribe(() => {
      notified += 1;
    });

    instance.setOptions({ disabled: false, onChange: () => {} });
    instance.syncControlled();
    expect(notified).toBe(0);

    instance.setOptions({ disabled: true, onChange: () => {} });
    instance.syncControlled();
    expect(notified).toBe(1);
  });

  describe("when the change callback throws", () => {
    const boom = new Error("boom");

    it("uncontrolled: rethrows, restores the previous state with a notify, and lets a retry call back again", () => {
      let shouldThrow = true;

      const onOpenChange = mock(() => {
        if (shouldThrow) throw boom;
      });

      const instance = disclosure.create({ defaultOpen: false, onOpenChange });
      const listener = mock(() => {});
      instance.subscribe(listener);

      expect(() => instance.api.setOpen(true)).toThrow(boom);
      expect(instance.get()).toEqual({ open: false, epoch: 0 });
      expect(listener).toHaveBeenCalledTimes(2);

      shouldThrow = false;
      expect(instance.api.setOpen(true)).toBe(true);
      expect(onOpenChange).toHaveBeenCalledTimes(2);
      expect(instance.get()).toEqual({ open: true, epoch: 1 });
    });

    it("controlled: rethrows, drops the pending value at once, and lets a retry call back again", async () => {
      let shouldThrow = true;

      const onOpenChange = mock(() => {
        if (shouldThrow) throw boom;
      });

      const instance = disclosure.create({ open: false, onOpenChange });
      const listener = mock(() => {});
      instance.subscribe(listener);

      expect(() => instance.api.setOpen(true)).toThrow(boom);
      expect(instance.get().open).toBe(false);

      await Promise.resolve();
      expect(instance.get().open).toBe(false);
      expect(listener).not.toHaveBeenCalled();

      shouldThrow = false;
      expect(instance.api.setOpen(true)).toBe(true);
      expect(onOpenChange).toHaveBeenCalledTimes(2);
    });

    it("cancels a change made inside the callback before it throws", () => {
      const calls: boolean[] = [];
      let api: { setOpen: (open: boolean) => boolean } | undefined;

      const instance = disclosure.create({
        defaultOpen: false,
        onOpenChange: (next) => {
          calls.push(next);
          if (!next) return;
          api?.setOpen(false);
          throw boom;
        },
      });

      api = instance.api;

      expect(() => instance.api.setOpen(true)).toThrow(boom);
      expect(calls).toEqual([true, false]);
      expect(instance.get()).toEqual({ open: false, epoch: 0 });
    });
  });
});
