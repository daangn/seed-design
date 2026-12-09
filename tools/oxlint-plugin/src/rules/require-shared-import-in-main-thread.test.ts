import { describe, expect, it } from "bun:test";
import { lintFixture } from "../lint-fixture.ts";

describe("seed/require-shared-import-in-main-thread", () => {
  it("reports only the invalid fixtures", () => {
    const { files, diagnostics } = lintFixture("require-shared-import-in-main-thread");

    expect(files).toBe(4);
    // ease is called from a nested function inside the main thread function.
    expect(diagnostics).toEqual(["invalid.ts:6 clamp", "invalid.ts:11 ease"]);
  });
});
