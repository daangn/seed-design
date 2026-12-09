import { describe, expect, it } from "bun:test";
import { lintFixture } from "../lint-fixture.ts";

describe("seed/require-shared-import-in-main-thread", () => {
  it("reports only the invalid fixtures", () => {
    const { files, diagnostics } = lintFixture("require-shared-import-in-main-thread");

    expect(files).toBe(4);
    // ease is called from a nested function inside the main thread function.
    expect(diagnostics).toEqual([
      "invalid.ts:7 clamp",
      "invalid.ts:12 ease",
      "invalid.ts:13 Engine",
      "invalid.ts:18 format",
      "invalid.ts:18 Spring",
    ]);
  });
});
