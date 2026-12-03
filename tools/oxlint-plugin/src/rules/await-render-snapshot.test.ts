import { describe, expect, it } from "bun:test";
import { lintFixture } from "../lint-fixture.ts";

describe("seed/await-render-snapshot", () => {
  it("reports only the invalid fixtures", () => {
    const { files, diagnostics } = lintFixture("await-render-snapshot");

    expect(files).toBe(2);
    expect(diagnostics).toEqual([
      "invalid.ts:4 expectRenderSnapshot(action)",
      "invalid.ts:5 measure(action)",
      "invalid.ts:6 expectRenderSnapshot(action)",
    ]);
  });
});
