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
  api: (context) => ({ setOpen: (open: boolean) => context.change("open", open) }),
  slots: {},
});

describe("definePrimitive", () => {
  it("reports a controlled change without writing it", () => {
    const onOpenChange = mock(() => {});
    const instance = disclosure.create({ open: false, onOpenChange });
    const listener = mock(() => {});
    instance.subscribe(listener);

    expect(instance.api.setOpen(true)).toBe(true);
    expect(onOpenChange).toHaveBeenCalledWith(true);
    expect(instance.get().open).toBe(false);
    expect(listener).not.toHaveBeenCalled();

    expect(instance.api.setOpen(false)).toBe(false);
    expect(onOpenChange).toHaveBeenCalledTimes(1);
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
