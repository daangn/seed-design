import { describe, expect, it } from "bun:test";
import {
  type AttachmentEntry,
  appendAttachments,
  clearAttachments,
  isAttachmentAddLocked,
  removeAttachmentById,
  reorderAttachments,
  resolveAttachmentMax,
  updateAttachmentStatusById,
} from "./attachment";

const entry = (id: string, status: AttachmentEntry["status"] = "pending"): AttachmentEntry =>
  status === "uploading"
    ? { id, thumbnailUrl: `https://example.com/${id}.jpg`, status: "uploading", progress: 0.5 }
    : { id, thumbnailUrl: `https://example.com/${id}.jpg`, status };

describe("resolveAttachmentMax / isAttachmentAddLocked", () => {
  it("defaults max to 1, floors positive finite numbers, and clamps negatives to 0", () => {
    expect(resolveAttachmentMax(undefined)).toBe(1);
    expect(resolveAttachmentMax(3.9)).toBe(3);
    expect(resolveAttachmentMax(-2)).toBe(0);
    expect(resolveAttachmentMax(Number.POSITIVE_INFINITY)).toBe(Number.POSITIVE_INFINITY);
  });

  it("locks adding when disabled, readOnly, or at capacity", () => {
    expect(isAttachmentAddLocked(0, { maxEntries: 1 })).toBe(false);
    expect(isAttachmentAddLocked(1, { maxEntries: 1 })).toBe(true);
    expect(isAttachmentAddLocked(0, { maxEntries: 3, disabled: true })).toBe(true);
    expect(isAttachmentAddLocked(0, { maxEntries: 3, readOnly: true })).toBe(true);
  });
});

describe("appendAttachments", () => {
  it("replaces in single mode (maxEntries = 1) and slices to remaining room in multiple mode", () => {
    const a = entry("a");
    const b = entry("b");
    const c = entry("c");

    expect(appendAttachments([a], [b, c], { maxEntries: 1 })).toEqual([b]);
    expect(appendAttachments([a], [b, c], { maxEntries: 2 })).toEqual([a, b]);
  });

  it("preserves array reference when locked, empty incoming, or full", () => {
    const current = [entry("a")];
    expect(appendAttachments(current, [], { maxEntries: 3 })).toBe(current);

    expect(appendAttachments(current, [entry("b")], { maxEntries: 3, disabled: true })).toBe(
      current,
    );

    expect(appendAttachments(current, [entry("b")], { maxEntries: 3, readOnly: true })).toBe(
      current,
    );

    expect(appendAttachments(current, [entry("b")], { maxEntries: 1 })).not.toBe(current);
    const full = [entry("a"), entry("b")];
    expect(appendAttachments(full, [entry("c")], { maxEntries: 2 })).toBe(full);
  });
});

describe("removeAttachmentById / reorderAttachments / updateAttachmentStatusById / clearAttachments", () => {
  it("removes matching id and preserves reference when id missing or readOnly", () => {
    const list = [entry("a"), entry("b")];
    expect(removeAttachmentById(list, "missing")).toBe(list);
    expect(removeAttachmentById(list, "a", { readOnly: true })).toBe(list);
    expect(removeAttachmentById(list, "a")).toEqual([list[1]]);
  });

  it("reorders valid indices and preserves reference on invalid or no-op moves", () => {
    const list = [entry("a"), entry("b"), entry("c")];
    expect(reorderAttachments(list, 0, 2)).toEqual([list[1], list[2], list[0]]);
    expect(reorderAttachments(list, 1, 1)).toBe(list);
    expect(reorderAttachments(list, -1, 1)).toBe(list);
    expect(reorderAttachments(list, 0, 2, { disabled: true })).toBe(list);
  });

  it("replaces status variant cleanly, strips stale progress, and preserves reference when unchanged", () => {
    const list = [entry("a", "uploading"), entry("b", "pending")];
    expect(updateAttachmentStatusById(list, "missing", { status: "success" })).toBe(list);

    expect(updateAttachmentStatusById(list, "a", { status: "uploading", progress: 0.5 })).toBe(
      list,
    );

    const updated = updateAttachmentStatusById(list, "a", { status: "success" });

    expect(updated[0]).toEqual({
      id: "a",
      thumbnailUrl: "https://example.com/a.jpg",
      status: "success",
    });

    expect("progress" in (updated[0] ?? {})).toBe(false);
  });

  it("clears list unless readOnly or already empty", () => {
    const empty: AttachmentEntry[] = [];
    const list = [entry("a")];
    expect(clearAttachments(empty)).toBe(empty);
    expect(clearAttachments(list, { readOnly: true })).toBe(list);
    expect(clearAttachments(list)).toEqual([]);
  });
});
