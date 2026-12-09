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

    // 같은 tick에서 같은 값으로 다시 요청하면 무시한다.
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
});
