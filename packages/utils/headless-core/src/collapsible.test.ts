import { describe, expect, it, mock } from "bun:test";
import { createPresence } from "./behaviors";
import { collapsiblePrimitive } from "./collapsible";

const flush = () => Promise.resolve();

describe("collapsiblePrimitive", () => {
  it("toggle is a no-op while disabled, setOpen is not", () => {
    const onOpenChange = mock(() => {});
    const instance = collapsiblePrimitive.create({ disabled: true, onOpenChange });

    expect(instance.api.toggle()).toBe(false);
    expect(instance.get().open).toBe(false);
    expect(onOpenChange).not.toHaveBeenCalled();

    expect(instance.api.setOpen(true)).toBe(true);
    expect(onOpenChange).toHaveBeenCalledWith(true);
    expect(instance.get().open).toBe(true);
  });

  it("toggles uncontrolled open state", () => {
    const onOpenChange = mock(() => {});
    const instance = collapsiblePrimitive.create({ defaultOpen: true, onOpenChange });

    expect(instance.api.toggle()).toBe(true);
    expect(instance.get().open).toBe(false);
    expect(onOpenChange).toHaveBeenLastCalledWith(false);

    expect(instance.api.toggle()).toBe(true);
    expect(instance.get().open).toBe(true);
    expect(onOpenChange).toHaveBeenLastCalledWith(true);
  });

  it("does not report a change when setOpen keeps the current value", () => {
    const onOpenChange = mock(() => {});
    const instance = collapsiblePrimitive.create({ onOpenChange });

    expect(instance.api.setOpen(false)).toBe(false);
    expect(onOpenChange).not.toHaveBeenCalled();
  });

  it("reads the latest pending value for consecutive controlled toggles", async () => {
    const onOpenChange = mock((_open: boolean) => {});
    const instance = collapsiblePrimitive.create({ open: false, onOpenChange });

    instance.api.toggle();
    instance.api.toggle();

    expect(onOpenChange.mock.calls).toEqual([[true], [false]]);
    await flush();
    expect(instance.get().open).toBe(false);
  });

  it("exposes open and disabled to every slot", () => {
    const instance = collapsiblePrimitive.create({ defaultOpen: true, disabled: true });
    const { slots } = collapsiblePrimitive.definition;

    for (const slot of [slots.root, slots.trigger, slots.content]) {
      expect(slot(instance.get(), instance.options())).toEqual({ open: true, disabled: true });
    }
  });

  describe("with presence", () => {
    const presencePrimitive = collapsiblePrimitive
      .extend("collapsible-presence")
      .use(createPresence("open"))
      .define({ api: ({ presence }) => ({ settle: presence.settle }) });

    it("stays mounted while leaving until the exit settles", () => {
      const instance = presencePrimitive.create({ defaultOpen: true });

      instance.api.toggle();
      expect(instance.get()).toMatchObject({ open: false, mounted: true, phase: "leaving" });

      expect(instance.api.settle(instance.get().openEpoch)).toBe(true);
      expect(instance.get()).toMatchObject({ mounted: false, phase: "left" });
    });

    it("ignores a settle from an earlier open after reopening", () => {
      const instance = presencePrimitive.create({});

      instance.api.toggle();
      const firstEpoch = instance.get().openEpoch;
      instance.api.toggle();
      instance.api.toggle();

      expect(instance.api.settle(firstEpoch)).toBe(false);
      expect(instance.get()).toMatchObject({ open: true, mounted: true, phase: "entering" });
    });
  });
});
