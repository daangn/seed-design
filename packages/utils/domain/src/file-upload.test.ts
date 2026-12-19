import { describe, expect, it } from "bun:test";
import {
  type FileLike,
  getFileAcceptType,
  isImageAccept,
  matchesAccept,
  parseAccept,
  splitFileName,
  validateFiles,
} from "./file-upload";

const file = (name: string, size: number, type = ""): FileLike => ({ name, size, type });

describe("parseAccept / isImageAccept / getFileAcceptType / matchesAccept", () => {
  it("parses comma-separated strings and arrays", () => {
    expect(parseAccept("image/png, .jpg , ")).toEqual(["image/png", ".jpg"]);
    expect(parseAccept(["image/*", " .pdf "])).toEqual(["image/*", ".pdf"]);
    expect(parseAccept(undefined)).toEqual([]);
  });

  it("classifies image-only accept patterns", () => {
    expect(isImageAccept("image/*")).toBe(true);
    expect(isImageAccept(".PNG")).toBe(true);
    expect(isImageAccept(".pdf")).toBe(false);
    expect(getFileAcceptType("image/png, .webp")).toBe("image");
    expect(getFileAcceptType("image/png, .pdf")).toBeUndefined();
    expect(getFileAcceptType(undefined)).toBeUndefined();
  });

  it("matches MIME wildcards, exact MIME types, and case-insensitive extensions", () => {
    expect(matchesAccept(file("a.PNG", 10, "image/png"), ".png")).toBe(true);
    expect(matchesAccept(file("a.png", 10, "image/png"), "image/*")).toBe(true);
    expect(matchesAccept(file("a.pdf", 10, "application/pdf"), "image/*")).toBe(false);
    expect(matchesAccept(file("a.pdf", 10, "application/pdf"), "application/pdf")).toBe(true);
    expect(matchesAccept(file("anything", 10), undefined)).toBe(true);
  });
});

describe("splitFileName", () => {
  it("splits regular filenames and keeps dotfiles intact", () => {
    expect(splitFileName("document.pdf")).toEqual({ basename: "document", extension: ".pdf" });
    expect(splitFileName("archive.tar.gz")).toEqual({ basename: "archive.tar", extension: ".gz" });
    expect(splitFileName(".gitignore")).toEqual({ basename: ".gitignore", extension: "" });
    expect(splitFileName("README")).toEqual({ basename: "README", extension: "" });
    expect(splitFileName("")).toEqual({ basename: "", extension: "" });
  });
});

describe("validateFiles", () => {
  it("handles single-file replacement vs multi-file capacity, size, type, and custom errors", () => {
    const img1 = file("a.png", 500, "image/png");
    const img2 = file("b.png", 500, "image/png");
    const tooBig = file("c.png", 5000, "image/png");
    const tooSmall = file("d.png", 5, "image/png");
    const wrongType = file("e.pdf", 500, "application/pdf");

    // Single replace mode allows replacing even when currentCount === 1, but rejects 2nd in same batch
    const single = validateFiles([img1, img2], { maxFiles: 1, currentCount: 1 });
    expect(single.accepted).toEqual([img1]);
    expect(single.rejected).toEqual([{ file: img2, errors: ["MAX_FILES"] }]);

    // Multi mode respects remaining slots and collects all errors including custom validator
    const multi = validateFiles([img1, tooBig, tooSmall, wrongType, img2], {
      maxFiles: 2,
      currentCount: 1,
      minFileSize: 100,
      maxFileSize: 1000,
      accept: "image/*",
      validate: (f) => (f.name === "c.png" ? ["CUSTOM_RULE"] : null),
    });

    expect(multi.accepted).toEqual([img1]);

    expect(multi.rejected).toEqual([
      { file: tooBig, errors: ["MAX_FILES", "FILE_TOO_LARGE", "CUSTOM_RULE"] },
      { file: tooSmall, errors: ["MAX_FILES", "FILE_TOO_SMALL"] },
      { file: wrongType, errors: ["MAX_FILES", "FILE_INVALID_TYPE"] },
      { file: img2, errors: ["MAX_FILES"] },
    ]);
  });
});
