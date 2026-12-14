import { describe, expect, it, mock } from "bun:test";
import type { AttachmentEntry } from "./attachment";
import { attachmentDisplayPrimitive, createAttachmentDisplayPrimitive } from "./attachmentDisplay";

const { slots } = attachmentDisplayPrimitive.definition;
const entry = (id: string): AttachmentEntry => ({ id, status: "success" });
const ids = (entries: AttachmentEntry[]) => entries.map((current) => current.id);

describe("attachmentDisplayPrimitive", () => {
  it("appends up to the room left and disables the trigger once full", () => {
    const onEntriesChange = mock((_entries: AttachmentEntry[]) => {});

    const instance = attachmentDisplayPrimitive.create({
      maxEntries: 3,
      defaultEntries: [entry("a")],
      onEntriesChange,
    });

    expect(instance.api.addEntries([entry("b"), entry("c"), entry("d")])).toBe(true);
    expect(ids(instance.get().entries)).toEqual(["a", "b", "c"]);

    expect(slots.root(instance.get(), instance.options())).toMatchObject({
      max: 3,
      count: 3,
      full: true,
      triggerDisabled: true,
    });

    expect(instance.api.addEntries([entry("e")])).toBe(false);
    expect(instance.api.addEntries([])).toBe(false);
    expect(onEntriesChange).toHaveBeenCalledTimes(1);
  });

  it("replaces the entry in single mode, even when full, and clamps the max to 1", () => {
    for (const maxEntries of [undefined, 1, 0, -2]) {
      const instance = attachmentDisplayPrimitive.create({ maxEntries });

      expect(slots.root(instance.get(), instance.options())).toMatchObject({
        max: 1,
        full: false,
        triggerDisabled: false,
      });

      instance.api.addEntries([entry("a"), entry("b")]);
      expect(ids(instance.get().entries)).toEqual(["a"]);
      expect(instance.api.addEntries([entry("c")])).toBe(true);
      expect(ids(instance.get().entries)).toEqual(["c"]);
    }
  });

  it("lets disabled remove and clear, and readOnly block every user change", () => {
    const disabled = attachmentDisplayPrimitive.create({
      disabled: true,
      maxEntries: 3,
      defaultEntries: [entry("a"), entry("b")],
    });

    expect(disabled.api.addEntries([entry("c")])).toBe(false);
    expect(disabled.api.reorderEntry(0, 1)).toBe(false);
    expect(disabled.api.removeEntry("a")).toBe(true);
    expect(disabled.api.clearEntries()).toBe(true);
    expect(slots.itemRemoveButton(disabled.get(), disabled.options())).toEqual({ disabled: false });

    const readOnly = attachmentDisplayPrimitive.create({
      readOnly: true,
      maxEntries: 3,
      defaultEntries: [entry("a"), entry("b")],
    });

    expect(readOnly.api.addEntries([entry("c")])).toBe(false);
    expect(readOnly.api.reorderEntry(0, 1)).toBe(false);
    expect(readOnly.api.removeEntry("a")).toBe(false);
    expect(readOnly.api.clearEntries()).toBe(false);
    expect(readOnly.api.updateEntryStatus("a", { status: "error" })).toBe(true);
    expect(slots.itemRemoveButton(readOnly.get(), readOnly.options())).toEqual({ disabled: true });
  });

  it("reports nothing for an operation that changes nothing", () => {
    const onEntriesChange = mock(() => {});

    const instance = attachmentDisplayPrimitive.create({
      maxEntries: 3,
      defaultEntries: [entry("a"), entry("b")],
      onEntriesChange,
    });

    expect(instance.api.removeEntry("missing")).toBe(false);
    expect(instance.api.updateEntryStatus("missing", { status: "error" })).toBe(false);
    expect(instance.api.reorderEntry(1, 1)).toBe(false);
    expect(instance.api.reorderEntry(0, 2)).toBe(false);
    expect(onEntriesChange).not.toHaveBeenCalled();

    expect(instance.api.reorderEntry(1, 0)).toBe(true);
    expect(ids(instance.get().entries)).toEqual(["b", "a"]);
    instance.api.clearEntries();
    expect(instance.api.clearEntries()).toBe(false);
    expect(onEntriesChange).toHaveBeenCalledTimes(2);
  });

  it("replaces the status fields and keeps the platform's fields", () => {
    type Entry = AttachmentEntry & { thumbnailUrl: string };

    const instance = createAttachmentDisplayPrimitive<Entry>().create({
      defaultEntries: [{ id: "a", thumbnailUrl: "a.png", status: "uploading", progress: 40 }],
    });

    instance.api.updateEntryStatus("a", { status: "success" });
    expect(instance.get().entries).toEqual([{ id: "a", thumbnailUrl: "a.png", status: "success" }]);
  });

  it("builds on the latest list when controlled changes follow each other", () => {
    const onEntriesChange = mock((_entries: AttachmentEntry[]) => {});

    const instance = attachmentDisplayPrimitive.create({
      entries: [],
      maxEntries: 3,
      onEntriesChange,
    });

    instance.api.addEntries([{ id: "a", status: "pending" }]);
    instance.api.updateEntryStatus("a", { status: "uploading", progress: 10 });

    expect(onEntriesChange).toHaveBeenLastCalledWith([
      { id: "a", status: "uploading", progress: 10 },
    ]);
  });
});
