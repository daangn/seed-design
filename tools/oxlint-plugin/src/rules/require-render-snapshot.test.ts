import { describe, expect, it } from "bun:test";
import { lintFixture } from "../lint-fixture.ts";

describe("seed/require-render-snapshot", () => {
  it("reports only the invalid fixtures", () => {
    const { files, diagnostics } = lintFixture("require-render-snapshot");

    expect(files).toBe(5);
    expect(diagnostics).toEqual(["invalid-hook.tsx:1 renderHook", "invalid.tsx:1 render"]);
  });
});
