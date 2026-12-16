import { describe, expect, it, mock } from "bun:test";
import {
  fileUploadPrimitive,
  getFileAcceptType,
  matchesAccept,
  validateFiles,
  type FileLike,
  type FileUploadEntry,
} from "./fileUpload";

const { slots } = fileUploadPrimitive.definition;
const file = (name: string, type = "", size = 10): FileLike => ({ name, type, size });

describe("matchesAccept", () => {
  it("matches types and extensions ignoring case", () => {
    expect(matchesAccept(file("a.PNG", "IMAGE/PNG"), "image/png")).toBe(true);
    expect(matchesAccept(file("a.png", "image/png"), "IMAGE/*")).toBe(true);
    expect(matchesAccept(file("a.PDF"), ".pdf")).toBe(true);
    expect(matchesAccept(file("a.pdf"), [".PDF"])).toBe(true);
    expect(matchesAccept(file("a.txt", "text/plain"), "image/*, .pdf")).toBe(false);
  });

  it("ignores empty patterns and accepts every file without a pattern", () => {
    expect(matchesAccept(file("a"), "image/*,")).toBe(false);
    expect(matchesAccept(file("a"), ["", " "])).toBe(true);
    expect(matchesAccept(file("a"), undefined)).toBe(true);
  });
});

describe("getFileAcceptType", () => {
  it("is image only when every pattern is an image", () => {
    expect(getFileAcceptType("image/*, .SVG, .heic")).toBe("image");
    expect(getFileAcceptType(["image/png", ""])).toBe("image");
    expect(getFileAcceptType("image/*, .pdf")).toBeUndefined();
    expect(getFileAcceptType(" , ")).toBeUndefined();
    expect(getFileAcceptType(undefined)).toBeUndefined();
  });
});

describe("validateFiles", () => {
  it("collects every error of a file, and only accepted files take the room left", () => {
    const big = file("big.txt", "text/plain", 100);
    const small = file("small.png", "image/png", 1);
    const ok = file("ok.png", "image/png");
    const late = file("late.png", "image/png");

    const result = validateFiles(
      [big, small, ok, late],
      {
        accept: "image/*",
        maxFiles: 3,
        minFileSize: 5,
        maxFileSize: 50,
        validate: (current) => (current === big ? ["CUSTOM"] : null),
      },
      2,
    );

    expect(result.accepted).toEqual([ok]);

    expect(result.rejected).toEqual([
      { file: big, errors: ["INVALID_TYPE", "FILE_TOO_LARGE", "CUSTOM"] },
      { file: small, errors: ["FILE_TOO_SMALL"] },
      { file: late, errors: ["TOO_MANY_FILES"] },
    ]);
  });
});

describe("fileUploadPrimitive", () => {
  it("adds accepted files as pending entries and reports the list, the accepted, then the rejected", () => {
    const calls: string[] = [];
    const ok = file("ok.png", "image/png");
    const bad = file("bad.txt", "text/plain");

    const instance = fileUploadPrimitive.create({
      accept: "image/*",
      maxFiles: 3,
      onAcceptedFileEntriesChange: () => calls.push("change"),
      onFileAccept: (entries) => calls.push(`accept:${entries.length}`),
      onFileReject: (rejections) => calls.push(`reject:${rejections.length}`),
    });

    expect(instance.api.addFiles([ok, bad])).toBe(true);
    expect(calls).toEqual(["change", "accept:1", "reject:1"]);
    const [added] = instance.get().acceptedFileEntries;
    expect(added).toMatchObject({ file: ok, status: "pending" });
    expect(instance.api.addFiles([bad])).toBe(false);
    expect(instance.get().acceptedFileEntries).toEqual([added]);
  });

  it("gives each entry a distinct id", () => {
    const instance = fileUploadPrimitive.create({ maxFiles: 3 });
    instance.api.addFiles([file("a"), file("b")]);
    instance.api.addFiles([file("c")]);
    const entryIds = instance.get().acceptedFileEntries.map((entry) => entry.id);
    expect(new Set(entryIds).size).toBe(3);
  });

  it("replaces the entry in single mode and clamps the max to 1", () => {
    for (const maxFiles of [undefined, 1, 0]) {
      const onFileReject = mock(() => {});
      const first = file("a");
      const second = file("b");
      const extra = file("c");

      const instance = fileUploadPrimitive.create({
        maxFiles,
        defaultAcceptedFileEntries: [{ id: "held", file: first, status: "success" }],
        onFileReject,
      });

      expect(slots.root(instance.get(), instance.options())).toMatchObject({
        max: 1,
        multiple: false,
        full: true,
        triggerDisabled: true,
      });

      expect(instance.api.addFiles([second, extra])).toBe(true);
      expect(instance.get().acceptedFileEntries.map((entry) => entry.file)).toEqual([second]);
      expect(onFileReject).toHaveBeenCalledWith([{ file: extra, errors: ["TOO_MANY_FILES"] }]);
    }
  });

  it("blocks adding while disabled or readOnly without validating", () => {
    for (const lock of [{ disabled: true }, { readOnly: true }]) {
      const onFileReject = mock(() => {});
      const instance = fileUploadPrimitive.create({ ...lock, accept: ".pdf", onFileReject });

      expect(instance.api.addFiles([file("a.png")])).toBe(false);
      expect(onFileReject).not.toHaveBeenCalled();
    }
  });

  it("reports the added entries to a status update inside onFileAccept while controlled", () => {
    const onAcceptedFileEntriesChange = mock((_entries: FileUploadEntry[]) => {});
    const ok = file("ok.png", "image/png");

    const instance = fileUploadPrimitive.create({
      acceptedFileEntries: [],
      maxFiles: 3,
      onAcceptedFileEntriesChange,
      onFileAccept: (entries, { updateFileEntryStatus }) => {
        updateFileEntryStatus(entries[0].id, { status: "uploading", progress: 0 });
      },
    });

    instance.api.addFiles([ok]);

    expect(onAcceptedFileEntriesChange).toHaveBeenLastCalledWith([
      { id: expect.any(String), file: ok, status: "uploading", progress: 0 },
    ]);
  });

  it("replaces the status fields so progress does not outlive uploading", () => {
    const ok = file("ok.png", "image/png");

    const instance = fileUploadPrimitive.create({
      defaultAcceptedFileEntries: [{ id: "a", file: ok, status: "uploading", progress: 80 }],
    });

    instance.api.updateFileEntryStatus("a", { status: "success" });
    expect(instance.get().acceptedFileEntries).toEqual([{ id: "a", file: ok, status: "success" }]);
  });

  it("reports the accept type from the root slot", () => {
    const instance = fileUploadPrimitive.create({ accept: ".JPG,image/webp", maxFiles: 2 });

    expect(slots.root(instance.get(), instance.options())).toMatchObject({
      multiple: true,
      acceptType: "image",
    });
  });
});
