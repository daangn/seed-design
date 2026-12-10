import { describe, expect, it } from "bun:test";
import { lintFixture } from "../lint-fixture.ts";

describe("seed/korean-jsdoc", () => {
  it("reports public JSDoc whose prose has no Korean text", () => {
    const { files, diagnostics } = lintFixture("korean-jsdoc");

    expect(files).toBe(2);
    expect(diagnostics.map((line) => line.split("\n")[0])).toEqual([
      "invalid.ts:1 /** Whether the checkbox is checked. */",
      "invalid.ts:4 /**",
      "invalid.ts:12 /**",
      "invalid.ts:18 /**",
      "invalid.ts:23 /**",
      "invalid.ts:29 /** Exported below with a local specifier. */",
    ]);
  });
});
